// ============================================================
// 제2전공(학과 선택) 기본이수 체크리스트 테스트
// 실행: node --test "src/**/*.test.js"
// ============================================================

import { test } from "node:test";
import assert from "node:assert/strict";

import { createInitialState } from "./studentState.js";
import { evaluateGraduation } from "./evaluateGraduation.js";
import {
  resolveDataYear,
  listSecondMajorDepartments,
  findSecondMajorDepartment,
  describeDepartmentSetting,
  getBasicItems,
  makeCourseKey,
  getSelectableOptions,
  evaluateBasicItem,
  evaluateSecondMajorBasic,
  evaluateSecondMajorTotal,
  setSecondMajorCourseChecked,
  syncSharedCourses,
  listCheckedCourseNames,
} from "./secondMajorCourses.js";
import { parseStudentStateText, serializeStudentState } from "../storage/studentStorage.js";

// ----- 테스트용 도우미 -----

// 학과의 항목마다 과목을 pickCount(고를 수 있는 수까지)만큼 체크한다.
function checkAll(state) {
  for (const item of getBasicItems(state.secondMajorDepartment, state.admissionYear)) {
    for (const option of getSelectableOptions(item).slice(0, item.pickCount)) {
      state.secondMajorChecked[makeCourseKey(item, option)] = true;
    }
  }
  return state;
}

// 교과교육영역 3과목을 모두 체크한다.
function checkSubjectEducation(state) {
  state.secondMajorSubjectEducation = { theory: true, materials: true, essay: true };
  return state;
}

// 특수교육 교육과정영역 3과목(9학점)을 체크한다. (부전공·특수 2전공에서만 해당)
function checkSpecialCurriculum(state) {
  for (const code of ["07068", "07066", "07067"]) state.checkedCourses[code] = true;
  return state;
}

// 해당 이수 유형에 필요한 과목 영역을 모두 체크한다. (교육과정영역은 직업교육 복수전공에는 없다)
function checkAreas(state) {
  checkSubjectEducation(state);
  if (state.trackId !== "double-vocational") checkSpecialCurriculum(state);
  return state;
}

function findRequirement(result, id) {
  return result.requirements.find((requirement) => requirement.id === id);
}

// 항목 하나를 직접 만든다. (options: [이름, 폐지 여부] 목록)
function makeItem(serialNumber, options, pickCount = 1, abolished = false) {
  return {
    serialNumber,
    options: options.map(([name, abolishedOption = false]) => ({ name, code: "", abolished: abolishedOption, replacement: false })),
    pickCount,
    abolished,
    changed: false,
    notes: [],
  };
}

// ---------- 기준 연도 / 학과 목록 ----------

test("resolveDataYear: 엑셀 범위 안은 그대로, 최신 학번은 최근 기준, 오래된 학번·정수가 아닌 값은 null", () => {
  assert.equal(resolveDataYear(2021), 2021); // 경계: 가장 오래된 기준
  assert.equal(resolveDataYear(2026), 2026); // 경계: 가장 최근 기준
  assert.equal(resolveDataYear(2030), 2026);
  assert.equal(resolveDataYear(2020), null);
  assert.equal(resolveDataYear(2023.5), null);
  assert.equal(resolveDataYear("2023"), null);
  assert.equal(resolveDataYear(null), null);
  assert.equal(resolveDataYear(undefined), null);
  assert.equal(resolveDataYear(NaN), null);
});

test("listSecondMajorDepartments: 2026에는 교직과정이 폐지된 학과가 빠진다", () => {
  const ids = listSecondMajorDepartments(2026).map((department) => department.id);

  assert.ok(ids.includes("일반사회"));
  for (const removed of ["일본어", "중국어", "음악", "수학"]) assert.ok(!ids.includes(removed), `${removed} 제외`);
  assert.equal(listSecondMajorDepartments(2026).find((d) => d.id === "일반사회").department, "사회학과");
});

test("listSecondMajorDepartments: 2022에는 일본어·중국어·음악·수학이 있고, 2020은 빈 목록", () => {
  const ids = listSecondMajorDepartments(2022).map((department) => department.id);
  for (const id of ["일본어", "중국어", "음악", "수학"]) assert.ok(ids.includes(id), `${id} 포함`);

  assert.deepEqual(listSecondMajorDepartments(2020), []);
  assert.deepEqual(listSecondMajorDepartments("abc"), []);
});

test("listSecondMajorDepartments: 2030 학번은 2026 기준 목록과 같다", () => {
  assert.deepEqual(listSecondMajorDepartments(2030), listSecondMajorDepartments(2026));
});

test("findSecondMajorDepartment: id로 찾고, 없는 id는 null", () => {
  assert.equal(findSecondMajorDepartment("일반사회").subjectName, "일반사회");
  assert.equal(findSecondMajorDepartment("없는학과"), null);
});

test("describeDepartmentSetting: 표시과목이면 표시과목 문구, 아니면 이수 자격 문구", () => {
  const find = (id) => listSecondMajorDepartments(2026).find((department) => department.id === id);

  assert.equal(describeDepartmentSetting(find("일반사회")), '표시과목을 "일반사회"로 설정합니다.');
  assert.equal(describeDepartmentSetting(find("전문상담교사(2급)")), '이수 자격을 "전문상담교사(2급)"로 설정합니다.');
});

// ---------- 항목 판정 ----------

test("evaluateBasicItem: 단일 과목 항목은 체크해야 충족", () => {
  const item = makeItem(1, [["사회학개론"]]);

  assert.equal(evaluateBasicItem(item, {}).satisfied, false);
  const result = evaluateBasicItem(item, { [makeCourseKey(item, item.options[0])]: true });
  assert.deepEqual(result, { serialNumber: 1, required: true, mustTake: false, need: 1, picked: 1, creditedCourses: 1, satisfied: true });
});

test("evaluateBasicItem: 중 택1 항목은 하나만 체크해도 충족, 체크 false는 세지 않음", () => {
  const item = makeItem(3, [["정치학개론"], ["정치사회학"]]);

  assert.equal(evaluateBasicItem(item, { [makeCourseKey(item, item.options[1])]: true }).satisfied, true);
  assert.equal(evaluateBasicItem(item, { [makeCourseKey(item, item.options[0])]: false }).picked, 0);
});

test("evaluateBasicItem: 중 택2 항목(국어)은 1개면 미충족, 2개면 충족", () => {
  const items = getBasicItems("국어", 2026);
  const item = items.find((candidate) => candidate.pickCount === 2 && candidate.options[0].name === "한국어학개론");
  assert.ok(item, "국어 한국어학개론/한국어문법/한국어사 항목");
  const [a, b] = item.options;

  const one = evaluateBasicItem(item, { [makeCourseKey(item, a)]: true });
  assert.equal(one.need, 2);
  assert.equal(one.satisfied, false);

  const two = evaluateBasicItem(item, { [makeCourseKey(item, a)]: true, [makeCourseKey(item, b)]: true });
  assert.equal(two.satisfied, true);
});

test("evaluateBasicItem: 전부 폐지된 항목은 required=false (요건에서 빠짐)", () => {
  const byFlag = makeItem(5, [["동물생리학및실험", true], ["분자동물생리학", true]], 1, true);
  const byOptions = makeItem(6, [["폐지과목", true]]);

  for (const item of [byFlag, byOptions]) {
    const result = evaluateBasicItem(item, {});
    assert.equal(result.required, false);
    assert.equal(result.need, 0);
    assert.equal(result.satisfied, false);
  }
});

test("evaluateBasicItem: 폐지된 과목을 체크해도 센 수에 안 들어가고, 선택 가능 수가 적으면 그 수까지만 요구", () => {
  const item = makeItem(4, [["살아있는과목"], ["폐지과목", true]], 2);
  const result = evaluateBasicItem(item, {
    [makeCourseKey(item, item.options[1])]: true, // 폐지 과목만 체크
  });
  assert.equal(result.picked, 0);
  assert.equal(result.need, 1); // 택2지만 선택 가능한 과목이 1개
  assert.equal(result.satisfied, false);

  assert.equal(evaluateBasicItem(item, { [makeCourseKey(item, item.options[0])]: true }).satisfied, true);
});

test("실제 데이터: 생물 2021의 전부 폐지된 항목은 required=false이고, 폐지 과목 체크는 무시된다", () => {
  const state = createInitialState(2021, "minor", "생물");
  const items = getBasicItems("생물", 2021);
  const abolishedItem = items.find((item) => item.abolished);
  assert.ok(abolishedItem);

  // 폐지 항목의 과목을 체크해도 아무 영향이 없다.
  for (const option of abolishedItem.options) state.secondMajorChecked[makeCourseKey(abolishedItem, option)] = true;
  const basic = evaluateSecondMajorBasic(state);
  assert.equal(basic.items.find((r) => r.serialNumber === abolishedItem.serialNumber).required, false);
  assert.equal(basic.requiredCount, items.filter((item) => evaluateBasicItem(item, {}).required).length);
  assert.ok(basic.requiredCount < items.length);
  assert.deepEqual(listCheckedCourseNames(state), []);
});

// ---------- 학과 전체 판정 ----------

test("evaluateSecondMajorBasic: 학과를 안 골랐거나 기준 없는 학번이면 completed=false", () => {
  const none = evaluateSecondMajorBasic(createInitialState(2026, "minor"));
  assert.equal(none.completed, false);
  assert.equal(none.requiredCount, 0);
  assert.equal(none.earnedCredits, 0);

  const old = createInitialState(2020, "minor", "일반사회");
  assert.equal(evaluateSecondMajorBasic(old).completed, false);
  assert.equal(evaluateSecondMajorBasic(old).requiredCount, 0);

  // 그 연도에 폐지된 학과(2026 일본어)도 항목이 없어 미완료
  assert.equal(evaluateSecondMajorBasic(createInitialState(2026, "minor", "일본어")).completed, false);
});

test("일반사회 2026: 항목 7개, 하나라도 빠지면 미완료, 모두 체크하면 완료", () => {
  const state = createInitialState(2026, "minor", "일반사회");
  assert.equal(evaluateSecondMajorBasic(state).requiredCount, 7);
  assert.equal(evaluateSecondMajorBasic(state).completed, false);

  checkAll(state);
  const full = evaluateSecondMajorBasic(state);
  assert.equal(full.satisfiedCount, 7);
  assert.equal(full.completed, true);
  assert.equal(listCheckedCourseNames(state).length, 7);

  // 마지막 항목 하나를 해제하면 미완료
  const last = getBasicItems("일반사회", 2026)[6];
  state.secondMajorChecked[makeCourseKey(last, last.options[0])] = false;
  const partial = evaluateSecondMajorBasic(state);
  assert.equal(partial.satisfiedCount, 6);
  assert.equal(partial.completed, false);
});

test("getBasicItems: 학과·학번이 맞지 않으면 빈 배열", () => {
  assert.deepEqual(getBasicItems(null, 2026), []);
  assert.deepEqual(getBasicItems("없는학과", 2026), []);
  assert.deepEqual(getBasicItems("일본어", 2026), []);
  assert.ok(getBasicItems("일본어", 2022).length > 0);
});

// ---------- 졸업 판정 흐름 ----------

test("부전공(일반사회 2026): 아무것도 안 하면 제2전공 요건 미이수", () => {
  const state = createInitialState(2026, "minor", "일반사회");
  assert.equal(state.secondMajorRequiredTotal, 38); // 부전공 기준 학점의 기본값
  assert.equal(state.secondMajorCredits.total, 38); // 내가 이수한 제2전공 학점의 기본값도 같다
  assert.equal(createInitialState(2026, "double-special", "일반사회").secondMajorCredits.total, 50);
  assert.equal(createInitialState(2026, "minor").secondMajorCredits.total, 0); // 학과를 안 고르면 0
  assert.equal(findRequirement(evaluateGraduation(state), "subjectArea").completed, false); // 기본이수·필수 체크 전이라 미이수
});

test("부전공: 기본이수 완료 + 교과교육·교육과정 과목 + 총 38이면 이수, 경계값 아래는 미이수", () => {
  const subjectArea = (state) => findRequirement(evaluateGraduation(state), "subjectArea");
  const state = checkAreas(checkAll(createInitialState(2026, "minor", "일반사회")));
  state.secondMajorRequiredTotal = 38; // 학생이 학과 기준을 직접 입력한다
  state.secondMajorRequirementsMet = true; // 졸업요건(졸업시험 등) 충족은 필수 체크

  // 체크한 과목(기본이수 21 + 교과교육 9 + 교육과정 9 = 39)이 최소값이라, 입력이 0이어도 38은 넘는다.
  state.secondMajorCredits = { basic: 0, total: 0 };
  assert.equal(subjectArea(state).detail.earnedTotal, 39);
  assert.equal(subjectArea(state).completed, true);

  // 기준이 최소값보다 높으면 입력값으로 판정한다. (체크 학점을 더하지 않는다)
  state.secondMajorRequiredTotal = 45;
  state.secondMajorCredits = { basic: 0, total: 45 };
  assert.equal(subjectArea(state).completed, true);

  state.secondMajorCredits = { basic: 0, total: 44 };
  assert.equal(subjectArea(state).completed, false);
  state.secondMajorRequiredTotal = 38;

  state.secondMajorCredits = { basic: 0, total: 38 };
  state.secondMajorSubjectEducation.essay = false;
  assert.equal(subjectArea(state).completed, false);

  // 학점은 충족해도 기본이수를 안 채우면 미이수
  const noBasic = createInitialState(2026, "minor", "일반사회");
  noBasic.secondMajorRequiredTotal = 38;
  noBasic.secondMajorRequirementsMet = true;
  checkAreas(noBasic);
  assert.equal(subjectArea(noBasic).completed, false);
});

test("복수전공: 기준 학점이 비어 있으면 미이수, 입력 후 학점·기본이수를 채우면 이수", () => {
  const cases = [
    ["double-vocational", "secondMajor"],
    ["double-special", "subjectArea"],
  ];

  for (const [trackId, requirementId] of cases) {
    const state = checkAreas(checkAll(createInitialState(2026, trackId, "일반사회")));
    state.secondMajorRequirementsMet = true; // 졸업요건(졸업시험 등) 충족은 필수 체크
    const requirement = (s) => findRequirement(evaluateGraduation(s), requirementId);
    assert.equal(state.secondMajorRequiredTotal, 50, trackId); // 복수전공 기준 학점의 기본값

    // 기준을 지워서 비우면(0) 학점이 아무리 많아도 미이수
    state.secondMajorRequiredTotal = 0;
    state.secondMajorCredits = { basic: 0, total: 60 };
    assert.equal(requirement(state).completed, false, `${trackId} 기준 미입력`);

    state.secondMajorRequiredTotal = 45; // 체크한 과목 학점(최대 39)보다 높은 기준
    state.secondMajorCredits.total = 44;
    assert.equal(requirement(state).completed, false, `${trackId} 44학점`);

    state.secondMajorCredits.total = 45;
    assert.equal(requirement(state).completed, true, `${trackId} 45학점`);

    // 학점·과목 영역을 채워도 기본이수가 빠지면 미이수
    state.secondMajorChecked = {};
    assert.equal(requirement(state).completed, false, `${trackId} 기본이수 미완료`);
  }
});

test("학과를 고르지 않으면 기존 방식(학점 입력/직접 확인) 그대로 판정", () => {
  const minor = checkAreas(createInitialState(2026, "minor"));
  minor.secondMajorCredits = { basic: 21, total: 38 };
  assert.equal(findRequirement(evaluateGraduation(minor), "subjectArea").completed, true);
  minor.secondMajorCredits = { basic: 21, total: 37 };
  assert.equal(findRequirement(evaluateGraduation(minor), "subjectArea").completed, false);

  const double = checkAreas(createInitialState(2026, "double-special"));
  assert.equal(findRequirement(evaluateGraduation(double), "subjectArea").completed, false);
  double.secondMajorConfirmed = true;
  assert.equal(findRequirement(evaluateGraduation(double), "subjectArea").completed, true);
});

// ---------- 저장 복원 ----------

test("저장 복원: 학과 선택·체크·기준 학점이 백업 왕복 후에도 같다", () => {
  const state = checkAll(createInitialState(2026, "double-special", "일반사회"));
  state.secondMajorRequiredTotal = 36;
  state.secondMajorCredits.total = 36;

  const restored = parseStudentStateText(serializeStudentState(state));
  assert.deepEqual(restored, state);
  assert.equal(restored.secondMajorDepartment, "일반사회");
  assert.equal(evaluateSecondMajorBasic(restored).completed, true);
});

test("저장 복원: 옛 저장본(학과 필드 없음)은 null/{}/기본값으로 채워진다", () => {
  const minor = parseStudentStateText(JSON.stringify({ version: 1, state: { admissionYear: 2024, trackId: "minor" } }));
  assert.equal(minor.secondMajorDepartment, null);
  assert.deepEqual(minor.secondMajorChecked, {});
  assert.equal(minor.secondMajorRequiredTotal, 38);

  const double = parseStudentStateText(JSON.stringify({ version: 1, state: { admissionYear: 2024, trackId: "double-special" } }));
  assert.equal(double.secondMajorRequiredTotal, 50);
});

test("listSecondMajorDepartments: 일본어는 2021·2022학번만 선택할 수 있고 2023학번부터는 선택할 수 없다", () => {
  const has = (year) => listSecondMajorDepartments(year).some((department) => department.id === "일본어");

  assert.equal(has(2021), true);
  assert.equal(has(2022), true);
  for (const year of [2023, 2024, 2025, 2026, 2030]) assert.equal(has(year), false, `${year}학번`);
});

test("listSecondMajorDepartments: 영양교사·유치원 정교사는 어느 학번에서도 선택할 수 없다", () => {
  for (const year of [2021, 2022, 2023, 2024, 2025, 2026]) {
    const ids = listSecondMajorDepartments(year).map((department) => department.id);
    assert.ok(!ids.includes("영양교사"), `${year}학번 영양교사`);
    assert.ok(!ids.includes("유치원 정교사(2급)"), `${year}학번 유치원`);
    // 전문상담교사(심리학과)는 계속 선택할 수 있다
    assert.ok(ids.includes("전문상담교사(2급)"), `${year}학번 전문상담교사`);
  }
});

// ---------- 기본이수 학점 (과목당 3학점, 택N은 N과목까지만 인정) ----------

// 한 학과의 모든 항목에서 인정되는 최대 과목 수만큼, 선택 가능한 과목을 앞에서부터 체크한 상태를 만든다.
function checkAllNeeded(state) {
  const checked = {};
  for (const item of getBasicItems(state.secondMajorDepartment, state.admissionYear)) {
    const need = evaluateBasicItem(item, {}).need;
    getSelectableOptions(item)
      .slice(0, need)
      .forEach((option) => (checked[makeCourseKey(item, option)] = true));
  }
  return checked;
}

test("기본이수 학점: 과목당 3학점이고 일반사회는 7과목 21학점이 기준이다", () => {
  const state = createInitialState(2026, "minor", "일반사회");
  assert.equal(evaluateSecondMajorBasic(state).requiredCredits, 21);
  assert.equal(evaluateSecondMajorBasic(state).requiredCourses, 7);

  // 한 과목 체크 → 3학점
  const first = getBasicItems("일반사회", 2026)[0];
  state.secondMajorChecked = { [makeCourseKey(first, first.options[0])]: true };
  assert.equal(evaluateSecondMajorBasic(state).earnedCredits, 3);

  // 전부 체크 → 21학점, 완료
  state.secondMajorChecked = checkAllNeeded(state);
  assert.equal(evaluateSecondMajorBasic(state).earnedCredits, 21);
  assert.equal(evaluateSecondMajorBasic(state).completed, true);
});

test("기본이수 학점: '2과목 중 1과목 선택'에서 둘 다 체크해도 3학점만 인정한다", () => {
  const state = createInitialState(2026, "minor", "일반사회");
  const choice = getBasicItems("일반사회", 2026).find((item) => item.options.length === 2); // 정치학개론 / 정치사회학
  state.secondMajorChecked = {
    [makeCourseKey(choice, choice.options[0])]: true,
    [makeCourseKey(choice, choice.options[1])]: true,
  };
  assert.equal(evaluateSecondMajorBasic(state).earnedCredits, 3);
});

test("기본이수 학점: 국어 '중 택2'는 2과목 6학점까지 인정한다", () => {
  const state = createInitialState(2026, "minor", "국어");
  const pick2 = getBasicItems("국어", 2026).find((item) => item.pickCount === 2 && item.options.length === 3);
  state.secondMajorChecked = Object.fromEntries(pick2.options.map((option) => [makeCourseKey(pick2, option), true]));
  assert.equal(evaluateSecondMajorBasic(state).earnedCredits, 6); // 3과목을 체크해도 2과목만 인정
});

test("기본이수 판정: 항목이 7개를 넘는 학과(심리학과 11개)는 7과목 21학점 + 필수 과목이면 충족", () => {
  const state = createInitialState(2026, "minor", "전문상담교사(2급)");
  const items = getBasicItems("전문상담교사(2급)", 2026);
  const mustItem = items.find((item) => evaluateBasicItem(item, {}).mustTake); // 상담심리및실습(필수이수)
  const others = items.filter((item) => item !== mustItem).slice(0, 6);

  // 필수 없이 7과목 → 학점은 충족이지만 필수 과목 때문에 미완료
  state.secondMajorChecked = Object.fromEntries(others.concat(items.filter((i) => i !== mustItem)[6]).map((item) => [makeCourseKey(item, item.options[0]), true]));
  let basic = evaluateSecondMajorBasic(state);
  assert.equal(basic.earnedCredits, 21);
  assert.deepEqual(basic.missingRequired, ["상담심리및실습"]);
  assert.equal(basic.completed, false);

  // 필수 과목 포함 7과목 → 완료
  state.secondMajorChecked = Object.fromEntries(others.concat(mustItem).map((item) => [makeCourseKey(item, item.options[0]), true]));
  basic = evaluateSecondMajorBasic(state);
  assert.equal(basic.earnedCredits, 21);
  assert.equal(basic.completed, true);
});

test("기본이수 판정: 항목이 7개를 넘는 학과도 6과목(18학점)이면 미완료", () => {
  const state = createInitialState(2026, "minor", "화학");
  const items = getBasicItems("화학", 2026);
  state.secondMajorChecked = Object.fromEntries(items.slice(0, 6).map((item) => [makeCourseKey(item, item.options[0]), true]));
  assert.equal(evaluateSecondMajorBasic(state).earnedCredits, 18);
  assert.equal(evaluateSecondMajorBasic(state).completed, false);
});

// ---------- 요건 제목 ----------

test("복수전공(직업교육) 제2전공 요건의 제목에 학과 이름이 들어간다", () => {
  const withDepartment = evaluateGraduation(createInitialState(2026, "double-vocational", "역사"));
  const requirement = withDepartment.requirements.find((item) => item.id === "secondMajor");
  assert.equal(requirement.title, "제2전공 (국사학과 확인)");

  const withoutDepartment = evaluateGraduation(createInitialState(2026, "double-vocational"));
  assert.equal(withoutDepartment.requirements.find((item) => item.id === "secondMajor").title, "제2전공 이수 (학과 확인)");
});

test("부전공·특수 2전공의 제2전공 요건 제목에 표시과목(없으면 이수 자격)이 들어간다", () => {
  const title = (trackId, department) => findRequirement(evaluateGraduation(createInitialState(2026, trackId, department)), "subjectArea").title;

  assert.equal(title("minor", "역사"), "제2전공 (표시과목: 역사)");
  assert.equal(title("double-special", "일반사회"), "제2전공 (표시과목: 일반사회)");
  assert.equal(title("minor"), "제2전공");

  const other = listSecondMajorDepartments(2026).find((department) => !department.isSecondarySubject);
  assert.equal(title("minor", other.id), `제2전공 (이수 자격: ${other.certificate})`);
});

// ---------- 학과 확인 체크 ----------

test("학과에서 이수 여부를 확인했다고 체크하면 기본이수·학점과 상관없이 이수 처리된다", () => {
  for (const [trackId, requirementId] of [["minor", "subjectArea"], ["double-special", "subjectArea"], ["double-vocational", "secondMajor"]]) {
    const state = checkAreas(createInitialState(2026, trackId, "일반사회")); // 과목 영역은 학과 확인으로 대체되지 않는다
    state.secondMajorRequirementsMet = true; // 졸업요건(졸업시험 등) 충족은 필수 체크
    const requirement = (s) => findRequirement(evaluateGraduation(s), requirementId);

    assert.equal(requirement(state).completed, false, `${trackId} 체크 전`);

    state.secondMajorConfirmed = true;
    assert.equal(requirement(state).completed, true, `${trackId} 체크 후`);
    assert.equal(requirement(state).detail.confirmed, true);

    // 체크를 풀면 다시 미이수
    state.secondMajorConfirmed = false;
    assert.equal(requirement(state).completed, false, `${trackId} 체크 해제`);
  }
});

test("학과 확인이 없으면, 학점이 충분해도 졸업요건(졸업시험 등) 충족을 체크해야 이수 처리된다", () => {
  const state = checkAreas(checkAll(createInitialState(2026, "minor", "일반사회")));
  state.secondMajorCredits = { basic: 0, total: 38 };
  const subjectArea = (s) => findRequirement(evaluateGraduation(s), "subjectArea");

  assert.equal(subjectArea(state).completed, false);
  assert.ok(subjectArea(state).detail.requirementsMet === false);

  state.secondMajorRequirementsMet = true;
  assert.equal(subjectArea(state).completed, true);
});

// ---------- 제2전공 총 이수학점 (입력값과 체크한 과목 최소값 중 큰 값) ----------

test("총 이수학점: 체크한 과목이 없으면 최소값은 0이고 입력값을 그대로 쓴다", () => {
  const state = createInitialState(2026, "minor", "일반사회");
  assert.deepEqual(evaluateSecondMajorTotal(state), { minimum: 0, total: 38 });

  state.secondMajorCredits.total = 0;
  assert.deepEqual(evaluateSecondMajorTotal(state), { minimum: 0, total: 0 });
});

test("총 이수학점: 최소값은 기본이수 + 교과교육 + 교육과정이고, 입력값이 그보다 작을 때만 최소값을 쓴다", () => {
  const state = checkAreas(checkAll(createInitialState(2026, "minor", "일반사회"))); // 21 + 9 + 9 = 39

  for (const [input, total] of [[0, 39], [38, 39], [39, 39], [40, 40]]) {
    state.secondMajorCredits.total = input;
    assert.deepEqual(evaluateSecondMajorTotal(state), { minimum: 39, total }, `입력 ${input}`);
    assert.equal(state.secondMajorCredits.total, input, "입력값은 바꾸지 않는다");
  }
});

test("총 이수학점: 과목 체크를 풀면 최소값이 내려가고 저장해 둔 입력값으로 돌아온다", () => {
  const state = checkAreas(createInitialState(2026, "minor", "일반사회"));
  state.secondMajorCredits.total = 15;
  assert.deepEqual(evaluateSecondMajorTotal(state), { minimum: 18, total: 18 });

  state.secondMajorSubjectEducation.essay = false;
  assert.deepEqual(evaluateSecondMajorTotal(state), { minimum: 15, total: 15 });
  state.secondMajorSubjectEducation.materials = false;
  assert.deepEqual(evaluateSecondMajorTotal(state), { minimum: 12, total: 15 });
});

test("총 이수학점: 기본이수와 이름이 같은 교과교육론은 한 번만 세고, 한쪽만 체크해도 3학점이다", () => {
  const cases = [
    ["국어", 2026], ["철학", 2026], ["역사", 2026], ["영어", 2026],
    ["화학", 2026], ["생물", 2026], ["수학", 2022], ["음악", 2022],
  ];

  for (const [departmentId, year] of cases) {
    const state = createInitialState(year, "minor", departmentId);
    state.secondMajorCredits.total = 0;
    const item = getBasicItems(departmentId, year).find((candidate) =>
      candidate.options.some((option) => option.name === `${departmentId}교과교육론`),
    );
    assert.ok(item, `${departmentId} 기본이수에 교과교육론`);
    const basicKey = makeCourseKey(item, item.options[0]);

    state.secondMajorChecked = { [basicKey]: true };
    assert.equal(evaluateSecondMajorTotal(state).minimum, 3, `${departmentId} 기본이수만`);

    state.secondMajorSubjectEducation = { theory: true };
    assert.equal(evaluateSecondMajorTotal(state).minimum, 3, `${departmentId} 둘 다`);

    state.secondMajorChecked = {};
    assert.equal(evaluateSecondMajorTotal(state).minimum, 3, `${departmentId} 교과교육만`);

    // 이름이 다른 교과교육 2과목은 따로 더한다.
    state.secondMajorChecked = { [basicKey]: true };
    checkSubjectEducation(state);
    assert.equal(evaluateSecondMajorTotal(state).minimum, 9, `${departmentId} 교과교육 3과목`);
  }
});

test("총 이수학점: 택1 항목에서 두 과목을 체크하면 최소값은 6학점, 기본이수 학점은 3학점이다", () => {
  const state = createInitialState(2026, "minor", "일반사회");
  state.secondMajorCredits.total = 0;
  const choice = getBasicItems("일반사회", 2026).find((item) => item.options.length === 2);
  state.secondMajorChecked = Object.fromEntries(choice.options.map((option) => [makeCourseKey(choice, option), true]));

  assert.deepEqual(evaluateSecondMajorTotal(state), { minimum: 6, total: 6 });
  assert.equal(evaluateSecondMajorBasic(state).earnedCredits, 3);
});

test("총 이수학점: 이수 유형·학과에 해당하지 않는 영역은 최소값에 넣지 않는다", () => {
  const minimumOf = (trackId, departmentId) => {
    const state = checkSpecialCurriculum(checkSubjectEducation(createInitialState(2026, trackId, departmentId)));
    return evaluateSecondMajorTotal(state).minimum;
  };

  assert.equal(minimumOf("minor", null), 18); // 학과 미선택: 교과교육 9 + 교육과정 9
  assert.equal(minimumOf("double-vocational", null), 9); // 교육과정영역 없음
  assert.equal(minimumOf("minor", "전문상담교사(2급)"), 9); // 교과교육영역 면제
  assert.equal(minimumOf("first-major", null), 0); // 제2전공 없음
});

test("총 이수학점: 학과 선택 시 기준이 최소값과 같으면 입력 0이어도 총 학점 충족, 1 높으면 부족", () => {
  const state = checkAreas(checkAll(createInitialState(2026, "double-special", "일반사회")));
  state.secondMajorCredits.total = 0;
  const detail = () => findRequirement(evaluateGraduation(state), "subjectArea").detail;

  state.secondMajorRequiredTotal = 39;
  assert.equal(detail().totalCompleted, true);
  state.secondMajorRequiredTotal = 40;
  assert.equal(detail().totalCompleted, false);
});

// ---------- 기본이수과목 ↔ 교과교육영역 같은 과목 동기화 ----------

// 역사: 기본이수의 "역사교과교육론"과 교과교육영역의 교과교육론이 같은 과목이다.
function historyKeys() {
  const state = createInitialState(2024, "minor", "역사");
  const item = getBasicItems("역사", 2024).find((candidate) => candidate.options.some((option) => option.name === "역사교과교육론"));
  const basicKey = makeCourseKey(item, item.options.find((option) => option.name === "역사교과교육론"));
  return { state, basicKey };
}

test("동기화: 교과교육영역에서 체크·해제하면 기본이수과목도 함께 바뀐다", () => {
  const { state, basicKey } = historyKeys();
  const checked = { ...state, ...setSecondMajorCourseChecked(state, { subjectKey: "theory" }, true) };
  assert.equal(checked.secondMajorChecked[basicKey], true);
  assert.equal(checked.secondMajorSubjectEducation.theory, true);

  const unchecked = setSecondMajorCourseChecked(checked, { subjectKey: "theory" }, false);
  assert.equal(unchecked.secondMajorChecked[basicKey], false);
  assert.equal(unchecked.secondMajorSubjectEducation.theory, false);
});

test("동기화: 기본이수과목에서 체크·해제하면 교과교육영역도 함께 바뀐다", () => {
  const { state, basicKey } = historyKeys();
  const checked = { ...state, ...setSecondMajorCourseChecked(state, { basicKey }, true) };
  assert.equal(checked.secondMajorSubjectEducation.theory, true);
  assert.equal(setSecondMajorCourseChecked(checked, { basicKey }, false).secondMajorSubjectEducation.theory, false);
});

test("동기화: 한쪽에만 있는 과목은 그쪽만 바뀐다", () => {
  const { state } = historyKeys();
  const patch = setSecondMajorCourseChecked(state, { subjectKey: "essay" }, true);
  assert.deepEqual(patch.secondMajorChecked, {});
  assert.deepEqual(patch.secondMajorSubjectEducation, { essay: true });
});

test("동기화: 한쪽만 체크된 옛 저장본은 양쪽 모두 체크로 맞춘다", () => {
  const { state, basicKey } = historyKeys();
  assert.equal(syncSharedCourses({ ...state, secondMajorChecked: { [basicKey]: true } }).secondMajorSubjectEducation.theory, true);
  assert.equal(syncSharedCourses({ ...state, secondMajorSubjectEducation: { theory: true } }).secondMajorChecked[basicKey], true);
  assert.deepEqual(syncSharedCourses(state), state);
});
