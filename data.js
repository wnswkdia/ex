// ============================================================
//  공사서류 내비게이터 — 데이터 파일
//
//  서류·선택지를 추가/수정할 때는 이 파일만 고치면 됩니다.
//  (화면 동작 코드는 index.html 의 <script> 에 있습니다)
// ============================================================


// ------------------------------------------------------------
// 공사 종류 버튼
// ------------------------------------------------------------
const TYPES = ['토목', '전기', '기계·설비', '건축', '통신', '소방'];


// ------------------------------------------------------------
// 공사금액 선택지
//   value : 판정에 쓰는 대표 금액 (억원 단위)
//   label : 화면에 보이는 문구
// ------------------------------------------------------------
const AMOUNTS = [
  { value: 0.5, label: '1억원 미만 (예: 5천만원)' },
  { value: 3,   label: '1억원 이상 ~ 10억원 미만' },
  { value: 20,  label: '10억원 이상 ~ 50억원 미만' },
  { value: 70,  label: '50억원 이상 ~ 120억원 미만' },
  { value: 130, label: '120억원 이상 ~ 150억원 미만' },
  { value: 200, label: '150억원 이상' },
];


// ------------------------------------------------------------
// 처음 열었을 때 / '선택 초기화' 했을 때의 기본값
// ------------------------------------------------------------
const DEFAULTS = {
  type: '토목',
  amount: 70,   // AMOUNTS 의 value 중 하나
};


// ------------------------------------------------------------
// 주요 공정 및 현장 조건 체크박스
//   id    : 서류의 appliesWhen 에서 쓰는 이름 (영문)
//   label : 화면에 보이는 문구
// ------------------------------------------------------------
const CONDITIONS = [
  { id: 'heavy',    label: '중장비·양중장비 사용' },
  { id: 'traffic',  label: '차로 통제·도로 점용' },
  { id: 'digroad',  label: '도로 굴착·천공' },
  { id: 'excavate', label: '깊이 10m 이상 굴착' },
  { id: 'high',     label: '높이 31m 이상 구조물' },
  { id: 'scaffold', label: '비계·거푸집·동바리' },
  { id: 'hazard',   label: '용접·화기·밀폐공간' },
  { id: 'split',    label: '공종 분리발주 / 동시 작업' },
  { id: 'short',    label: '공사기간 1개월 미만' },
  { id: 'permit',   label: '건축허가 대상 공사' },
];


// ------------------------------------------------------------
// 단계 (탭 / 화면 표시 순서)
//   서류의 stage 에는 아래 id 중 하나를 씁니다.
// ------------------------------------------------------------
const STAGES = [
  { id: 'plan',   label: '기획·계약' },
  { id: 'before', label: '착공 전' },
  { id: 'during', label: '시공 중' },
  { id: 'after',  label: '준공·정산' },
];


// ------------------------------------------------------------
// 법령 원문 링크 (국가법령정보센터)
// ------------------------------------------------------------
const LAW_URL = {
  산업안전보건법:         'https://www.law.go.kr/법령/산업안전보건법',
  산업안전보건법시행령:   'https://www.law.go.kr/법령/산업안전보건법시행령',
  산업안전보건기준규칙:   'https://www.law.go.kr/법령/산업안전보건기준에관한규칙',
  건설기술진흥법:         'https://www.law.go.kr/법령/건설기술진흥법',
  건설기술진흥법시행령:   'https://www.law.go.kr/법령/건설기술진흥법시행령',
  도로법:                 'https://www.law.go.kr/법령/도로법',
  도로교통법:             'https://www.law.go.kr/법령/도로교통법',
  건축법:                 'https://www.law.go.kr/법령/건축법',
  전기공사업법:           'https://www.law.go.kr/법령/전기공사업법',
  전기안전관리법:         'https://www.law.go.kr/법령/전기안전관리법',
  소방시설공사업법:       'https://www.law.go.kr/법령/소방시설공사업법',
  국가법령정보센터:       'https://www.law.go.kr/',
};


// ============================================================
//  서류 목록
// ------------------------------------------------------------
//  필드 설명
//    id        : 고유 영문 이름. 완료 체크 저장에 쓰이므로 한번 정하면 바꾸지 마세요.
//    name      : 서류명
//    stage     : 'plan' | 'before' | 'during' | 'after'   (위 STAGES 참고)
//    priority  : true  → '우선 확인' 배지
//                false → '조건 확인' 배지
//    owner     : 담당
//    when      : 시점
//    desc      : 설명
//    law       : 근거 법령 문구
//    url       : 법령 원문 링크 (LAW_URL.xxx 또는 직접 주소)
//    appliesWhen : 이 서류가 목록에 나오는 조건 (아래 참고)
//
//  appliesWhen 작성법
//    'always'           → 항상 표시
//
//    { ...규칙 }        → 규칙 안의 항목을 "모두" 만족하면 표시 (AND)
//    [ {규칙}, {규칙} ] → 규칙 중 "하나라도" 만족하면 표시 (OR)
//
//    규칙에 쓸 수 있는 항목
//      types      : ['전기', '소방']          공사 종류가 이 중 하나
//      anyOf      : ['excavate', 'high']      현장 조건 중 하나라도 체크됨
//      allOf      : ['split', 'heavy']        현장 조건이 모두 체크됨
//      amountMin  : 50                        공사금액(억원) 50 이상
//      amountMax  : 120                       공사금액(억원) 120 미만
//      civil      : { amountMin, amountMax }  토목공사일 때만 금액 기준을 이 값으로 대체
//
//    예) 50억 이상이면서 분리발주 체크 → { amountMin: 50, anyOf: ['split'] }
//    예) 굴착 또는 고층              → { anyOf: ['excavate', 'high'] }
// ============================================================
const DOCUMENTS = [

  // ───────────── 기획·계약 ─────────────
  {
    id: 'safetycost',
    name: '산업안전보건관리비 계상 및 사용계획 검토',
    stage: 'plan',
    priority: false,
    owner: '발주자·도급인',
    when: '공사비 산정·계약 단계',
    desc: '해당 공사 종류 및 금액에 대한 산업안전보건관리비 적용 범위·요율을 고시와 함께 확인하고 내역서에 반영합니다.',
    law: '산업안전보건법 제72조 / 관련 고시',
    url: LAW_URL.산업안전보건법,
    appliesWhen: 'always',
  },
  {
    id: 'ledger',
    name: '기본·설계·공사 안전보건대장',
    stage: 'plan',
    priority: true,
    owner: '발주자·설계자·시공자(단계별)',
    when: '계획·설계·시공 각 단계',
    desc: '총공사금액 50억원 이상 건설공사 발주자의 산업재해 예방 조치 대상. 단계별 작성·확인과 인계 여부를 점검합니다.',
    law: '산업안전보건법 제67조 / 시행령 제55조',
    url: LAW_URL.산업안전보건법시행령,
    appliesWhen: { amountMin: 50 },
  },

  // ───────────── 착공 전 ─────────────
  {
    id: 'risk',
    name: '위험성평가 기록 및 개선조치 자료',
    stage: 'before',
    priority: true,
    owner: '시공 사업주',
    when: '작업 시작 전 및 위험요인 변경 시',
    desc: '공정별 유해·위험요인 파악, 개선대책 수립·이행 및 평가 기록 보존. 현장 조건에 따라 근로자 참여와 공유 방식도 확인합니다.',
    law: '산업안전보건법 제36조',
    url: LAW_URL.산업안전보건법,
    appliesWhen: 'always',
  },
  {
    id: 'edu',
    name: '근로자 안전보건교육 기록',
    stage: 'before',
    priority: false,
    owner: '시공 사업주',
    when: '채용·작업내용 변경·특별교육 해당 시',
    desc: '교육 대상, 종류, 시간, 강사 및 교육 실시 증빙을 확인합니다. 특별교육 대상 작업 여부는 별도 판정이 필요합니다.',
    law: '산업안전보건법 제29조',
    url: LAW_URL.산업안전보건법,
    appliesWhen: 'always',
  },
  {
    id: 'techguide',
    name: '건설재해예방 기술지도 계약서',
    stage: 'before',
    priority: false,
    owner: '발주자 또는 해당 도급인',
    when: '적용 대상이면 착공 전날까지 계약',
    desc: '원칙적으로 1억 이상 120억 미만(토목공사업 150억 미만) 또는 건축허가 대상 공사를 검토합니다. 1개월 미만, 전담 안전관리자 선임, 유해위험방지계획서 제출 공사 등 예외가 있습니다.',
    law: '산업안전보건법 제73조 / 시행령 제59조',
    url: LAW_URL.산업안전보건법시행령,
    appliesWhen: [
      { amountMin: 1, amountMax: 120, civil: { amountMin: 1, amountMax: 150 } },
      { anyOf: ['permit'] },
    ],
  },
  {
    id: 'manager',
    name: '안전관리자 선임 및 선임 관련 기록',
    stage: 'before',
    priority: false,
    owner: '시공 사업주',
    when: '공사 착공·안전관리자 배치 시',
    desc: '공사금액 120억원 이상(토목공사업 150억원 이상) 등 선임 기준을 검토합니다. 인원·공사유형·시행령 별표의 예외 및 구체적인 배치기준 확인이 필요합니다.',
    law: '산업안전보건법 제17조 / 시행령 제16조·별표 3',
    url: LAW_URL.산업안전보건법시행령,
    appliesWhen: { amountMin: 120, civil: { amountMin: 150 } },
  },
  {
    id: 'coordinator',
    name: '안전보건조정자 선임·통보서류',
    stage: 'before',
    priority: false,
    owner: '건설공사발주자',
    when: '분리발주 공사 착공 전날까지',
    desc: '둘 이상 공사를 분리 발주하여 같은 장소에서 혼재 작업하고 금액 합계가 50억원 이상인 경우 등을 확인합니다.',
    law: '산업안전보건법 제68조 / 시행령 제56조',
    url: LAW_URL.산업안전보건법시행령,
    appliesWhen: { amountMin: 50, anyOf: ['split'] },
  },
  {
    id: 'prevention',
    name: '유해위험방지계획서 대상 검토 및 작성·제출',
    stage: 'before',
    priority: false,
    owner: '시공 사업주',
    when: '해당 공사 착공 전',
    desc: '높이 31m 이상 건축물·구조물 등 법정 규모·형태에 해당하는지 먼저 판정합니다. 굴착·교량·터널 등 추가 대상은 시행령 전체 기준으로 확인해야 합니다.',
    law: '산업안전보건법 제42조 / 시행령 제42조',
    url: LAW_URL.산업안전보건법시행령,
    appliesWhen: { anyOf: ['high', 'excavate'] },
  },
  {
    id: 'safeplan',
    name: '건설공사 안전관리계획서',
    stage: 'before',
    priority: false,
    owner: '건설사업자·주택건설등록업자',
    when: '대상 공사 착공 전 검토·제출·승인',
    desc: '10m 이상 굴착, 특정 가설구조물, 일정 시설물 등 법정 대상인지 검토합니다. 공사감독자 또는 건설사업관리기술인의 사전 검토가 요구될 수 있습니다.',
    law: '건설기술 진흥법 제62조 / 시행령 제98조',
    url: LAW_URL.건설기술진흥법시행령,
    appliesWhen: { anyOf: ['excavate', 'scaffold', 'high'] },
  },
  {
    id: 'equipment',
    name: '중장비 작업계획서·장비 점검기록',
    stage: 'before',
    priority: true,
    owner: '시공 사업주·장비 작업책임자',
    when: '장비 작업 전 및 사용 중',
    desc: '굴착·양중·차량계 건설기계 등의 장비별 작업계획서 작성 대상과 운전자 자격, 작업반경, 신호수 및 점검기록을 확인합니다.',
    law: '산업안전보건기준에 관한 규칙 제38조 등',
    url: LAW_URL.산업안전보건기준규칙,
    appliesWhen: { anyOf: ['heavy'] },
  },
  {
    id: 'scaffold',
    name: '가설구조물 설치·구조안전 확인자료',
    stage: 'before',
    priority: false,
    owner: '시공사·관계전문가',
    when: '가설구조물 설치 전',
    desc: '비계·거푸집·동바리의 종류 및 규격에 따라 구조검토, 조립도, 관계전문가 확인 대상인지 판정합니다.',
    law: '건설기술 진흥법 제62조 제11항 등',
    url: LAW_URL.건설기술진흥법,
    appliesWhen: { anyOf: ['scaffold'] },
  },
  {
    id: 'roadpermit',
    name: '도로점용허가서·교통처리계획 협의자료',
    stage: 'before',
    priority: false,
    owner: '공사시행자·점용자',
    when: '도로 점용·교통통제 전',
    desc: '도로 공간을 점용하는 경우 도로관리청 허가 여부를 검토합니다. 교통처리계획·안내시설은 관리청 및 관할기관 조건에 따라 달라집니다.',
    law: '도로법 제61조',
    url: LAW_URL.도로법,
    appliesWhen: { anyOf: ['traffic', 'digroad'] },
  },
  {
    id: 'roadreport',
    name: '도로공사 경찰서 신고자료',
    stage: 'before',
    priority: false,
    owner: '공사시행자',
    when: '법정 신고대상 도로굴착 등 공사 시행 3일 전',
    desc: '도로관리청 또는 공사시행청의 명령에 따른 도로 굴착·천공 등 제69조 대상 공사인지 확인합니다. 단순 도로점용·차로통제만으로 일률적 신고 대상은 아닙니다.',
    law: '도로교통법 제69조',
    url: LAW_URL.도로교통법,
    appliesWhen: { anyOf: ['digroad'] },
  },

  // ───────────── 시공 중 ─────────────
  {
    id: 'hotwork',
    name: '화기·밀폐공간 작업허가 및 예방조치 기록',
    stage: 'during',
    priority: false,
    owner: '시공 사업주·현장관리자',
    when: '고위험 작업별 작업 시작 전',
    desc: '밀폐공간 작업프로그램, 산소·유해가스 측정, 감시인·환기 및 화재예방 조치 등 작업별 법정 요건을 검토합니다. 작업허가서 명칭은 현장 운영체계에 따라 다를 수 있습니다.',
    law: '산업안전보건기준에 관한 규칙',
    url: LAW_URL.산업안전보건기준규칙,
    appliesWhen: { anyOf: ['hazard'] },
  },
  {
    id: 'daily',
    name: '작업 전 안전점검·TBM 및 개선조치 기록',
    stage: 'during',
    priority: false,
    owner: '현장관리자',
    when: '작업 시작 전·공정 변경 시',
    desc: '작업 전 안전점검회의와 위험요인 공유 내용을 기록해 관리할 것을 권장합니다. 특정 명칭의 독립 서식이 일률적으로 법정 의무인 것은 아닙니다.',
    law: '산업안전보건법 제36조 관련',
    url: LAW_URL.산업안전보건법,
    appliesWhen: 'always',
  },
  {
    id: 'inspection',
    name: '안전점검 및 시정조치 기록',
    stage: 'during',
    priority: false,
    owner: '시공사·점검 수행기관',
    when: '법정·공정별 점검 시기',
    desc: '안전관리계획 대상 시 정기안전점검 등 점검계획과 결과보고·조치이행 자료의 제출·보관 여부를 확인합니다.',
    law: '건설기술 진흥법 제62조 / 시행령 제100조',
    url: LAW_URL.건설기술진흥법시행령,
    appliesWhen: { anyOf: ['excavate', 'scaffold', 'high'] },
  },

  // ───────────── 준공·정산 ─────────────
  {
    id: 'electrical',
    name: '전기공사 사용전검사·검측·시험 자료',
    stage: 'after',
    priority: false,
    owner: '시공사·전기설비 소유자',
    when: '사용·송전 전 해당 시',
    desc: '전기설비 종류·용량·검사대상에 따라 사용전검사, 시험성적서, 감리 및 준공서류를 확인합니다.',
    law: '전기안전관리법 및 관련 기준',
    url: LAW_URL.전기안전관리법,
    appliesWhen: { types: ['전기'] },
  },
  {
    id: 'fire',
    name: '소방시설 완공검사·감리 결과자료',
    stage: 'after',
    priority: false,
    owner: '관계인·시공사·감리업자',
    when: '사용승인·완공 시 해당 시',
    desc: '소방시설공사 신고·감리·완공검사 대상에 해당하는지 건축물과 설비의 조건으로 판정합니다.',
    law: '소방시설공사업법',
    url: LAW_URL.소방시설공사업법,
    appliesWhen: { types: ['소방'] },
  },
  {
    id: 'completion',
    name: '준공도서·시험성적서·검측 및 인수인계 자료',
    stage: 'after',
    priority: false,
    owner: '시공사·감독자',
    when: '준공 검사 및 인수인계',
    desc: '설계도서, 시방서, 공사계약 및 발주기관 요구에 따른 준공도면, 품질·시험 성적, 검측, 유지관리자료 등을 정리합니다.',
    law: '공사계약 조건·발주기관 지침(개별 확인)',
    url: LAW_URL.국가법령정보센터,
    appliesWhen: 'always',
  },
  {
    id: 'settlement',
    name: '안전관리비 사용내역·정산 증빙',
    stage: 'after',
    priority: false,
    owner: '시공사·발주자',
    when: '공사 완료·정산 단계',
    desc: '적용 대상과 계약조건에 따라 산업안전보건관리비 사용내역, 증빙 및 정산자료를 정리합니다.',
    law: '산업안전보건법 제72조 및 관련 고시',
    url: LAW_URL.산업안전보건법,
    appliesWhen: 'always',
  },
];
