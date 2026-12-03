// ============================================================
// 체크한 과목 내역 (영역별로 정리해서 한눈에 보기 위한 데이터)
// 판정은 하지 않고, 학생이 입력한 것을 영역별 목록으로 모으기만 한다.
// ============================================================

import { majorBasicRequiredCourse, teachingCourses } from "../rules/courses.js";
import { countRequirements, majorBasic } from "../rules/requirements.js";
import { getBasicLiberalCourses } from "./liberalArts.js";
import { isBasicCourse } from "./major.js";
import { getTrack, isCourseAvailableForTrack, sumCredits } from "./utils.js";
import { evaluateGradeAverages } from "./grades.js";
import { evaluateSubjectEducation, evaluateSpecialCurriculum } from "./subjectEducation.js";
import { evaluateSecondMajorBasic, evaluateSecondMajorTotal, findSecondMajorDepartment, hasDepartmentChecklist, listCheckedCourseNames } from "./secondMajorCourses.js";

// 영역 안에서의 분류 이름
const MAJOR_GROUP_LABELS = {
  basic: "기본이수",
  subjectEducation: "교과교육",
  curriculum: "교육과정",
  general: "기타",
};
const TEACHING_GROUP_LABELS = { literacy: "교직소양", theory: "교직이론", practice: "교육실습" };

// 항목의 group(영역 제목). 화면에서는 group이 바뀌는 곳에 구분선과 제목을 넣는다.
const MAJOR_AREA_TITLES = { basic: "기본이수영역", subjectEducation: "교과교육영역", curriculum: "교육과정영역", general: "그 외 과목" };
const TEACHING_AREA_TITLES = { literacy: "교직소양영역", theory: "교직이론영역", practice: "교육실습영역" };
const SECOND_MAJOR_AREA_TITLES = {
  check: "확인 사항",
  basic: "기본이수영역",
  subjectEducation: "교과교육영역",
  curriculum: "특수교육 교육과정영역",
  total: "총 이수학점",
};

// 같은 영역의 항목이 이어지도록 titles에 적힌 영역 순서대로 정렬한다. (영역 안의 순서는 그대로)
function sortByArea(items, titles) {
  const order = Object.values(titles);
  return [...items].sort((a, b) => order.indexOf(a.group) - order.indexOf(b.group));
}

// 과목 목록에서 "N과목 M학점" 요약 문구를 만든다.
function summarizeCourses(items) {
  const credits = items.reduce((sum, item) => sum + (item.credits ?? 0), 0);
  return `${items.length}과목 ${credits}학점`;
}

// 학생이 체크·입력한 내용을 영역별 목록으로 정리한다.
// - state: 학생 입력 상태, result: evaluateGraduation 결과
// - 반환: [{ id, title, summary, items: [{ name, detail, credits, group? }] }, ...]  (group: 영역이 나뉘는 곳만)
export function buildCourseOverview(state, result) {
  const track = getTrack(state.trackId);
  const sections = [];

  // 중복과목으로 특수교육에도 인정된 과목 코드 모음
  const alsoInSpecial = new Set(result.duplication.accepted.map((course) => course.code));

  // ----- 기초교양 -----
  const basicItems = getBasicLiberalCourses(state)
    .filter((course) => state.basicLiberal.checked[course.name])
    .map((course) => ({ name: course.name, detail: `${course.credits}학점`, credits: course.credits }));
  const basicSummary = summarizeCourses(basicItems); // "요건 모두 만족" 항목을 넣기 전에 과목 수를 센다
  if (state.basicLiberalAllConfirmed) {
    basicItems.unshift({ name: "기초교양 요건을 모두 만족하였습니다", detail: "직접 체크", credits: 0 });
  }
  sections.push({ id: "basicLiberal", title: "기초교양", summary: basicSummary, items: basicItems });

  // ----- 중핵교양 -----
  const coreItems = state.coreLiberalCourses.map((course) => ({
    name: course.name || "(과목명 없음)",
    detail: `${course.area} · ${course.credits}학점`,
    credits: course.credits,
  }));
  const coreSummary = summarizeCourses(coreItems);
  if (state.coreLiberalAllConfirmed) {
    coreItems.unshift({ name: "중핵교양 요건을 모두 만족하였습니다", detail: "직접 체크", credits: 0 });
  }
  sections.push({ id: "coreLiberal", title: "중핵교양", summary: coreSummary, items: coreItems });

  // ----- 외국어 강의 이수 (2024학번부터) -----
  const foreign = result.requirements.find((requirement) => requirement.id === "foreignLanguage")?.detail;
  if (foreign) {
    const foreignItems = [];
    if (foreign.allConfirmed) foreignItems.push({ name: "외국어 강의 이수 요건을 모두 만족하였습니다", detail: "직접 체크", credits: 0 });
    if (foreign.exempt) foreignItems.push({ name: "교양 면제 또는 해외 이수로 충족", detail: "직접 체크", credits: 0 });
    if (foreign.coreGlobalCredits > 0) foreignItems.push({ name: "중핵교양 글로벌·외국어", detail: `${foreign.coreGlobalCredits}학점`, credits: 0 });
    if (foreign.englishCourseCredits > 0) foreignItems.push({ name: "중핵교양 영어 강의", detail: `${foreign.englishCourseCredits}학점`, credits: 0 });
    if (foreign.extraCredits > 0) foreignItems.push({ name: "그 외 교양·전공기초(A·B형)", detail: `${foreign.extraCredits}학점`, credits: 0 });
    if (foreign.majorCredits > 0) foreignItems.push({ name: "전공 외국어 강의", detail: `${foreign.majorCredits}학점`, credits: 0 });
    const summary = `학과 ${foreign.earnedCredits}/${foreign.requiredCredits} · 교양 ${foreign.liberalCredits}/${foreign.liberalRequired}학점`;
    sections.push({ id: "foreignLanguage", title: "외국어 강의 이수", summary, items: foreignItems });
  }

  // ----- 전공기초 -----
  const majorBasicItems = [];
  if (state.checkedCourses[majorBasicRequiredCourse.code]) {
    majorBasicItems.push({ name: majorBasicRequiredCourse.name, detail: `${majorBasicRequiredCourse.credits}학점 · 필수`, credits: majorBasicRequiredCourse.credits });
  }
  for (const slot of majorBasic.freeSlots) {
    if ((state.majorBasicFreeCredits[slot.id] ?? 0) >= slot.credits) {
      majorBasicItems.push({ name: `${slot.label} 과목 이수완료`, detail: `${slot.credits}학점`, credits: slot.credits });
    }
  }
  const majorBasicSummary = summarizeCourses(majorBasicItems);
  if (state.secondMajorBasicDone && track.secondMajor?.requiresBasicCourses) {
    majorBasicItems.push({ name: "복수전공 전공기초 과목 이수완료", detail: "직접 체크", credits: 0 });
  }
  sections.push({ id: "majorBasic", title: "전공기초", summary: majorBasicSummary, items: majorBasicItems });

  // ----- 특수교육 -----
  const specialItems = result.sides.specialSide.map((course) => {
    const tags = [];
    if (isBasicCourse(course, "special", state)) tags.push("기본이수");
    if (alsoInSpecial.has(course.code)) tags.push("중복과목(직업교육에서 인정)");
    const group = MAJOR_AREA_TITLES[isBasicCourse(course, "special", state) ? "basic" : "general"];
    return { name: course.name, detail: [`${course.credits}학점`, ...tags].join(" · "), credits: course.credits, group };
  });
  const specialSection = { id: "specialEducation", title: "특수교육", summary: summarizeCourses(specialItems), items: sortByArea(specialItems, MAJOR_AREA_TITLES) };

  // ----- 직업교육 -----
  // 직업교육 유형은 요건 현황과 같이 직업교육 → 특수교육 순서로 보여준다.
  if (track.usesJobEducation) {
    const jobItems = result.sides.jobSide.map((course) => {
      const tags = [MAJOR_GROUP_LABELS[course.group]];
      if (alsoInSpecial.has(course.code)) tags.push("중복과목");
      return { name: course.name, detail: [`${course.credits}학점`, ...tags].join(" · "), credits: course.credits, group: MAJOR_AREA_TITLES[course.group] };
    });
    sections.push({ id: "subjectArea", title: "직업교육", summary: summarizeCourses(jobItems), items: sortByArea(jobItems, MAJOR_AREA_TITLES) });
  }
  sections.push(specialSection);

  // ----- 제2전공 -----
  // 체크한 교과교육영역·특수교육 교육과정영역 과목 (제2전공이 있는 모든 방식에서 함께 보여준다)
  const curriculum = evaluateSpecialCurriculum(state);
  const areaItems = [
    ...evaluateSubjectEducation(state)
      .items.filter((item) => item.checked)
      .map((item) => ({ name: item.name, detail: `교과교육 · ${item.credits}학점`, credits: item.credits, group: SECOND_MAJOR_AREA_TITLES.subjectEducation })),
    ...curriculum.items
      .filter((item) => item.checked)
      .map((item) => ({ name: item.name, detail: `특수교육 교육과정 · ${item.credits}학점`, credits: item.credits, group: SECOND_MAJOR_AREA_TITLES.curriculum })),
  ];
  const secondMajorTotal = evaluateSecondMajorTotal(state).total;

  if (track.secondMajor && hasDepartmentChecklist(state)) {
    // 제2전공 학과를 고른 경우: 체크한 기본이수과목과 총 이수학점을 보여준다.
    const department = findSecondMajorDepartment(state.secondMajorDepartment);
    const checkedNames = listCheckedCourseNames(state);
    sections.push({
      id: "secondMajor",
      title: `제2전공(${department.department})`,
      summary: `기본이수 ${evaluateSecondMajorBasic(state).earnedCredits}학점 · 총 ${secondMajorTotal}학점`,
      items: [
        ...(state.secondMajorRequirementsMet ? [{ name: "제2전공 졸업요건(졸업시험 등) 충족", detail: "확인 완료", credits: 0, group: SECOND_MAJOR_AREA_TITLES.check }] : []),
        ...(state.secondMajorConfirmed ? [{ name: "제2전공 졸업 가능 여부를 학과 사무실에서 확인받음", detail: "확인 완료", credits: 0, group: SECOND_MAJOR_AREA_TITLES.check }] : []),
        ...checkedNames.map((name) => ({ name, detail: "기본이수", credits: 0, group: SECOND_MAJOR_AREA_TITLES.basic })),
        ...areaItems,
        { name: "제2전공 총 이수학점", detail: `${secondMajorTotal} / ${state.secondMajorRequiredTotal || "기준 미입력"}학점`, credits: 0, group: SECOND_MAJOR_AREA_TITLES.total },
      ],
    });
  } else if (track.secondMajor?.selfCheck) {
    sections.push({
      id: "secondMajor",
      title: "제2전공",
      summary: state.secondMajorConfirmed ? "학과 확인 완료" : "학과 확인 전",
      items: [...(state.secondMajorConfirmed ? [{ name: "제2전공 학과에서 이수 기준 확인", detail: "충족", credits: 0, group: SECOND_MAJOR_AREA_TITLES.check }] : []), ...areaItems],
    });
  } else if (track.secondMajor) {
    const entered = state.secondMajorCredits;
    sections.push({
      id: "secondMajor",
      title: "제2전공(부전공)",
      summary: `전체 ${secondMajorTotal}학점`,
      items: [
        { name: "기본이수과목", detail: `${entered.basic}학점`, credits: 0, group: SECOND_MAJOR_AREA_TITLES.basic },
        ...areaItems,
        { name: "제2전공 전체", detail: `${secondMajorTotal}학점`, credits: 0, group: SECOND_MAJOR_AREA_TITLES.total },
      ],
    });
  }

  // ----- 교직 -----
  const teachingItems = teachingCourses
    .filter((course) => state.checkedCourses[course.code] && isCourseAvailableForTrack(course, state.trackId))
    .map((course) => ({
      name: course.name,
      detail: `${course.credits}학점 · ${TEACHING_GROUP_LABELS[course.group]}`,
      credits: course.credits,
      group: TEACHING_AREA_TITLES[course.group],
    }));
  const countItems = countRequirements.map((rule) => ({
    name: rule.label,
    detail: `${state.counts[rule.id] ?? 0} / ${rule.requiredCount}회`,
    credits: 0,
    group: "횟수 확인",
  }));
  sections.push({
    id: "teaching",
    title: "교직과정",
    summary: `${teachingItems.length}과목 ${sumCredits(teachingItems)}학점`,
    items: [...sortByArea(teachingItems, TEACHING_AREA_TITLES), ...countItems],
  });

  // ----- 기타 -----
  sections.push({
    id: "etc",
    title: "기타",
    summary: "",
    items: [
      { name: "총 이수 학점", detail: `${state.totalCredits}학점`, credits: 0 },
      ...evaluateGradeAverages(state).map((grade) => ({ name: grade.label, detail: grade.completed ? `${grade.standard} 충족` : "미확인", credits: 0 })),
      { name: "졸업 인증", detail: state.certificationPassed ? "통과" : "아직 통과하지 않음", credits: 0 },
    ],
  });

  return sections;
}
