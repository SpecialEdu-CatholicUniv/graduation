// ============================================================
// 졸업 요건 종합 판정
// 학생 입력 상태(studentState) 하나를 받아 모든 요건의 이수 여부를 계산한다.
// 화면은 이 함수의 결과를 그대로 보여주기만 한다.
// ============================================================

import { TOTAL_REQUIRED_CREDITS } from "../rules/requirements.js";
import { getTrack } from "./utils.js";
import {
  sortIntoSides,
  evaluateSpecialEducation,
  evaluateJobEducation,
  evaluateSecondMajor,
} from "./major.js";
import { evaluateBasicLiberal, evaluateCoreLiberal, evaluateForeignLanguage, evaluateMajorBasic } from "./liberalArts.js";
import { evaluateTeaching } from "./teaching.js";
import { evaluateGradeAverages } from "./grades.js";

// 제2전공 요건의 제목. 학과를 골랐으면 어느 학과인지 적는다. 예: "제2전공 (국사학과 확인)"
function secondMajorTitle(secondMajor) {
  if (secondMajor.byDepartment) return `제2전공 (${secondMajor.department.department} 확인)`;
  return "제2전공 이수 (학과 확인)";
}

// 부전공·복수전공(특수 2전공)의 제2전공 요건 제목. 학과를 골랐으면 표시과목(없는 학과는 이수 자격)을 적는다.
// 예: "제2전공 (표시과목: 철학)", 학과를 고르지 않았으면 "제2전공"
function subjectAreaTitle(secondMajor) {
  if (!secondMajor.byDepartment) return "제2전공";
  const { isSecondarySubject, subjectName, certificate } = secondMajor.department;
  return isSecondarySubject ? `제2전공 (표시과목: ${subjectName})` : `제2전공 (이수 자격: ${certificate})`;
}

// 모든 졸업 요건을 판정한다.
// - state: studentState.js 의 createInitialState 로 만든 학생 입력 상태
// - 반환: {
//     requirements: [{ id, title, completed, detail }, ...]  기본 요건 8개
//                   (직업교육 + 복수전공은 제2전공 +1, 2024학번 이후는 외국어 강의 이수 +1)
//     completedCount, allCompleted,
//     duplication  중복 인정 결과 (화면에서 한도 초과 경고에 사용)
//     sides        특수교육 / 직업교육 쪽에서 인정된 과목 목록 (체크 내역 보기에 사용)
//   }
export function evaluateGraduation(state) {
  const track = getTrack(state.trackId);
  const sides = sortIntoSides(state);
  const grades = evaluateGradeAverages(state);

  // 요건 5 "표시과목(제2전공)": 직업교육 유형은 과목 체크로, 그 외 유형은 제2전공 입력으로 판정한다.
  const jobEducation = evaluateJobEducation(state, sides);
  const secondMajor = evaluateSecondMajor(state);
  const subjectArea = jobEducation ?? secondMajor;

  // 외국어 강의 이수 의무는 2024학번부터 있어서, 그 이전 학번에는 이 요건이 없다.
  const foreignLanguage = evaluateForeignLanguage(state);
  const foreignLanguageRequirements =
    foreignLanguage !== null ? [{ id: "foreignLanguage", title: "외국어 강의 이수", ...wrap(foreignLanguage) }] : [];

  // 직업교육 + 제2전공(복수전공)이면 표시과목과 별개로 제2전공 요건이 하나 더 필요하다.
  const extraSecondMajorRequirements =
    jobEducation !== null && secondMajor !== null
      ? [{ id: "secondMajor", title: secondMajorTitle(secondMajor), ...wrap(secondMajor) }]
      : [];

  const specialEducationRequirement = { id: "specialEducation", title: "특수교육", ...wrap(evaluateSpecialEducation(state, sides)) };
  const subjectAreaRequirement = { id: "subjectArea", title: track.usesJobEducation ? "직업교육" : subjectAreaTitle(secondMajor), ...wrap(subjectArea) };

  // 전공 요건의 표시 순서
  //  - 직업교육 유형: 직업교육 → 특수교육 → (복수전공이면) 제2전공
  //  - 그 외 유형: 특수교육 → 표시과목
  // "특수교육 + 직업교육 학점(성적표 66학점)"은 따로 두지 않는다.
  // 두 요건을 모두 채우면 중복 인정(최대 15학점)을 빼도 42 + 39 - 15 = 66학점 이상이 되기 때문이다.
  const majorRequirements = track.usesJobEducation
    ? [subjectAreaRequirement, specialEducationRequirement, ...extraSecondMajorRequirements]
    : [specialEducationRequirement, subjectAreaRequirement];

  const requirements = [
    {
      id: "totalCredits",
      title: "총 이수학점 및 학점평균",
      // 총 학점 130학점 이상 + 전공 평균·교직 평균이 기준을 만족한다고 체크해야 이수
      completed: state.totalCredits >= TOTAL_REQUIRED_CREDITS && grades.every((grade) => grade.completed),
      detail: {
        earned: state.totalCredits,
        required: TOTAL_REQUIRED_CREDITS,
        creditsCompleted: state.totalCredits >= TOTAL_REQUIRED_CREDITS,
        grades,
      },
    },
    { id: "basicLiberal", title: "기초교양", ...wrap(evaluateBasicLiberal(state)) },
    { id: "coreLiberal", title: "중핵교양", ...wrap(evaluateCoreLiberal(state)) },
    ...foreignLanguageRequirements,
    { id: "majorBasic", title: "전공기초", ...wrap(evaluateMajorBasic(state)) },
    ...majorRequirements,
    { id: "teaching", title: "교직과정", ...wrap(evaluateTeaching(state)) },
    {
      id: "certification",
      title: "졸업 인증",
      completed: state.certificationPassed === true,
      detail: {},
    },
  ];

  const completedCount = requirements.filter((requirement) => requirement.completed).length;

  return {
    requirements,
    completedCount,
    allCompleted: completedCount === requirements.length,
    duplication: sides.duplication,
    sides: { specialSide: sides.specialSide, jobSide: sides.jobSide },
  };
}

// 각 판정 함수의 결과(completed 포함)를 { completed, detail } 모양으로 맞춘다.
function wrap(result) {
  return { completed: result.completed, detail: result };
}
