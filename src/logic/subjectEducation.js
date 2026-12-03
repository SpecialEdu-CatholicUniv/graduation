// ============================================================
// 제2전공에서 과목을 체크해서 확인하는 두 영역
//   1) 교과교육영역: 부전공·복수전공 모두 3과목 필수 (전문상담교사 등은 제외)
//   2) 특수교육 교육과정영역: 부전공·복수전공(특수 2전공)에서 3과목 필수, 학점은 제2전공 이수학점의 최소값에 포함한다
// ============================================================

import { majorCourses } from "../rules/courses.js";
import {
  subjectEducationBySubject,
  GENERIC_SUBJECT_EDUCATION,
  SUBJECT_EDUCATION_EXEMPT_IDS,
  SUBJECT_EDUCATION_CREDITS,
} from "../rules/subjectEducation.js";
import { getTrack, sumCredits } from "./utils.js";

// 교과교육 3과목의 저장 키 (순서는 rules의 과목 순서와 같다). 학과가 달라도 같은 키를 쓴다.
const SUBJECT_EDUCATION_KEYS = ["theory", "materials", "essay"];

// 특수교육 교육과정 3과목 (국어·사회 / 수학·과학 / 예술·체육)
const specialCurriculumCourses = majorCourses.filter((course) => course.group === "curriculum");

// 교과교육영역 이수 상황. 필요 없는 경우(제2전공 없음, 면제 학과)에는 items가 비고 completed는 true이다.
// - 반환: { items: [{ key, name, credits, checked }], missing: [과목명], credits: 체크한 학점, completed }
export function evaluateSubjectEducation(state) {
  const needed = getTrack(state.trackId).secondMajor !== null && !SUBJECT_EDUCATION_EXEMPT_IDS.includes(state.secondMajorDepartment);
  const names = needed ? (subjectEducationBySubject[state.secondMajorDepartment] ?? GENERIC_SUBJECT_EDUCATION) : [];

  const items = names.map((name, index) => {
    const key = SUBJECT_EDUCATION_KEYS[index];
    return { key, name, credits: SUBJECT_EDUCATION_CREDITS, checked: state.secondMajorSubjectEducation?.[key] === true };
  });
  const missing = items.filter((item) => !item.checked).map((item) => item.name);

  return { items, missing, credits: sumCredits(items.filter((item) => item.checked)), completed: missing.length === 0 };
}

// 특수교육 교육과정영역 이수 상황. 해당하지 않는 이수 유형이면 items가 비고 completed는 true, 학점은 0이다.
// - 반환: { items: [{ code, name, credits, checked }], missing: [과목명], credits: 체크한 학점, completed }
export function evaluateSpecialCurriculum(state) {
  const applies = getTrack(state.trackId).secondMajor?.includesSpecialCurriculum === true;

  const items = (applies ? specialCurriculumCourses : []).map(({ code, name, credits }) => ({
    code,
    name,
    credits,
    checked: state.checkedCourses[code] === true,
  }));
  const missing = items.filter((item) => !item.checked).map((item) => item.name);

  return { items, missing, credits: sumCredits(items.filter((item) => item.checked)), completed: missing.length === 0 };
}
