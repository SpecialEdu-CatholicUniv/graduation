// ============================================================
// 중핵교양 과목 목록 (입학년도별 · 영역별)
// ------------------------------------------------------------
// 출처: 가톨릭대학교 "중핵교양선택필수과목 일람표" (학번별 교양 교육과정 안내 페이지)
//   2021 https://www.catholic.ac.kr/ko/support/curriculum2_2021.do  (2022~2026도 같은 형식의 주소)
// 중핵교양 과목은 모두 3학점이다. (그래서 과목명만 적는다)
//
// 화면의 "과목 선택"에서 영역을 고르면 그 영역의 과목이 목록으로 나온다.
// 학교가 과목을 바꾸거나(대체·폐지·신설) 새 학번 기준이 나오면 이 파일을 고친다.
//
// ⚠ 정리하면서 판단한 부분 (학과·학교 안내로 확인 필요)
//   - 2024학번부터는 "문화·예술" 영역이 없다. 안내 페이지의 이전영역이 "문화·예술"인 과목들은
//     "인문·사회"에 넣었다. (2026학번 안내 기준)
//   - 2024·2025학번의 "지식융합" 과목은 "휴먼·테크"에 넣었다. (2025·2026학번 안내에서 휴먼·테크로 표기)
//   - 2025학번 목록은 2024학번과 같게 두었다. (안내 페이지의 두 목록이 거의 같음)
//   - 한국가톨릭교양 공유대학에서 개설하는 과목(C코드로 표시)은 과목명이 확실하지 않아 넣지 않았다.
//   - 목록에 없는 과목은 "직접 입력"으로 넣으면 된다.
// ============================================================

import { findRuleForYear } from "./liberalArts.js";

// "과목1|과목2|..." 형태의 글자를 목록으로 바꾼다. (과목명에 쉼표가 들어가는 경우가 있어 | 로 나눈다)
const names = (text) => text.split("|");

// 목록에서 과목 이름 하나를 다른 이름으로 바꾼 새 목록을 만든다. (과목명이 바뀐 학번 사이에서 쓴다)
const rename = (list, from, to) => list.map((name) => (name === from ? to : name));

// 목록에서 과목을 뺀 새 목록을 만든다.
const without = (list, ...removed) => list.filter((name) => !removed.includes(name));

// ---------- 2021학번 (4개 영역) ----------
const humanities2021 = names(
  "국부론|글로컬시대협상의기술|대학생노동과인권|동양의지혜와윤리|동양철학의전통|문학과윤리|문학과종교|문화인류학|" +
    "미래를읽다:빈곤과불평등|백범일지의민족운동서사|사마천의역사이야기|삼국사기의이해와탐구|생명윤리와법|서양근대정치|" +
    "서양철학의전통|신화와인간|신화와철학|영화로보는한국사|음식윤리|자본시장과윤리|초보자를위한철학책읽기와토론|" +
    "학문,인간,윤리|한국근현대사회의역사와문화|행복한윤리적소비|현대사회와경제|현대사회와윤리적문제들|현대사회의성과문화|" +
    "한국어매체읽기|한국어의사소통기술|한국어학술작문|유럽문화와21세기시민경제",
);
const science2021 = names(
  "CSI영화를통해본과학-사회적쟁점|과학의논쟁|뇌와인지|동물들의드라마|물리학자와함께보는SF|발명과특허|비만과과학|" +
    "세상을바꾼물리학|수학으로바라보는아름다운세상|스트레스와적응|우연의과학:통계학|유클리드와비유클리드 기하학|" +
    "인간성장의심리학|인류와환경|과학기술시대의삶|진화생물학의철학|질병의과학|천문학의세계|화학이만든하루|환경과패션|" +
    "긍정의과학|복잡계네트워크로바라본세상|바이러스전쟁|인체해부하기",
);
const culture2021 = names(
  "감성커뮤니케이션시대의색채과학|뉴미디어예술의이해|디지털필름메이킹|멋대로맛대로음식비평|미디어와패션아이콘|미디어의발전과문화|" +
    "북디자인과치유|사진과소셜미디어|서양건축이야기|설화와애니매이션|시각예술여행|신화적상상력과게임 미디어|" +
    "애니메이션속상상과현실|우리시대의셰익스피어|음악으로듣는문화와사회|캐릭터유니버스|한국문학과대중문화|한국어와대중문화|" +
    "한국인의집과공간문화|한국전통사회의역사와 문화|한국힙합의랩탐구|시네마외전",
);
const humanTech2021 = names(
  "AI와함께살아가기|DNA혁명,DNA편집|개인정보와정보인권|과몰입과스마트디지털 사회|기계학습과인공지능의 이해|기업가정신과기술창업|" +
    "데이터분석의기초|디지털혁신:기계,플랫폼,군중|물질중독과인간행동|미래를여는소셜이노베이션|사이버스페이스의 정보윤리|" +
    "세상을바꾸는미래기술|윤리적AI로봇|인간,경험그리고네트워크|인간의미래를향한질문과선택|재미있는바이오정보통신세상알아보기|" +
    "사회혁신가가만드는세상|코딩과알고리즘|코딩으로시작하는회계|트랜스휴머니티와인간 이해|온라인플랫폼을활용한셀프인테리어|" +
    "휴머노이드로봇|사용자경험디자인",
);

// ---------- 2022학번 (5개 영역: 글로벌·외국어 신설) ----------
const humanities2022 = rename(humanities2021, "현대사회와경제", "현대사회와거시경제");
const science2022 = [...without(rename(science2021, "질병의과학", "질병과과학"), "비만과과학"), "수학없는물리"];
const culture2022 = [...culture2021, "현대한국사회의문화읽기"];
const humanTech2022 = names(
  "AI와함께살아가기|DNA혁명,DNA편집|개인정보와정보인권|과몰입과스마트디지털 사회|기계학습과인공지능의 이해|기업가정신과기술창업|" +
    "데이터분석의기초|디지털혁신:기계,플랫폼,군중|물질중독과인간행동|미래를여는소셜이노베이션|사이버스페이스의 정보윤리|" +
    "세상을바꾸는미래기술|윤리적AI로봇|재미있는바이오정보통신세상알아보기|사회혁신과체인지메이커|코딩과알고리즘|" +
    "코딩으로시작하는회계|온라인플랫폼을활용한셀프인테리어|휴머노이드로봇|사용자경험디자인|프로젝트어드벤처디자인|" +
    "데이터분석을위한R프로그래밍입문|빅데이터이해와활용|블록코딩과AI",
);
const global2022 = names(
  "Career English|World News in English|World Literature in English|Pronouncing English Like a Native Speaker|" +
    "Academic Reading|Global Cultural Literacy|Quiddity of Man",
);

// ---------- 2023학번 ----------
const humanities2023 = [...humanities2022, "스트레스와 적응", "인간의감정"];
const science2023 = without(science2022, "스트레스와적응");
const humanTech2023 = [...humanTech2022, "디지털이코노믹스"];
const global2023 = names(
  "Law and Neuroscience|Navigating the International Business Environment|International Journalism for Digital Media|" +
    "Global Consciousness through World Literature|Pronouncing English Like a Native Speaker|" +
    "Critical Reading Across the Disciplines|Global Cultural Literacy|Quiddity of humanity|Global Business and Legal Issues|" +
    "Global Environmental Issues|Global Health from Multidisciplinary Perspectives|Introduction to International Organizations|" +
    "Understanding K-Contents in Glocal Context",
);

// ---------- 2024·2025학번 (DESIGN 영역 신설, 문화·예술 영역은 인문·사회로 통합) ----------
// "(영어)"가 붙은 과목은 영어로 열리는 강의이다. 외국어 강의 이수 학점에 포함된다. (isEnglishCourse 참고)
const design2024 = ["I-DESIGN", "Career-DESIGN", "I-DESIGN(영어)", "Career-DESIGN(영어)"];
const humanities2024 = [
  ...names(
    "국부론|글로컬시대협상의기술|대학생노동과인권|동양의지혜와윤리|동양철학의전통|문학과윤리|문학과종교|문화인류학|" +
      "미래를읽다:빈곤과불평등|백범일지의민족운동서사|사마천의역사이야기|삶의고통과그의미에대하여|삼국사기의이해와탐구|생명윤리와법|" +
      "서양근대정치|서양철학의전통|신화와인간|신화와철학|영화로보는한국사|음식윤리|자본시장과윤리|초보자를위한철학책읽기와토론|" +
      "학문,인간,윤리|한국근현대사회의역사와문화|행복한윤리적소비|현대사회와거시경제|현대사회와윤리적문제들|현대사회의성과문화|" +
      "OTT로읽는철학|한국어매체읽기|한국어의사소통기술|한국어학술작문|스트레스와 적응|유럽문화와21세기시민경제|인간의감정",
  ),
  // 이전 영역이 문화·예술이던 과목
  ...names(
    "감성커뮤니케이션시대의색채과학|뉴미디어예술의이해|디지털필름메이킹|멋대로맛대로음식비평|미디어와패션아이콘|미디어의발전과문화|" +
      "사진과소셜미디어|서양건축이야기|설화와애니매이션|시각예술여행|애니메이션속상상과현실|음악으로듣는문화와사회|" +
      "한국문학과대중문화|한국어와대중문화|한국인의집과공간문화|한국전통사회의역사와문화|현대한국사회의문화읽기|북디자인과치유|" +
      "시네마외전|신화적상상력과게임미디어|우리시대의셰익스피어|한국힙합의랩탐구|캐릭터유니버스",
  ),
];
const science2024 = names(
  "CSI영화를통해본과학-사회적쟁점|과학의논쟁|뇌와인지|동물들의드라마|물리학자와함께보는SF|발명과특허|세상을바꾼물리학|" +
    "수학으로바라보는아름다운세상|우연의과학:통계학|유클리드와비유클리드 기하학|인간성장의심리학|인류와환경|과학기술시대의삶|" +
    "진화생물학의철학|질병과과학|천문학의세계|화학이만든하루|환경과패션|긍정의과학|복잡계네트워크로바라본세상|바이러스전쟁|" +
    "인체해부하기|수학없는물리|공동의집지구,환경보존하기|위기의집: 지구생존기",
);
const humanTech2024 = names(
  "AI와함께살아가기|4차산업혁명과데이터경영|DNA혁명,DNA편집|개인정보와정보인권|과몰입과스마트디지털 사회|기계학습과인공지능의 이해|" +
    "기업가정신과기술창업|데이터분석의기초|디지털혁신:기계,플랫폼,군중|물질중독과인간행동|세상을바꾸는임팩트커리어|" +
    "사이버스페이스의 정보윤리|세상을바꾸는미래기술|윤리적AI로봇|재미있는바이오정보통신세상알아보기|" +
    // 아래는 안내 페이지에서 "지식융합"으로 따로 묶여 있던 과목
    "디지털이코노믹스|소셜앙트레프레너십|코딩과알고리즘|코딩으로시작하는회계|온라인플랫폼을활용한셀프인테리어|휴머노이드로봇|" +
    "사용자경험디자인|프로젝트어드벤처디자인|데이터분석을위한R프로그래밍입문|빅데이터이해와활용|블록코딩과AI",
);
const global2024 = names(
  "Legal Psychology|Navigating the International Business Environment|International Journalism for Digital Media|" +
    "Global Consciousness through World Literature|Pronouncing English Like a Native Speaker|" +
    "Critical Reading Across the Disciplines|Global Cultural Literacy|Quiddity of humanity|Global Business and Legal Issues|" +
    "Global Environmental Issues|Global Health from Multidisciplinary Perspectives|" +
    "Discrimination and Conflicts in Contemporary Society|Understanding K-Contents in Glocal Context",
);

// ---------- 2026학번 ----------
const design2026 = ["I-DESIGN", "Career-DESIGN", "Global I-DESIGN", "Global Career DESIGN"];
const humanities2026 = names(
  "국부론|대학생노동과인권|동과서,횡단의철학|문명의교류,사유의모험|문학과윤리|문학과종교|문화인류학|미래를읽다:빈곤과불평등|" +
    "사마천의역사이야기|삶의고통과그의미에대하여|삼국사기의이해와탐구|생명윤리와법|서양근대정치|서양철학의전통|신화와스토리텔링|" +
    "신화와철학|영화로보는한국사|유럽문화와21세기시민경제|음식윤리|자본시장과윤리|초보자를위한철학책읽기와토론|학문,인간,윤리|" +
    "한국근현대사회의역사와문화|한국대중문화의역사|한국어매체읽기|한국어의사소통기술|한국어학술작문|행복한윤리적소비|" +
    "현대사회와거시경제|현대사회와윤리적문제들|현대사회의성과문화|아이돌팬덤학|OTT로읽는철학|스트레스와 적응|인간의감정|" +
    "감성커뮤니케이션시대의색채과학|뉴미디어예술의이해|디지털필름메이킹|멋대로맛대로음식비평|미디어와패션아이콘|미디어의발전과문화|" +
    "사진과소셜미디어|서양건축이야기|설화와애니매이션|시각예술여행|애니메이션속상상과현실|음악으로듣는문화와사회|" +
    "한국문학과대중문화|한국어와대중문화|한국인의집과공간문화|한국전통사회의역사와문화|현대한국사회의문화읽기|북디자인과치유|" +
    "시네마외전|신화적상상력과게임미디어|우리시대의셰익스피어|한국힙합의랩탐구|캐릭터유니버스",
);
const science2026 = names(
  "CSI영화를통해본과학-사회적쟁점|과학기술시대의삶|긍정의과학|뇌와인지|동물들의드라마|물리학자와함께보는SF|바이러스전쟁|발명과특허|" +
    "복잡계네트워크로바라본세상|세상을바꾼물리학|수학없는물리|수학으로바라보는아름다운세상|우연의과학:통계학|" +
    "유클리드와비유클리드기하학|인간성장의심리학|인류와환경|인체해부하기|질병과과학|천문학의세계|화학이만든하루|환경과패션|" +
    "의류과학과지속가능성|과학자의이성과열정|공동의집지구,환경보존하기|과학의논쟁|위기의집: 지구생존기",
);
const humanTech2026 = names(
  "4차산업혁명과데이터경영|AI와함께살아가기|DNA혁명,DNA편집|개인정보와정보인권|과몰입과스마트디지털 사회|기계학습과인공지능의 이해|" +
    "기업가정신과기술창업|데이터분석을위한R프로그래밍입문|데이터분석의기초|디자인의이해|디지털이코노믹스|디지털혁신:기계,플랫폼,군중|" +
    "물질중독과인간행동|사용자경험디자인|사이버스페이스의 정보윤리|생성형AI기반집단인공지능|세상을바꾸는미래기술|" +
    "세상을바꾸는임팩트커리어|소셜앙트레프레너십|온라인플랫폼을활용한셀프인테리어|윤리적AI로봇|프로젝트어드벤처디자인|" +
    "재미있는정보통신융합세계|디지털비즈니스콘셉트와기획|블록코딩과AI|빅데이터이해와활용|코딩과알고리즘|휴머노이드로봇",
);
const global2026 = names(
  "중어1|중어2|일어1|일어2|프랑스어1|프랑스어2|Critical Reading Across the Disciplines|" +
    "Global Consciousness through World Literature|Global Cultural Literacy|Global Environmental Issues|" +
    "Global Health from Multidisciplinary Perspectives|International Journalism for Digital Media|Legal Psychology|" +
    "Navigating the International Business Environment|Pronouncing English Like a Native Speaker|Quiddity of humanity|" +
    "Animal Law and Ethics : Morality, Policy and Practice|Cyber Crime in Social Media&Law|" +
    "SDGs in Action : Policy, Challenges, and Solutions|Discrimination and Conflicts in Contemporary Society|" +
    "Global Business and Legal Issues|Understanding K-Contents in Glocal Context",
);

// 입학년도 → 영역 이름 → 과목 이름 목록
// (영역 이름은 liberalArts.js 의 중핵교양 영역 이름과 같아야 한다)
export const coreCourseCatalog = {
  2021: { "인문·사회": humanities2021, "자연·과학": science2021, "문화·예술": culture2021, "휴먼·테크": humanTech2021 },
  2022: {
    "인문·사회": humanities2022,
    "자연·과학": science2022,
    "문화·예술": culture2022,
    "휴먼·테크": humanTech2022,
    "글로벌·외국어": global2022,
  },
  2023: {
    "인문·사회": humanities2023,
    "자연·과학": science2023,
    "문화·예술": culture2022,
    "휴먼·테크": humanTech2023,
    "글로벌·외국어": global2023,
  },
  2024: {
    DESIGN: design2024,
    "인문·사회": humanities2024,
    "자연·과학": science2024,
    "휴먼·테크": humanTech2024,
    "글로벌·외국어": global2024,
  },
  2025: {
    DESIGN: design2024,
    "인문·사회": humanities2024,
    "자연·과학": science2024,
    "휴먼·테크": humanTech2024,
    "글로벌·외국어": global2024,
  },
  2026: {
    DESIGN: design2026,
    "인문·사회": humanities2026,
    "자연·과학": science2026,
    "휴먼·테크": humanTech2026,
    "글로벌·외국어": global2026,
  },
};

// 영어로 열리는 강의인지 과목 이름으로 알아낸다. (이름이 "(영어)"로 끝나면 영어 강의. 예: "I-DESIGN(영어)")
export function isEnglishCourse(courseName) {
  return typeof courseName === "string" && courseName.trim().endsWith("(영어)");
}

// 과목 선택 목록에 보여줄 과목 이름을 돌려준다.
// 이미 추가한 과목은 빼고, 일반/영어 강의는 같은 과목이므로 한쪽을 추가했으면 다른 쪽도 뺀다.
// 예: "I-DESIGN(영어)"를 추가했으면 "I-DESIGN"도 보이지 않는다.
export function getSelectableCourseNames(courseNames, addedNames) {
  // 저장된 데이터에는 과목명이 없는 항목도 있을 수 있어 빈 문자열로 다룬다.
  const withoutEnglishMark = (name) => (name ?? "").trim().replace(/\(영어\)$/, "").trim();
  const addedCourses = new Set(addedNames.map(withoutEnglishMark));
  return courseNames.filter((name) => !addedCourses.has(withoutEnglishMark(name)));
}

// 입학년도와 영역에 해당하는 중핵교양 과목 이름 목록을 돌려준다. 없으면 빈 목록.
// (목록이 아직 없는 새 학번은 가장 최근 학번의 목록을 대신 쓴다)
export function getCoreCourseNames(admissionYear, areaName) {
  const catalog = findRuleForYear(coreCourseCatalog, admissionYear);
  return catalog?.[areaName] ?? [];
}
