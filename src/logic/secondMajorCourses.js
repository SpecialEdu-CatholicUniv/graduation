// ============================================================
// 제2전공(부전공·복수전공) 기본이수과목 도우미
// ------------------------------------------------------------
// 엑셀(제2전공_기본이수과목_2026.xlsx)을 변환한 데이터(rules/secondMajorCourses.js)를 읽어서
//   1) 학번에 맞는 학과 목록을 만들고,
//   2) 학과의 기본이수 항목(체크리스트)을 돌려주고,
//   3) 학생이 체크한 과목으로 기본이수를 다 채웠는지 판정한다.
//
// [엑셀의 한 "항목"이란?]
//   엑셀의 한 줄(연번)이 항목 하나이다. 항목마다 과목이 1개 이상 있고, "중 택N"이면 N개를 골라 이수한다.
//     예) "정치학개론 / 정치사회학 중 택1"  → 항목 1개, 과목 2개, 1개만 이수하면 충족
//   폐지된 과목은 체크할 수 없고, 과목이 모두 폐지된 항목은 이수 요건에서 빠진다.
//
// [학번과 기준 연도]
//   특수교육과는 입학연도 = 교직이수 선발연도이다. 엑셀에 없는 최신 학번(예: 2027)은 가장 최근 연도 기준을 쓰고,
//   엑셀의 가장 오래된 연도보다 이전 학번은 기준이 없으므로 학과 선택을 지원하지 않는다.
// ============================================================

import { secondMajorCourseData } from "../rules/secondMajorCourses.js";
import { evaluateSubjectEducation, evaluateSpecialCurriculum } from "./subjectEducation.js";

// 엑셀에 들어 있는 가장 오래된 / 가장 최근 연도
const oldestYear = Math.min(...secondMajorCourseData.years);
const latestYear = Math.max(...secondMajorCourseData.years);

// 제2전공으로 고를 수 없는 학과(표시과목 id). 영양교사·유치원 정교사는 특수교육과 학생이 제2전공으로 이수하지 않는다.
const NOT_SELECTABLE_SUBJECT_IDS = ["영양교사", "유치원 정교사(2급)"];

// 기본이수과목은 모두 3학점이다. 기본이수 학점은 이 값 × 인정되는 과목 수로 계산한다.
export const BASIC_COURSE_CREDITS = 3;

// 엑셀에 기준 학점이 비어 있을 때 쓰는 기본이수 학점 (엑셀의 모든 학과가 21학점)
const DEFAULT_BASIC_CREDITS = 21;

// 입학연도에 쓸 기준 연도를 정한다. 기준이 없는 오래된 학번이면 null.
// - 예: 2027학번 → 2026(가장 최근 기준), 2020학번 → null
export function resolveDataYear(admissionYear) {
  if (!Number.isInteger(admissionYear) || admissionYear < oldestYear) return null;
  return Math.min(admissionYear, latestYear);
}

// 이 학번 학생이 제2전공으로 고를 수 있는 학과(표시과목) 목록.
// 아래 학과는 뺀다.
//  - 그 학번에 교직과정이 폐지된 학과 (예: 일본어는 2021·2022학번만 가능, 2023학번부터 불가)
//  - 영양교사·유치원 정교사 학과
// - 반환: [{ id, department, subjectName, certificate, isSecondarySubject, requiredCredits }]
export function listSecondMajorDepartments(admissionYear) {
  const dataYear = resolveDataYear(admissionYear);
  if (dataYear === null) return [];

  return Object.values(secondMajorCourseData.subjects)
    .filter((subject) => !NOT_SELECTABLE_SUBJECT_IDS.includes(subject.id))
    .filter((subject) => subject.byYear[dataYear]?.status === "active")
    .map(({ id, department, subjectName, certificate, isSecondarySubject, requiredCredits }) => ({
      id,
      department,
      subjectName,
      certificate,
      isSecondarySubject,
      requiredCredits,
    }));
}

// 학과(표시과목) id로 학과 정보를 찾는다. 없으면 null.
export function findSecondMajorDepartment(departmentId) {
  const subject = secondMajorCourseData.subjects[departmentId];
  if (!subject) return null;

  const { id, department, subjectName, certificate, isSecondarySubject, requiredCredits } = subject;
  return { id, department, subjectName, certificate, isSecondarySubject, requiredCredits };
}

// 학과 선택 후 화면에 띄울 안내 문구를 만든다.
// - 일반 중등 표시과목:  표시과목을 "일반사회"로 설정합니다.
// - 표시과목이 없는 자격(전문상담교사 등): 이수 자격을 "전문상담교사(2급)"로 설정합니다.
export function describeDepartmentSetting(department) {
  if (department.isSecondarySubject) return `표시과목을 "${department.subjectName}"로 설정합니다.`;
  return `이수 자격을 "${department.certificate}"로 설정합니다.`;
}

// 제2전공 체크리스트로 판정·표시할 수 있는 상태인가. (학과를 골랐고, 그 학번 기준의 기본이수 항목이 있을 때만 true)
// 판정(major.js)·화면(SecondMajorPanel)·현황(overview.js)이 모두 이 함수로 같은 기준을 쓴다.
// 옛 백업 파일 등으로 없는 학과 id나 그 학번에 폐지된 학과가 들어와도 옛 방식으로 안전하게 돌아간다.
export function hasDepartmentChecklist(state) {
  return Boolean(state.secondMajorDepartment) && getBasicItems(state.secondMajorDepartment, state.admissionYear).length > 0;
}

// 학과의 기본이수 항목 목록(체크리스트). 이 학번 기준이 없으면 빈 배열.
// - 반환: [{ serialNumber, options: [{ name, code, abolished, replacement }], pickCount, abolished, changed, notes }]
export function getBasicItems(departmentId, admissionYear) {
  const dataYear = resolveDataYear(admissionYear);
  const yearData = secondMajorCourseData.subjects[departmentId]?.byYear[dataYear];
  return yearData?.status === "active" ? yearData.items : [];
}

// 체크한 과목을 저장할 때 쓰는 키. (연번 + 과목명이면 한 학과 안에서 겹치지 않는다)
export function makeCourseKey(item, option) {
  return `${item.serialNumber}|${option.name}`;
}

// 항목에서 실제로 체크할 수 있는 과목들 (폐지된 과목 제외)
export function getSelectableOptions(item) {
  return item.options.filter((option) => !option.abolished);
}

// 항목 하나의 이수 상황을 계산한다.
// - required: 이수 요건에 포함되는 항목인가 (전체가 폐지된 항목은 false)
// - mustTake: 엑셀에 "필수"라고 적힌 항목인가 (학점이 충분해도 반드시 이수해야 한다)
// - need: 채워야 하는 과목 수. "중 택N"의 N이지만, 폐지 때문에 고를 수 있는 과목이 N보다 적으면 그 수까지만 요구한다.
// - picked: 체크한 과목 수, satisfied: 충족했는가
// - creditedCourses: 기본이수로 인정되는 과목 수. "2과목 중 1과목 선택"에서 2과목을 모두 체크해도 need(1)까지만 인정한다.
export function evaluateBasicItem(item, checked) {
  const selectable = getSelectableOptions(item);
  const required = !item.abolished && selectable.length > 0;
  const need = required ? Math.min(item.pickCount, selectable.length) : 0;
  const picked = selectable.filter((option) => checked[makeCourseKey(item, option)] === true).length;
  const mustTake = required && item.notes.some((note) => note.includes("필수"));

  return {
    serialNumber: item.serialNumber,
    required,
    mustTake,
    need,
    picked,
    creditedCourses: Math.min(picked, need),
    satisfied: required && picked >= need,
  };
}

// 학생이 체크한 과목으로 기본이수를 채웠는지 판정한다.
// 기본이수는 "기준 학점(21학점 = 7과목) 이상" + "필수 표시가 있는 항목은 반드시 이수"일 때 충족이다.
//   - 학점 = 인정되는 과목 수 × 3학점 (택N 항목은 N과목까지만 인정)
//   - 항목이 7개를 넘는 학과(예: 심리학과 11개)는 그중 7과목 이상을 이수하면 된다.
// - state: 학생 입력 상태 (secondMajorDepartment, secondMajorChecked, admissionYear를 읽는다)
// - 반환: { items, requiredCount, satisfiedCount, earnedCredits, requiredCredits, earnedCourses, requiredCourses,
//           missingRequired, completed }
//         학과를 아직 고르지 않았거나 항목이 없으면 completed는 false이다.
export function evaluateSecondMajorBasic(state) {
  const items = getBasicItems(state.secondMajorDepartment, state.admissionYear);
  const checked = state.secondMajorChecked ?? {};
  const results = items.map((item) => evaluateBasicItem(item, checked));

  const requiredCount = results.filter((result) => result.required).length;
  const satisfiedCount = results.filter((result) => result.satisfied).length;

  const earnedCourses = results.reduce((sum, result) => sum + result.creditedCourses, 0);
  const earnedCredits = earnedCourses * BASIC_COURSE_CREDITS;
  const requiredCredits = secondMajorCourseData.subjects[state.secondMajorDepartment]?.requiredCredits ?? DEFAULT_BASIC_CREDITS;

  // 필수 표시가 있는데 아직 채우지 못한 항목의 과목 이름
  const missingRequired = items
    .filter((item, index) => results[index].mustTake && !results[index].satisfied)
    .map((item) => item.options.find((option) => !option.abolished)?.name ?? item.options[0].name);

  return {
    items: results,
    requiredCount,
    satisfiedCount,
    earnedCourses,
    requiredCourses: requiredCredits / BASIC_COURSE_CREDITS,
    earnedCredits,
    requiredCredits,
    missingRequired,
    completed: requiredCount > 0 && earnedCredits >= requiredCredits && missingRequired.length === 0,
  };
}

// 제2전공 총 이수학점. 학생이 입력한 학점은 체크한 과목의 학점보다 작을 수 없다.
// - minimum: 체크한 기본이수과목 + 교과교육영역 + 특수교육 교육과정영역 학점
//            기본이수과목은 체크한 과목을 모두 센다. ("4과목 중 1과목 선택"에서 2과목을 체크하면 6학점.
//            "기본이수 학점"에는 1과목만 인정되는 것과 다르다)
//            교과교육론처럼 기본이수과목과 이름이 같은 과목은 한 번만 센다.
// - total: 입력한 학점과 minimum 중 큰 값. 판정·화면에는 이 값을 쓴다.
export function evaluateSecondMajorTotal(state) {
  const basicCourseNames = listCheckedCourseNames(state);
  const subjectEducation = evaluateSubjectEducation(state);
  const curriculum = evaluateSpecialCurriculum(state);

  const basicCredits = basicCourseNames.length * BASIC_COURSE_CREDITS;
  const basicNames = new Set(basicCourseNames.map(withoutSpaces));
  const countedTwice = subjectEducation.items.filter((item) => item.checked && basicNames.has(withoutSpaces(item.name)));

  const minimum =
    basicCredits + subjectEducation.credits + curriculum.credits - countedTwice.reduce((sum, item) => sum + item.credits, 0);

  return { minimum, total: Math.max(state.secondMajorCredits.total, minimum) };
}

// ----- 기본이수과목과 교과교육영역에 같이 있는 과목 (예: 역사교과교육론) -----
// 같은 과목이므로 어느 쪽에서 체크하거나 풀어도 양쪽이 함께 바뀐다.

// 양쪽에 있는 과목의 저장 키 짝. basicKey는 secondMajorChecked, subjectKey는 secondMajorSubjectEducation의 키이다.
function findSharedCourses(state) {
  const subjectItems = evaluateSubjectEducation(state).items;

  return getBasicItems(state.secondMajorDepartment, state.admissionYear).flatMap((item) =>
    getSelectableOptions(item).flatMap((option) => {
      const subject = subjectItems.find((candidate) => withoutSpaces(candidate.name) === withoutSpaces(option.name));
      return subject ? [{ basicKey: makeCourseKey(item, option), subjectKey: subject.key }] : [];
    }),
  );
}

// 제2전공 과목 하나의 체크를 바꾼 결과. 양쪽에 있는 과목이면 함께 바꾼다.
// - target: 기본이수과목은 { basicKey }, 교과교육영역은 { subjectKey }
// - 반환: 학생 입력 상태에서 바뀌는 부분 { secondMajorChecked, secondMajorSubjectEducation }
export function setSecondMajorCourseChecked(state, target, isChecked) {
  const shared = findSharedCourses(state).find(
    (pair) => pair.basicKey === target.basicKey || pair.subjectKey === target.subjectKey,
  );
  const { basicKey, subjectKey } = shared ?? target;

  const secondMajorChecked = { ...state.secondMajorChecked };
  const secondMajorSubjectEducation = { ...state.secondMajorSubjectEducation };
  if (basicKey) secondMajorChecked[basicKey] = isChecked;
  if (subjectKey) secondMajorSubjectEducation[subjectKey] = isChecked;

  return { secondMajorChecked, secondMajorSubjectEducation };
}

// 저장해 둔 입력을 불러올 때: 양쪽에 있는 과목이 한쪽만 체크돼 있으면 양쪽 모두 체크한다.
export function syncSharedCourses(state) {
  return findSharedCourses(state).reduce((synced, { basicKey, subjectKey }) => {
    const isChecked = synced.secondMajorChecked?.[basicKey] === true || synced.secondMajorSubjectEducation?.[subjectKey] === true;
    return isChecked ? { ...synced, ...setSecondMajorCourseChecked(synced, { basicKey }, true) } : synced;
  }, state);
}

// 과목명 비교용: 띄어쓰기를 없앤다.
function withoutSpaces(name) {
  return name.replace(/\s/g, "");
}

// 체크한 과목 이름 목록 (현황 화면·요약에 보여줄 때 사용)
export function listCheckedCourseNames(state) {
  const items = getBasicItems(state.secondMajorDepartment, state.admissionYear);
  const checked = state.secondMajorChecked ?? {};

  return items.flatMap((item) =>
    getSelectableOptions(item)
      .filter((option) => checked[makeCourseKey(item, option)] === true)
      .map((option) => option.name),
  );
}
