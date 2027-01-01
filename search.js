// ============================================================
//  법령·키워드 검색
//
//  data.js 의 DOCUMENTS, LAW_ALIASES, SYNONYMS 를 사용합니다.
//  서버 없이 브라우저 안에서만 동작합니다.
//
//  찾는 방식 (점수가 높은 순)
//    1. 조문 번호     '산안법 36조 4항', '시행령 59조', '기준규칙 42', '36-4'(모든 법령의 36조 ④)
//    2. 그대로 일치   띄어쓰기·기호(ㆍ·-() 등)·대소문자는 무시
//    3. 동의어        SYNONYMS 사전 ('TBM' → '작업 전 안전점검회의')
//    4. 초성          'ㅇㅎㅇㅎ' → '유해위험…'
//    5. 오타 보정     3글자 이상, 1~2글자 틀려도 비슷한 문구를 찾음
//
//  사용법: Search.run('산안법 36조')
//    → { results: [{ doc, score, reasons, partial }], interpretation: '...' }
// ============================================================
const Search = (() => {
  const CIRCLED = '①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯⑰⑱⑲⑳';
  const CHOSEONG = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';

  // ------------------------------------------------------------
  // 문자열 정리
  // ------------------------------------------------------------

  // 비교용: 공백·기호 제거, 소문자
  const norm = s => String(s)
    .normalize('NFC')
    .toLowerCase()
    .replace(/[\s·ㆍ・•,.\/\-–—_()（）「」『』\[\]<>〈〉“”"'‘’:;~!?]/g, '');

  // 한글 음절 → 초성 ('위험' → 'ㅇㅎ'), 한글이 아니면 그대로
  const toChoseong = s => [...s].map(ch => {
    const c = ch.charCodeAt(0);
    return (c >= 0xac00 && c <= 0xd7a3) ? CHOSEONG[Math.floor((c - 0xac00) / 588)] : ch;
  }).join('');

  const isChoseongOnly = s => /^[ㄱ-ㅎ]+$/.test(s);

  // 법령 비교 키: '(고시)' 등은 빼고 정리
  const lawKey = name => norm(String(name).replace(/\(고시\)/g, ''));

  // '산업안전보건법 시행령 제59조(제목) 발췌' → { law, key, jo }
  function parseArticleTitle(title) {
    const m = title.match(/^(.*?)\s*제(\d+)조(?:의(\d+))?\(/);
    if (!m) return null;
    return { law: m[1].replace(/\(고시\)/g, '').trim(), key: lawKey(m[1]), jo: m[2] + (m[3] ? '의' + m[3] : '') };
  }

  // ------------------------------------------------------------
  // 검색 색인 (처음 한 번 만듦)
  // ------------------------------------------------------------
  const FIELD_DEFS = [
    { key: 'name',     label: '서류명',     weight: 10, get: d => d.name,                                              fuzzy: true, cho: true },
    { key: 'law',      label: '근거',       weight: 8,  get: d => d.law,                                               fuzzy: true, cho: true },
    { key: 'artTitle', label: '조문 제목',  weight: 6,  get: d => (d.articles || []).map(a => a.title).join(' '),        fuzzy: true, cho: true },
    { key: 'desc',     label: '설명',       weight: 3,  get: d => [d.desc, ...(d.includes || []).map(i => i.name)].join(' '),                                              fuzzy: true },
    { key: 'facts',    label: '주체·기한·주기',  weight: 2,  get: d => [d.writer, d.submitTo, d.deadline, d.frequency, d.etc || '', ...CYCLES.filter(c => c.period && d.cycles[c.id]).map(c => c.label), ...Object.values(d.cycles).filter(v => v !== true)].join(' ') },
    { key: 'artText',  label: '조문 본문',  weight: 1,  get: d => (d.articles || []).flatMap(a => a.text).join(' ') },
  ];

  const index = DOCUMENTS.map(doc => ({
    doc,
    fields: FIELD_DEFS.map(f => {
      const n = norm(f.get(doc) || '');
      return { ...f, n, cho: f.cho ? toChoseong(n) : null };
    }),
    refs: (doc.articles || []).map(a => ({ ...parseArticleTitle(a.title), article: a })).filter(r => r.key),
  }));

  // 색인에 있는 법령 목록 { 키: 표시이름 }
  const KNOWN_LAWS = {};
  for (const item of index) for (const r of item.refs) KNOWN_LAWS[r.key] = r.law;

  // 약칭 사전 (정리된 키 → 법령 키)
  const ALIASES = {};
  for (const [alias, full] of Object.entries(typeof LAW_ALIASES === 'object' ? LAW_ALIASES : {})) {
    ALIASES[norm(alias)] = lawKey(full);
  }

  // 동의어 사전 (정리된 키 → 표현 목록)
  const SYN = Object.entries(typeof SYNONYMS === 'object' ? SYNONYMS : {})
    .map(([k, vals]) => ({ key: norm(k), label: k, vals: vals.map(v => ({ n: norm(v), label: v })) }));

  // ------------------------------------------------------------
  // 법령 이름 해석: '산안법', '시행령', '산업안전보건법' → 법령 키 목록
  // ------------------------------------------------------------
  function resolveLaw(text) {
    const n = norm(text);
    if (!n) return null;
    if (ALIASES[n]) return { keys: [ALIASES[n]], label: KNOWN_LAWS[ALIASES[n]] || text };
    if (KNOWN_LAWS[n]) return { keys: [n], label: KNOWN_LAWS[n] };
    // 약칭 + '시행령' 처럼 붙여 쓴 경우: '산안법시행령'
    for (const [a, key] of Object.entries(ALIASES)) {
      if (n.startsWith(a)) {
        const cand = Object.keys(KNOWN_LAWS).filter(k => k === key + n.slice(a.length) || k === n.replace(a, key));
        if (cand.length) return { keys: cand, label: KNOWN_LAWS[cand[0]] };
      }
    }
    // 일부만 쓴 경우: '시행령' → 모든 시행령, '도로' → 도로법·도로교통법
    const partial = Object.keys(KNOWN_LAWS).filter(k => k.includes(n));
    if (partial.length) return { keys: partial, partial: true, label: partial.length === 1 ? KNOWN_LAWS[partial[0]] : `'${text.trim()}' 포함 법령` };
    return null;
  }

  // ------------------------------------------------------------
  // 검색어에서 조문 번호 찾기
  //   '산안법 제36조 제4항' / '산안법36조4항' / '시행령 59조의2' / '기준규칙 42' / '36-4' / '36조④'
  //   → { ref: { lawText, jo, hang }, rest: 나머지 검색어 }
  // ------------------------------------------------------------
  function extractArticle(q) {
    const tries = [
      // 'N조', 'N조의M', 'N조 K항', 'N조④'
      {
        re: /제?\s*(\d+)\s*조(?:\s*의\s*(\d+))?(?:\s*제?\s*(\d+)\s*항|\s*([①-⑳]))?/,
        map: m => ({ jo: m[1] + (m[2] ? '의' + m[2] : ''), hang: m[3] ? CIRCLED[m[3] - 1] || null : (m[4] || null) }),
        needLaw: false,
      },
      // 'N-K' (조-항)
      {
        re: /(\d+)\s*-\s*(\d+)(?=\s|$)/,
        map: m => ({ jo: m[1], hang: CIRCLED[m[2] - 1] || null }),
        needLaw: false,
      },
      // 법령명 바로 뒤 숫자: '산안법 36', '기준규칙42'
      {
        re: /(\d+)(?=\s|$)/,
        map: m => ({ jo: m[1], hang: null }),
        needLaw: true,
      },
    ];
    for (const t of tries) {
      const m = t.re.exec(q);
      if (!m) continue;
      const before = q.slice(0, m.index);
      const after = q.slice(m.index + m[0].length);
      // 숫자만 있는 형태는 바로 앞이 확실한 법령명(정식명·약칭)일 때만 조문으로 봄
      const { law, prefix } = splitLaw(before, !t.needLaw);
      if (t.needLaw && !law) continue;
      return { ref: { lawText: law, ...t.map(m) }, rest: (prefix + ' ' + after).trim() };
    }
    return { ref: null, rest: q };
  }

  // '하청 산안법' → { law: '산안법', prefix: '하청' }
  //   앞쪽 단어부터 하나씩 빼면서 법령명으로 해석되는 가장 긴 꼬리를 고름
  function splitLaw(text, allowPartial) {
    const words = text.trim().split(/\s+/).filter(Boolean);
    for (let i = 0; i < words.length; i++) {
      const cand = words.slice(i).join(' ');
      const r = resolveLaw(cand);
      if (r && (allowPartial || !r.partial)) return { law: cand, prefix: words.slice(0, i).join(' ') };
    }
    return { law: '', prefix: text.trim() };
  }

  // ------------------------------------------------------------
  // 오타 허용 부분 일치 (편집거리): text 안에서 pat 과 가장 비슷한 구간
  // ------------------------------------------------------------
  function fuzzyFind(text, pat) {
    const m = pat.length;
    let prev = Array.from({ length: m + 1 }, (_, i) => i);
    let best = { dist: m, end: 0 };
    for (let j = 1; j <= text.length; j++) {
      const cur = [0];
      for (let i = 1; i <= m; i++) {
        const cost = pat[i - 1] === text[j - 1] ? 0 : 1;
        cur[i] = Math.min(prev[i] + 1, cur[i - 1] + 1, prev[i - 1] + cost);
      }
      if (cur[m] < best.dist) best = { dist: cur[m], end: j };
      prev = cur;
    }
    return { dist: best.dist, match: text.slice(Math.max(0, best.end - m), best.end) };
  }

  // ------------------------------------------------------------
  // 단어 하나를 서류 하나에서 찾기 → { score, reason } 또는 null
  // ------------------------------------------------------------
  function matchToken(item, token) {
    const t = norm(token);
    if (!t) return null;

    // 찾을 표현: 원래 단어 + 동의어 + 법령 약칭
    const variants = [{ n: t, kind: 'direct' }];
    for (const s of SYN) {
      if (t.includes(s.key) || (t.length >= 2 && s.key.includes(t))) {
        for (const v of s.vals) variants.push({ n: v.n, kind: 'syn', from: s.label, to: v.label });
      }
    }
    if (ALIASES[t]) variants.push({ n: ALIASES[t], kind: 'syn', from: token, to: KNOWN_LAWS[ALIASES[t]] || '' });

    let best = null;
    const consider = (score, reason) => { if (!best || score > best.score) best = { score, reason }; };

    // 그대로 / 동의어 일치
    for (const f of item.fields) {
      for (const v of variants) {
        if (v.n && f.n.includes(v.n)) {
          if (v.kind === 'direct') consider(f.weight, `${f.label}에 '${token}'`);
          else consider(f.weight * 0.8, `${f.label}에 '${v.to}' (동의어: ${v.from})`);
        }
      }
    }
    if (best) return best;

    // 초성
    if (isChoseongOnly(t) && t.length >= 2) {
      for (const f of item.fields) {
        if (f.cho && f.cho.includes(t)) consider(f.weight * 0.7, `${f.label} 초성 '${token}'`);
      }
      return best;
    }

    // 오타 보정 (3글자 이상, 숫자가 들어간 검색어는 제외 — '6개월'이 '1개월'로 바뀌지 않게)
    if (t.length >= 3 && !/\d/.test(t)) {
      const allowed = t.length >= 6 ? 2 : 1;
      for (const f of item.fields) {
        if (!f.fuzzy) continue;
        const r = fuzzyFind(f.n, t);
        if (r.dist <= allowed) consider(f.weight * 0.6 - r.dist, `${f.label}에서 오타 보정 '${token}' → '${r.match}'`);
      }
    }
    return best;
  }

  // ------------------------------------------------------------
  // 검색 실행
  // ------------------------------------------------------------
  function run(query) {
    const q = String(query || '').trim();
    if (!q) return { results: [], interpretation: '' };

    const { ref, rest } = extractArticle(q);
    let law = ref && ref.lawText ? resolveLaw(ref.lawText) : null;
    const tokens = rest.split(/\s+/).filter(Boolean);

    const notes = [];
    if (ref) {
      notes.push(`${law ? law.label + ' ' : '모든 법령의 '}제${ref.jo}조${ref.hang ? ' ' + ref.hang : ''}`);
    }
    if (tokens.length) notes.push(`키워드 ${tokens.map(t => `'${t}'`).join(', ')}`);

    let results = [];
    for (const item of index) {
      let score = 0;
      const reasons = [];

      // 1) 조문 번호
      if (ref) {
        const hits = item.refs.filter(r => r.jo === ref.jo && (!law || law.keys.includes(r.key)));
        if (!hits.length) continue; // 조문을 지정했으면 그 조문이 근거인 서류만
        score += 100;
        for (const h of hits) {
          let why = `근거 조문 ${h.law} 제${h.jo}조`;
          if (ref.hang) {
            const has = h.article.text.some(p => p.startsWith(ref.hang));
            if (has) { score += 20; why += ` ${ref.hang}`; }
            else why += ` (해당 항은 발췌에 없음)`;
          }
          reasons.push(why);
        }
      }

      // 2~5) 키워드 — 모두 일치해야 포함, 하나라도 일치하면 '일부 일치' 후보
      let matched = 0;
      for (const tok of tokens) {
        const r = matchToken(item, tok);
        if (r) { matched++; score += r.score; reasons.push(r.reason); }
      }
      if (tokens.length && matched === 0) continue;

      results.push({ doc: item.doc, score, reasons, partial: tokens.length > 0 && matched < tokens.length });
    }

    // 조문을 지정했는데 하나도 없으면: 같은 법령의 다른 조문이 근거인 서류를 안내
    if (ref && !results.length && law) {
      for (const item of index) {
        const same = item.refs.filter(r => law.keys.includes(r.key));
        if (same.length) {
          results.push({
            doc: item.doc,
            score: 10,
            reasons: [`제${ref.jo}조는 등록된 서류 근거에 없음 — 같은 법령 ${[...new Set(same.map(r => '제' + r.jo + '조'))].join('·')}`],
            partial: true,
          });
        }
      }
    }

    // 모두 일치한 결과가 있으면 일부 일치는 숨김
    if (results.some(r => !r.partial)) results = results.filter(r => !r.partial);

    const stageOrder = id => STAGES.findIndex(s => s.id === id);
    results.sort((a, b) => b.score - a.score || stageOrder(a.doc.stage) - stageOrder(b.doc.stage));

    return { results, interpretation: notes.join(' + ') };
  }

  return { run, norm, toChoseong, resolveLaw, extractArticle };
})();
