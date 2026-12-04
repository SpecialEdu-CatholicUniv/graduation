// ============================================================
// 탭 세션 상태 (sessionStorage)
// ------------------------------------------------------------
// 같은 탭에서 새로고침(F5)했을 때 "지금 보던 화면"을 그대로 유지하기 위한 저장소이다.
// sessionStorage는 탭을 닫으면 사라지므로, 링크로 새로 접속하면 비어 있는 상태로 시작한다.
// → 링크로 접속 = 항상 맨 처음 화면 / 새로고침 = 현재 화면과 입력 유지
//
// 학생이 입력한 내용(졸업 요건 체크)은 여기에 저장하지 않고, studentStorage.js(localStorage)에 따로 저장한다.
// 저장하는 것: { introRead: 안내 화면을 읽었는지, keptAdmissionYear: "처음으로" 때 남긴 입학연도 }
// 지금 보던 화면은 주소(#/…)에 남는다.
// ============================================================

const SESSION_KEY = "graduation-session";

// 이 탭에 저장된 화면 상태를 읽는다. 저장된 것이 없거나 읽을 수 없으면 빈 객체.
export function loadSessionState() {
  try {
    return JSON.parse(sessionStorage.getItem(SESSION_KEY)) ?? {};
  } catch {
    return {};
  }
}

// 화면 상태 일부를 저장한다. (기존 값은 유지하고 patch에 있는 항목만 바꾼다)
export function saveSessionState(patch) {
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ ...loadSessionState(), ...patch }));
  } catch {
    // 저장이 막힌 브라우저에서는 새로고침 때 처음 화면으로 돌아간다. (입력 내용은 따로 저장되어 있다)
  }
}
