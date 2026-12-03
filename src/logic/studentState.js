// ============================================================
// 학생이 화면에서 입력하는 값 (= 저장되는 값)
// ------------------------------------------------------------
// 졸업 요건을 만족했는지 여부는 여기에 저장하지 않는다.
// 판정 함수(evaluateGraduation)가 이 값으로 매번 새로 계산한다.
// ============================================================

import { TOTAL_REQUIRED_CREDITS, countRequirements } from "../rules/requirements.js";
import { getTrack } from "./utils.js";

// 입학년도나 이수 유형을 바꾸려면 "처음으로"를 눌러 입력을 모두 지우고 다시 시작한다.
// (일부만 남기면 학번·이수 유형에 맞지 않는 입력이 섞일 수 있어서 이렇게 한다.)

// 새 학생 입력 상태를 만든다.
// - admissionYear: 입학년도 (예: 2023)
// - trackId: 이수 유형 id (기본값: 제1전공심화)
// - secondMajorDepartment: 부전공·복수전공에서 고른 제2전공 학과(표시과목) id. 고르지 않았으면 null
export function createInitialState(admissionYear, trackId = "first-major", secondMajorDepartment = null) {
  return {
    admissionYear,
    trackId,

    // 요건 1: 성적표에 표시된 총 이수 학점 (학생이 직접 입력)
    // 대부분의 4학년이 기준을 채운 상태라서, 입력하는 수고를 줄이려고 기본값을 기준(130학점)으로 둔다.
    // (화면에서 "실제로 채웠는지 꼭 확인하라"는 경고를 함께 보여준다)
    totalCredits: TOTAL_REQUIRED_CREDITS,

    // 요건 1: 전공과목·교직과목 학점 평균이 기준을 만족하는지 (학생이 성적표를 보고 직접 체크)
    // 평균은 학생마다 달라서 기본값은 체크하지 않은 상태이다.
    gradesConfirmed: { major: false, teaching: false },

    // 전공·교직 과목 체크 목록. 예: { "02706": true }
    checkedCourses: {},

    // "특수교육대상학생진단및평가"를 어느 쪽 기본이수로 선택했는지 ("special" | "job")
    // 체크한 화면(특수교육 / 표시과목)에 따라 정해진다. 직업교육에서 선택하면 특수교육에는 중복과목으로 들어간다.
    diagnosisAssignedTo: "special",

    // "기초교양 요건을 모두 만족하였습니다" 체크. 체크하면 과목을 일일이 체크하지 않아도 기초교양을 이수한 것으로 본다.
    basicLiberalAllConfirmed: false,

    // "중핵교양 요건을 모두 만족하였습니다" 체크. 체크하면 과목을 일일이 입력하지 않아도 중핵교양을 이수한 것으로 본다.
    coreLiberalAllConfirmed: false,

    // "외국어 강의 이수 요건을 모두 만족하였습니다" 체크. 체크하면 학점을 입력하지 않아도 이수한 것으로 본다.
    foreignLanguageAllConfirmed: false,

    // 외국어 강의 이수 의무(2024학번부터): 중핵교양 외에 교양·전공기초에서 이수한 외국어 강의(A·B형) 학점
    foreignLanguageCredits: 0,

    // 외국어 강의 이수 의무: 전공(전공기초 제외) 과목 중 외국어 강의로 이수한 학점. 학과 최소이수학점에만 반영된다.
    foreignLanguageMajorCredits: 0,

    // 외국어 강의 이수 의무: 편입생·외국인 학생 면제이거나 해외 이수로 충족했는지
    foreignLanguageExempt: false,

    // 기초교양: 과목 목록을 학생이 고친 경우 customCourses에 저장 (null이면 입학년도 기본 목록 사용)
    basicLiberal: {
      customCourses: null, // 예: [{ name: "인간학1", credits: 2 }, ...]
      checked: {}, // 예: { "인간학1": true }
    },

    // 중핵교양: 학생이 입력한 이수 과목. 예: [{ area: "인문·사회", name: "철학의이해", credits: 3 }]
    coreLiberalCourses: [],

    // 전공기초: 사회과학계열 / 사회과학 외 과목 이수 여부 (체크하면 3학점을 이수한 것으로 저장)
    majorBasicFreeCredits: { social: 0, nonSocial: 0 },

    // 복수전공: 복수전공(제2전공)의 전공기초 과목을 이수했는지 (학점은 확인하지 않고 체크만 한다)
    secondMajorBasicDone: false,

    // 부전공: 학생이 직접 입력하는 제2전공 이수 학점
    // 제2전공 학과를 고른 경우 total(내가 이수한 제2전공 학점)의 처음 값은 이수 유형별 기준과 같다. (부전공 38, 복수전공 50)
    secondMajorCredits: {
      basic: 0,
      total: secondMajorDepartment ? (getTrack(trackId)?.secondMajor?.defaultTotalCredits ?? 0) : 0,
    },

    // 제2전공 교과교육영역 체크. 예: { theory: true, materials: true, essay: false }
    // (특수교육 교육과정영역은 checkedCourses에 과목 코드로 저장한다)
    secondMajorSubjectEducation: {},

    // 복수전공: 제2전공 학과에 이수 기준을 확인하고 충족했다고 직접 체크했는지
    // (제2전공 학과를 고르지 않은 경우에만 쓴다. 학과를 고르면 아래 기본이수 체크리스트로 판정한다)
    secondMajorConfirmed: false,

    // 제2전공 졸업요건(졸업시험 등) 충족 여부. 학과를 고른 경우 반드시 체크해야 이수로 판정한다.
    secondMajorRequirementsMet: false,

    // 제2전공 학과(표시과목) id. 예: "일반사회". 시작 화면의 학과 선택 창에서 고른다. (없으면 null)
    secondMajorDepartment,

    // 제2전공 기본이수과목 체크 목록. 예: { "3|정치학개론": true }  (키 만드는 법: secondMajorCourses.js 의 makeCourseKey)
    secondMajorChecked: {},

    // 제2전공 총 이수학점 기준. 학과마다 달라서 학생이 고칠 수 있고, 처음에는 이수 유형별 기본값이다. (부전공 38, 복수전공 50)
    // 학생이 지워서 0이 되면 입력하지 않은 상태(화면에서는 빈 칸)이고, 0이면 총 이수학점은 항상 미이수로 판정한다.
    // (학생이 이수한 학점은 secondMajorCredits.total 에 입력한다. 학과를 고르면 처음 값은 위 기준과 같다)
    secondMajorRequiredTotal: getTrack(trackId)?.secondMajor?.defaultTotalCredits ?? 0,

    // 횟수로 확인하는 항목. 기본값은 각 요건을 채운 횟수(적성검사 2, 심폐소생술 2, 성인지교육 4, 마약류 검사 1)이다.
    // 매번 입력하는 수고를 줄이기 위해서이고, 화면에서 "실제로 채웠는지 꼭 확인하라"는 경고를 함께 보여준다.
    counts: Object.fromEntries(countRequirements.map((rule) => [rule.id, rule.requiredCount])),

    // 졸업 인증(한국사 3급, 어학 성적 등)을 통과했는지
    certificationPassed: false,
  };
}
