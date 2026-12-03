// ============================================================
// 요건별 진행 상황 (현황 화면의 목록에서 보여주는 값)
// 판정은 하지 않고, 판정 결과(detail)를 "숫자 항목"과 "체크 항목"으로 정리한다.
//   숫자 항목: { label, value, target, unit }   예) 소양 2 / 6학점
//   체크 항목: { label, done }                  예) 전공 평균 (확인했는지)
// ============================================================

import { jobEducation, specialEducation, teaching } from "../rules/requirements.js";

// 아직 이수 전인 요건은 항목 값이 다 찼어도 진행 표시를 끝까지 채우지 않는다. (필수 과목 등이 남은 경우)
const MAX_UNFINISHED_RATIO = 0.9;

// 요건 하나의 진행 항목 목록을 구한다.
// 숫자나 체크로 나눌 수 없는 상태(직접 확인함, 학과 확인 등)는 빈 목록이며, 화면은 요약 문구를 대신 보여준다.
export function listProgressItems(requirement) {
  const { id, detail } = requirement;

  switch (id) {
    case "totalCredits":
      return [
        { label: "학점", value: detail.earned, target: detail.required, unit: "" },
        ...detail.grades.map((grade) => ({ label: grade.label.replace("과목 평균", " 평균"), done: grade.completed })),
      ];

    case "basicLiberal":
    case "coreLiberal":
      if (detail.allConfirmed || detail.exempt) return [];
      return [{ label: "이수", value: detail.earnedCredits, target: detail.requiredCredits, unit: "학점" }];

    case "foreignLanguage":
      if (detail.allConfirmed) return [];
      return [
        { label: "학과", value: detail.earnedCredits, target: detail.requiredCredits, unit: "학점" },
        detail.exempt
          ? { label: "교양 면제·해외 이수", done: true }
          : { label: "교양", value: detail.liberalCredits, target: detail.liberalRequired, unit: "학점" },
      ];

    case "majorBasic":
      return [
        { label: "필수 과목", done: detail.requiredCourseChecked },
        ...detail.slots.map((slot) => ({ label: slot.label, done: slot.completed })),
        ...(detail.needsSecondMajorBasic ? [{ label: "복수전공", done: detail.secondMajorBasicDone }] : []),
      ];

    case "subjectArea":
    case "secondMajor":
      return listSubjectAreaItems(detail);

    case "specialEducation":
      return [
        { label: "기본이수", value: detail.basicCourseCount, target: specialEducation.basicCourses, unit: "과목" },
        { label: "합계", value: detail.totalCredits, target: specialEducation.totalCredits, unit: "학점" },
      ];

    case "teaching":
      return [
        { label: "소양", value: detail.literacyCredits, target: teaching.literacyCredits, unit: "학점" },
        { label: "이론", value: detail.theoryCredits, target: teaching.theoryCredits, unit: "학점" },
        { label: "실습", value: detail.practiceCourseCount, target: detail.requiredPractice.courses, unit: "과목" },
      ];

    default:
      return [];
  }
}

// 표시과목·제2전공 요건은 이수 유형(직업교육 / 학과 선택 / 부전공 / 직접 확인)에 따라 항목이 다르다.
function listSubjectAreaItems(detail) {
  // 학과 사무실 확인은 다른 항목을 모두 대신한다.
  if (detail.byDepartment && detail.confirmed) return [];

  // 교과교육영역·특수교육 교육과정영역에 아직 체크하지 않은 과목이 있는지
  const areasPending = detail.subjectEducation?.completed === false || detail.specialCurriculum?.completed === false;
  const areaItems = areasPending ? [{ label: "영역 필수 과목", done: false }] : [];

  if (detail.byDepartment) {
    const totalItem =
      detail.requiredTotal > 0
        ? { label: "총 이수", value: detail.earnedTotal, target: detail.requiredTotal, unit: "학점" }
        : { label: "총 학점 기준 입력", done: false };
    return [
      { label: `${detail.department.department} 졸업요건`, done: detail.requirementsMet },
      { label: "기본이수", value: detail.basic.earnedCredits, target: detail.basic.requiredCredits, unit: "학점" },
      totalItem,
      ...areaItems,
    ];
  }

  if (detail.selfCheck) return [{ label: "학과 확인", done: detail.confirmed }, ...areaItems];

  if (detail.entered) {
    return [{ label: "제2전공", value: detail.entered.total, target: detail.required.credits, unit: "학점" }, ...areaItems];
  }

  // 직업교육 표시과목
  return [
    { label: "기본이수", value: detail.basicCourseCount, target: jobEducation.basicCourses, unit: "과목" },
    { label: "합계", value: detail.totalCredits, target: jobEducation.totalCredits, unit: "학점" },
  ];
}

// 요건의 진행 정도를 0~1로 구한다. (목록의 둥근 진행 표시에 쓴다)
// 항목마다 채운 비율(체크 항목은 0 또는 1)을 구해 평균을 낸다.
export function getProgressRatio(requirement) {
  if (requirement.completed) return 1;

  const items = listProgressItems(requirement);
  if (items.length === 0) return 0;

  const ratios = items.map((item) => {
    if ("done" in item) return item.done ? 1 : 0;
    return item.target > 0 ? Math.min(item.value / item.target, 1) : 0;
  });
  const average = ratios.reduce((sum, ratio) => sum + ratio, 0) / ratios.length;

  return Math.min(average, MAX_UNFINISHED_RATIO);
}
