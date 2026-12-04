// ============================================================
// 화면 주소(URL 경로)와 방문 기록 계산
// ------------------------------------------------------------
// GitHub Pages와 단일 파일 빌드는 실제 경로를 만들 수 없어서 주소의 # 뒤를 경로로 쓴다. 예: …/#/checklist
//   home      맨 처음 안내 화면
//   settings  입학연도·이수 유형 선택
//   checklist 졸업 요건 현황
//   그 밖      현황의 메뉴 하나하나 (아래 목록)
// ============================================================

// 현황에서 들어가는 "결과 확인" 화면
export const REPORT_ROUTES = ["remaining", "course-overview"];

// 요건 id → 경로 이름. 새 요건 화면을 만들면 여기에 한 줄 추가한다.
const REQUIREMENT_ROUTES = {
  totalCredits: "total-credits",
  basicLiberal: "basic-liberal-arts",
  coreLiberal: "core-liberal-arts",
  foreignLanguage: "foreign-language",
  majorBasic: "major-basic",
  subjectArea: "vocational-education",
  specialEducation: "special-education",
  secondMajor: "second-major",
  teaching: "teaching",
  certification: "graduation-certification",
};

// 요건의 경로 이름. 직업교육을 쓰지 않는 이수 유형의 표시과목 요건은 메뉴 이름이 "제2전공"이라 경로도 second-major이다.
export function routeOfRequirement(id, usesJobEducation) {
  if (id === "subjectArea" && !usesJobEducation) return REQUIREMENT_ROUTES.secondMajor;
  return REQUIREMENT_ROUTES[id];
}

// 지금 상태에서 보여줄 수 있는 경로로 바꾼다. 볼 수 없는 주소를 직접 열면 알맞은 화면으로 보낸다.
// - hasReadIntro: 안내 화면을 읽었는지 (링크로 새로 접속하면 false → 항상 home)
// - isStarted: 입학년도·이수 유형을 골라 입력이 있는지
// - menuRoutes: 지금 현황에서 들어갈 수 있는 경로 목록
export function resolveRoute(route, { hasReadIntro, isStarted, menuRoutes }) {
  if (!hasReadIntro || route === "home") return "home";
  if (!isStarted) return "settings";
  return menuRoutes.includes(route) ? route : "checklist"; // 시작한 뒤에는 settings 대신 현황 ("처음으로"로 초기화해야 다시 고른다)
}

// 화면의 깊이. 화면을 넘기는 방향을 정할 때 쓴다.
export function routeDepth(route) {
  return { home: 0, settings: 1, checklist: 2 }[route] ?? 3;
}

// 주소의 # 부분에서 경로 이름을 읽는다. 예: "#/checklist" → "checklist"
export function parseHash(hash) {
  return hash.replace(/^#\/?/, "") || "home";
}

// 뒤로가기를 눌렀을 때 거쳐야 할 순서대로 쌓은 방문 기록 모양. 열린 창은 하나마다 "modal" 칸을 더한다.
export function historyStack(route, modalCount) {
  const screens = route === "home" ? ["home"] : route === "settings" || route === "checklist" ? ["home", route] : ["home", "checklist", route];
  return [...screens, ...Array(modalCount).fill("modal")];
}

// 지금 방문 기록(current)을 원하는 모양(desired)으로 만들기 위해 다음에 할 일 하나. 같으면 null.
// current의 마지막 칸이 지금 보고 있는 기록이다. 두 목록의 첫 칸(home)은 항상 있다.
export function nextHistoryStep(current, desired) {
  let common = 0;
  while (common < current.length && common < desired.length && current[common] === desired[common]) common += 1;

  // 아직 없는 칸은 하나씩 쌓는다.
  if (common === current.length) return common === desired.length ? null : { push: desired.slice(0, common + 1) };
  // 남는 칸은 뒤로 돌아가서 없앤다.
  if (common === desired.length) return { go: common - current.length };
  // 서로 다른 칸이 있으면 그 칸까지 돌아간 다음 바꿔 쓴다.
  const extra = current.length - common - 1;
  return extra > 0 ? { go: -extra } : { replace: desired.slice(0, common + 1) };
}
