// ============================================================
// 교양 데이터 (기초교양 · 중핵교양) — 입학년도별
// ------------------------------------------------------------
// 출처: 학과에서 확인한 학번별 교양 이수 기준 (학교 교양 이수 안내)
//
// 기초교양은 학번마다 조금씩 다르므로 아래 목록은 "기본값"이다.
// 화면에서는 학생이 과목을 추가·삭제·학점 수정할 수 있게 만들어, 실제 본인 기준에 맞춘다.
// ============================================================

// ---------- 기초교양: 필수 과목 목록 ----------
// 2021~2023학번은 과목 구성이 같다. (키스톤디자인 2과목 2학점씩 + 나머지 = 13학점)
const basic2021to2023 = [
  { name: "인간학1", credits: 2, term: "1-1" },
  { name: "키스톤디자인·인문창의", credits: 2, term: "1-1" },
  { name: "생애진로와커리어디자인", credits: 1, term: "1-1" },
  { name: "인간학2", credits: 2, term: "1-2" },
  { name: "키스톤디자인·창의설계", credits: 2, term: "1-2" },
  { name: "그리스도교사상과문화", credits: 2, term: "2-2" },
  { name: "사랑나누기", credits: 2, term: "3-1" },
];

// 2024학번 이후: 키스톤디자인이 3학점 1과목으로 통합
const basic2024later = [
  { name: "인간학1", credits: 2, term: "1-1" },
  { name: "인간학2", credits: 2, term: "1-2" },
  { name: "그리스도교사상과문화", credits: 2, term: "2-1" },
  { name: "키스톤디자인", credits: 3, term: "2-2" },
  { name: "사랑나누기", credits: 2, term: "3-1" },
];

// 입학년도 → { totalCredits: 기초교양 총 학점, courses: 필수 과목 }
export const basicLiberalArts = {
  2021: { totalCredits: 13, courses: basic2021to2023 },
  2022: { totalCredits: 13, courses: basic2021to2023 },
  2023: { totalCredits: 13, courses: basic2021to2023 },
  2024: { totalCredits: 11, courses: basic2024later },
  2025: { totalCredits: 11, courses: basic2024later },
  2026: { totalCredits: 11, courses: basic2024later },
};

// ---------- 중핵교양: 영역 목록 ----------
// 중핵교양 과목은 모두 3학점이다. 과목은 학생이 직접 입력한다.
// 판정 규칙: ① 영역마다 minCredits 이상 이수 ② 중핵교양 전체 합계가 totalCredits 이상
// (영역 최소 학점의 합이 총 학점보다 작으면, 남는 학점은 어느 영역에서 채워도 된다.)
export const CORE_COURSE_CREDITS = 3;

// 영역 하나의 이수 기준을 만든다. 기본 최소 학점은 3학점(1과목).
// note는 화면에서 영역 이름 옆에 보여줄 안내 (선택)
const area = (name, minCredits = CORE_COURSE_CREDITS, note = "") => ({ name, minCredits, note });

const coreAreas2020to2021 = [area("인문·사회"), area("자연·과학"), area("문화·예술"), area("휴먼·테크")];
const coreAreas2022to2023 = [...coreAreas2020to2021, area("글로벌·외국어")];

// 2024학번: DESIGN 영역의 I-DESIGN, Career-DESIGN 2과목(6학점)이 필수이고,
// 그 외 4개 영역(인문·사회, 자연·과학, 휴먼·테크, 글로벌·외국어)에서 3학점씩 이수해 총 18학점이다.
// (외국어 강의 이수 의무는 아래 foreignLanguageRules 에서 따로 다룬다.)
const coreAreas2024 = [
  area("DESIGN", 6, "I-DESIGN, Career-DESIGN 필수"),
  area("인문·사회"),
  area("자연·과학"),
  area("휴먼·테크"),
  area("글로벌·외국어"),
];

// 2025·2026학번: 4개 영역에서 1과목(3학점) 이상씩 이수하고, 총 18학점을 채운다.
// 영역 최소 학점의 합(12)보다 총 학점(18)이 크므로, 남는 6학점은 어느 영역에서든 채워도 된다.
const coreAreas2025later = [
  area("인문·사회"),
  area("자연·과학"),
  area("휴먼·테크"),
  area("글로벌·외국어"),
];

// 입학년도 → { totalCredits: 중핵교양 총 학점, areas: 영역별 최소 이수 기준 }
export const coreLiberalArts = {
  2020: { totalCredits: 12, areas: coreAreas2020to2021 },
  2021: { totalCredits: 12, areas: coreAreas2020to2021 },
  2022: { totalCredits: 15, areas: coreAreas2022to2023 },
  2023: { totalCredits: 15, areas: coreAreas2022to2023 },
  2024: { totalCredits: 18, areas: coreAreas2024 },
  2025: { totalCredits: 18, areas: coreAreas2025later },
  2026: { totalCredits: 18, areas: coreAreas2025later },
};

// ---------- 외국어 강의 이수 의무 (2024학번부터) ----------
// 교양(기초·중핵·자유선택)과 전공기초 교과목 중 "외국어 강의 A형·B형"으로 지정된 과목을 일정 학점 이상 이수해야 한다.
// 이수하지 않으면 수료·졸업이 불가능하다. 편입생·외국인 학생은 면제이고, 해외 이수 학점도 인정된다.
//   requiredCredits  이수해야 하는 최소 학점
//   countsCoreGlobal true면 중핵교양 글로벌·외국어 영역의 학점을 이 학점에 포함해서 센다
// ⚠ 2026학번은 안내문에 "중핵 글로벌·영어 3학점 포함" 문구가 없어서 포함하지 않는 것으로 두었다. (학과 확인 필요)
export const foreignLanguageRules = {
  2024: { requiredCredits: 5, countsCoreGlobal: true },
  2025: { requiredCredits: 6, countsCoreGlobal: true }, // 특수교육과는 6학점
  2026: { requiredCredits: 6, countsCoreGlobal: false }, // 특수교육과는 6학점
};

// ---------- 입학년도 ----------

// 선택할 수 있는 가장 오래된 입학년도 (시트 기준 2021학번부터)
export const FIRST_ADMISSION_YEAR = 2021;

// 선택 가능한 입학년도 목록을 만든다. (2021학번 ~ 올해)
// 해마다 목록을 직접 고치지 않아도 새 학번이 자동으로 늘어난다.
export function getAdmissionYears() {
  const thisYear = new Date().getFullYear();
  const years = [];
  for (let year = FIRST_ADMISSION_YEAR; year <= thisYear; year++) years.push(year);
  return years;
}

// 입학년도 선택의 기본값: 올해 - 3 (졸업사정이 필요한 4학년이 가장 많이 쓰기 때문)
// 예: 2026년이면 2023학번. 가장 오래된 학번(2021)보다 작아지면 2021학번으로 맞춘다.
export function getDefaultAdmissionYear() {
  return Math.max(FIRST_ADMISSION_YEAR, new Date().getFullYear() - 3);
}

// 기준 데이터가 등록된 가장 최근 입학년도
export function getLatestRuleYear() {
  return Math.max(...Object.keys(coreLiberalArts).map(Number));
}

// 입학년도에 해당하는 기준을 표(basicLiberalArts, coreLiberalArts)에서 찾는다.
// 아직 등록되지 않은 새 학번이면, 그보다 앞선 학번 중 가장 최근 기준을 대신 쓴다.
// (새 학번 기준이 바뀌면 위 표에 해당 학번을 추가하면 된다.)
export function findRuleForYear(table, year) {
  const availableYears = Object.keys(table).map(Number).filter((tableYear) => tableYear <= year);
  if (availableYears.length === 0) return null;
  return table[Math.max(...availableYears)];
}
