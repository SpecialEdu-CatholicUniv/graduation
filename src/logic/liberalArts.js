// ============================================================
// 교양·전공기초 요건 판정: 기초교양(2) · 중핵교양(3) · 전공기초(4)
// ============================================================

import { basicLiberalArts, coreLiberalArts, foreignLanguageRules, findRuleForYear } from "../rules/liberalArts.js";
import { isEnglishCourse } from "../rules/coreCourses.js";
import { majorBasic } from "../rules/requirements.js";
import { majorBasicRequiredCourse } from "../rules/courses.js";
import { getTrack } from "./utils.js";

// ===== 요건 2: 기초교양 =====

// 학생이 보게 될 기초교양 과목 목록을 구한다.
// 학생이 직접 고친 목록이 있으면 그것을, 없으면 입학년도 기본 목록을 쓴다.
export function getBasicLiberalCourses(state) {
  if (state.basicLiberal.customCourses !== null) return state.basicLiberal.customCourses;
  return findRuleForYear(basicLiberalArts, state.admissionYear)?.courses ?? [];
}

// 기초교양을 판정한다. 목록의 모든 과목을 체크해야 이수 완료이다.
// 학생이 "요건을 모두 만족하였습니다"를 체크했다면(allConfirmed) 과목 체크와 상관없이 이수로 본다.
export function evaluateBasicLiberal(state) {
  const courses = getBasicLiberalCourses(state);
  const checkedCourses = courses.filter((course) => state.basicLiberal.checked[course.name]);

  const requiredCredits = courses.reduce((sum, course) => sum + course.credits, 0);
  const earnedCredits = checkedCourses.reduce((sum, course) => sum + course.credits, 0);
  const allConfirmed = state.basicLiberalAllConfirmed === true;

  return {
    completed: allConfirmed || (courses.length > 0 && checkedCourses.length === courses.length),
    allConfirmed,
    requiredCredits,
    earnedCredits,
    missing: courses.filter((course) => !state.basicLiberal.checked[course.name]).map((c) => c.name),
  };
}

// ===== 요건 3: 중핵교양 =====

// 중핵교양을 판정한다.
//  ① 영역마다 최소 학점 이상 이수  ② 전체 합계가 총 학점 이상
// (영역 최소 학점의 합이 총 학점보다 작으면, 남는 학점은 아무 영역에서 채워도 된다.)
// 학생이 "요건을 모두 만족하였습니다"를 체크했다면(allConfirmed) 입력한 과목과 상관없이 이수로 본다.
export function evaluateCoreLiberal(state) {
  const allConfirmed = state.coreLiberalAllConfirmed === true;

  const rule = findRuleForYear(coreLiberalArts, state.admissionYear);
  if (!rule) return { completed: allConfirmed, allConfirmed, areas: [], earnedCredits: 0, requiredCredits: 0 };

  // 영역별 이수 학점 계산
  const areas = rule.areas.map((area) => {
    const earned = state.coreLiberalCourses
      .filter((course) => course.area === area.name)
      .reduce((sum, course) => sum + course.credits, 0);

    return { name: area.name, minCredits: area.minCredits, note: area.note, earned, completed: earned >= area.minCredits };
  });

  // 목록에 없는 영역으로 입력된 과목은 합계에 포함하지 않는다.
  const earnedCredits = areas.reduce((sum, area) => sum + area.earned, 0);

  return {
    completed: allConfirmed || (areas.every((area) => area.completed) && earnedCredits >= rule.totalCredits),
    allConfirmed,
    areas,
    earnedCredits,
    requiredCredits: rule.totalCredits,
  };
}

// ===== 외국어 강의 이수 의무 (2024학번부터) =====

// 외국어 강의 이수 의무를 판정한다. 두 기준(rules/liberalArts.js 참고)을 모두 채워야 한다.
// ② 교양·전공기초 학점 = (중핵교양 글로벌·외국어 영역에서 입력한 학점, 그 학번에서 포함해 주는 경우)
//     + (중핵교양에서 입력한 영어 강의 "○○(영어)" 학점, 예: I-DESIGN(영어)) + 학생이 입력한 그 외 교양·전공기초 외국어 강의 학점
// ① 학과 학점 = ② + 학생이 입력한 전공 외국어 강의 학점
// 면제(편입생·외국인 학생) 또는 해외 이수로 충족했다고 체크하면 ②만 채운 것으로 본다.
// "요건을 모두 만족하였습니다"를 체크했다면(allConfirmed) 학점과 상관없이 이수로 본다.
// 이 의무가 없는 학번(2023학번 이전)이면 null을 돌려준다.
export function evaluateForeignLanguage(state) {
  const rule = findRuleForYear(foreignLanguageRules, state.admissionYear);
  if (!rule) return null;

  const coreGlobalCredits = rule.countsCoreGlobal
    ? state.coreLiberalCourses
        .filter((course) => course.area === "글로벌·외국어")
        .reduce((sum, course) => sum + course.credits, 0)
    : 0;
  // 영어로 열린 강의("(영어)"로 끝나는 과목)는 어느 영역이든 외국어 강의로 인정한다.
  // 글로벌·외국어 영역 과목은 위에서 이미 셌으므로 겹쳐 세지 않게 뺀다.
  const englishCourseCredits = state.coreLiberalCourses
    .filter((course) => isEnglishCourse(course.name) && course.area !== "글로벌·외국어")
    .reduce((sum, course) => sum + course.credits, 0);
  const extraCredits = state.foreignLanguageCredits ?? 0;
  const majorCredits = state.foreignLanguageMajorCredits ?? 0;
  const exempt = state.foreignLanguageExempt === true;
  const liberalCredits = coreGlobalCredits + englishCourseCredits + extraCredits;
  const earnedCredits = liberalCredits + majorCredits;
  const allConfirmed = state.foreignLanguageAllConfirmed === true;
  const liberalCompleted = exempt || liberalCredits >= rule.liberalCredits;

  return {
    completed: allConfirmed || (liberalCompleted && earnedCredits >= rule.requiredCredits),
    allConfirmed,
    requiredCredits: rule.requiredCredits, // 학과 최소이수학점
    earnedCredits, // 학과 기준으로 센 학점
    liberalRequired: rule.liberalCredits,
    liberalCredits,
    liberalCompleted,
    countsCoreGlobal: rule.countsCoreGlobal,
    coreGlobalCredits,
    englishCourseCredits,
    extraCredits,
    majorCredits,
    exempt,
  };
}

// ===== 요건 4: 전공기초 =====

// 전공기초(9학점)를 판정한다.
// 장애의이해와재활(필수) + 사회과학계열 과목 + 사회과학 외 과목 (각 3학점)
// 복수전공이면 복수전공(제2전공)의 전공기초 과목 이수도 함께 확인한다. (학점은 보지 않고 체크 여부만 확인)
export function evaluateMajorBasic(state) {
  const track = getTrack(state.trackId);
  const requiredCourseChecked = state.checkedCourses[majorBasicRequiredCourse.code] === true;

  const needsSecondMajorBasic = track.secondMajor?.requiresBasicCourses === true;
  const secondMajorBasicDone = !needsSecondMajorBasic || state.secondMajorBasicDone === true;

  // 계열별로 필요한 학점을 채웠는지 확인한다.
  const slots = majorBasic.freeSlots.map((slot) => {
    const earned = state.majorBasicFreeCredits[slot.id] ?? 0;
    return { id: slot.id, label: slot.label, requiredCredits: slot.credits, earned, completed: earned >= slot.credits };
  });

  return {
    completed: requiredCourseChecked && slots.every((slot) => slot.completed) && secondMajorBasicDone,
    requiredCourseChecked,
    slots,
    needsSecondMajorBasic,
    secondMajorBasicDone,
  };
}
