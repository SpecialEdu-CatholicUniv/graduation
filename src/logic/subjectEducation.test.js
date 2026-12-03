// ============================================================
// 제2전공 과목 영역(교과교육영역 · 특수교육 교육과정영역) 테스트
// 실행: node --test "src/**/*.test.js"
// ============================================================

import { test } from "node:test";
import assert from "node:assert/strict";

import { createInitialState } from "./studentState.js";
import { evaluateGraduation } from "./evaluateGraduation.js";
import { evaluateSubjectEducation, evaluateSpecialCurriculum } from "./subjectEducation.js";
import { getBasicItems, getSelectableOptions, makeCourseKey } from "./secondMajorCourses.js";
import { summarizeRequirement, describeShortfalls } from "./summary.js";
import { buildCourseOverview } from "./overview.js";
import { parseStudentStateText, serializeStudentState } from "../storage/studentStorage.js";

// ----- 테스트용 도우미 -----

const CURRICULUM_CODES = ["07068", "07066", "07067"];
const CURRICULUM_NAMES = ["특수교육국어·사회교육과정", "특수교육수학·과학교육과정", "특수교육예술·체육교육과정"];
const GENERIC_NAMES = ["교과교육론", "교과교재연구및지도법", "교과논술교육론"];
const SOCIAL_NAMES = ["사회교과교육론", "사회교재연구및지도법", "교과논술교육론(인문,사회)"];

// 제2전공이 있는 이수 유형과, 그 요건의 id
const SECOND_MAJOR_TRACKS = [
  ["minor", "subjectArea"],
  ["double-vocational", "secondMajor"],
  ["double-special", "subjectArea"],
];

function checkSubjectEducation(state) {
  state.secondMajorSubjectEducation = { theory: true, materials: true, essay: true };
  return state;
}

function checkSpecialCurriculum(state, codes = CURRICULUM_CODES) {
  for (const code of codes) state.checkedCourses[code] = true;
  return state;
}

// 학과의 기본이수·졸업요건·학과 확인을 채워서, 과목 영역만 남긴 상태를 만든다.
function stateExceptAreas(trackId, departmentId = "일반사회") {
  const state = createInitialState(2026, trackId, departmentId);
  for (const item of getBasicItems(departmentId, 2026)) {
    for (const option of getSelectableOptions(item).slice(0, item.pickCount)) {
      state.secondMajorChecked[makeCourseKey(item, option)] = true;
    }
  }
  state.secondMajorRequirementsMet = true;
  return state;
}

function secondMajorRequirement(state) {
  const id = state.trackId === "double-vocational" ? "secondMajor" : "subjectArea";
  return evaluateGraduation(state).requirements.find((requirement) => requirement.id === id);
}

function secondMajorSection(state) {
  return buildCourseOverview(state, evaluateGraduation(state)).find((section) => section.id === "secondMajor");
}

// ---------- 교과교육영역 ----------

test("교과교육영역: 부전공·복수전공 모두 3과목을 다 체크해야 이수이고, 하나라도 빠지면 미이수", () => {
  for (const [trackId] of SECOND_MAJOR_TRACKS) {
    const state = checkSpecialCurriculum(checkSubjectEducation(stateExceptAreas(trackId)));
    assert.equal(secondMajorRequirement(state).completed, true, `${trackId} 3과목`);

    for (const [index, key] of ["theory", "materials", "essay"].entries()) {
      checkSubjectEducation(state).secondMajorSubjectEducation[key] = false;
      assert.equal(secondMajorRequirement(state).completed, false, `${trackId} ${key} 누락`);
      assert.deepEqual(evaluateSubjectEducation(state).missing, [SOCIAL_NAMES[index]]);
    }
  }
});

test("교과교육영역: 학과 사무실 확인 체크로도 대체되지 않는다 (학과 선택·미선택 모두)", () => {
  for (const [trackId] of SECOND_MAJOR_TRACKS) {
    for (const departmentId of ["일반사회", null]) {
      const state = checkSpecialCurriculum(createInitialState(2026, trackId, departmentId));
      state.secondMajorRequirementsMet = true;
      state.secondMajorConfirmed = true;
      state.secondMajorCredits = { basic: 60, total: 60 };

      assert.equal(secondMajorRequirement(state).completed, false, `${trackId} ${departmentId} 체크 전`);
      checkSubjectEducation(state);
      assert.equal(secondMajorRequirement(state).completed, true, `${trackId} ${departmentId} 체크 후`);
    }
  }
});

test("교과교육영역: 논술 과목명은 학과 계열을 따르고, 학과를 안 고르면 일반 이름이다", () => {
  const names = (departmentId, year = 2026) =>
    evaluateSubjectEducation(createInitialState(year, "minor", departmentId)).items.map((item) => item.name);

  for (const id of ["국어", "철학", "역사", "영어", "일반사회"]) assert.equal(names(id)[2], "교과논술교육론(인문,사회)", id);
  for (const id of ["중국어", "일본어", "음악"]) assert.equal(names(id, 2022)[2], "교과논술교육론(인문,사회)", id);
  for (const [id, year] of [["수학", 2022], ["화학", 2026], ["생물", 2026]]) {
    assert.equal(names(id, year)[2], "교과논술교육론(이학,공학)", id);
  }
  assert.deepEqual(names("일반사회"), SOCIAL_NAMES);
  assert.deepEqual(names(null), GENERIC_NAMES);
});

test("교과교육영역: 전문상담교사(2급)는 제외, 제1전공심화에는 해당 없음", () => {
  for (const [trackId] of SECOND_MAJOR_TRACKS) {
    const state = checkSpecialCurriculum(stateExceptAreas(trackId, "전문상담교사(2급)"));
    state.secondMajorConfirmed = true;
    assert.deepEqual(evaluateSubjectEducation(state), { items: [], missing: [], credits: 0, completed: true }, trackId);
    assert.equal(secondMajorRequirement(state).completed, true, trackId);
  }
  assert.deepEqual(evaluateSubjectEducation(createInitialState(2026, "first-major")).items, []);
});

test("교과교육영역: true가 아닌 저장값은 체크로 보지 않는다", () => {
  const state = createInitialState(2026, "minor");
  state.secondMajorSubjectEducation = { theory: "true", materials: 1, essay: null };
  assert.deepEqual(evaluateSubjectEducation(state).missing, GENERIC_NAMES);

  state.secondMajorSubjectEducation = null;
  assert.equal(evaluateSubjectEducation(state).completed, false);
});

// ---------- 특수교육 교육과정영역 ----------

test("교육과정영역: 부전공·특수 2전공은 3과목 필수이고 학점을 입력값에 더하지 않는다", () => {
  // 기준은 체크한 과목 학점(39)보다 높게 둔다.
  for (const [trackId, required] of [["minor", 45], ["double-special", 50]]) {
    const state = checkSpecialCurriculum(checkSubjectEducation(stateExceptAreas(trackId)));
    state.secondMajorRequiredTotal = required;
    state.secondMajorCredits.total = required;
    assert.equal(secondMajorRequirement(state).detail.earnedTotal, required, trackId);
    assert.equal(secondMajorRequirement(state).completed, true, `${trackId} 기준 학점`);

    state.secondMajorCredits.total = required - 1;
    assert.equal(secondMajorRequirement(state).completed, false, `${trackId} 1학점 부족`);
  }
});

test("교육과정영역: 2과목만 체크하면 6학점이고, 학점이 충분하거나 학과 확인이 있어도 미이수", () => {
  for (const trackId of ["minor", "double-special"]) {
    const state = checkSpecialCurriculum(checkSubjectEducation(stateExceptAreas(trackId)), CURRICULUM_CODES.slice(0, 2));
    state.secondMajorCredits.total = 60;
    state.secondMajorConfirmed = true;

    const curriculum = evaluateSpecialCurriculum(state);
    assert.equal(curriculum.credits, 6);
    assert.deepEqual(curriculum.missing, [CURRICULUM_NAMES[2]]);
    assert.equal(secondMajorRequirement(state).completed, false, trackId);
  }
});

test("교육과정영역: 직업교육 복수전공과 제1전공심화에는 해당 없고 제2전공 학점에 반영하지 않는다", () => {
  for (const trackId of ["double-vocational", "first-major"]) {
    const state = checkSpecialCurriculum(createInitialState(2026, trackId));
    assert.deepEqual(evaluateSpecialCurriculum(state), { items: [], missing: [], credits: 0, completed: true }, trackId);
  }

  const state = checkSpecialCurriculum(checkSubjectEducation(stateExceptAreas("double-vocational")));
  state.secondMajorCredits.total = 41;
  assert.equal(secondMajorRequirement(state).detail.earnedTotal, 41);
  assert.equal(secondMajorRequirement(state).completed, false);
});

test("부전공(학과 미선택): 입력값과 체크 과목 최소값 중 큰 값으로 판정하고, 교과교육 학점 입력은 없다", () => {
  const state = checkSpecialCurriculum(checkSubjectEducation(createInitialState(2026, "minor")));
  assert.equal("subjectEducation" in state.secondMajorCredits, false);

  state.secondMajorCredits = { basic: 21, total: 38 };
  assert.equal(secondMajorRequirement(state).completed, true);
  assert.equal(secondMajorRequirement(state).detail.entered.total, 38);

  state.secondMajorCredits = { basic: 21, total: 37 };
  assert.equal(secondMajorRequirement(state).completed, false);

  state.secondMajorCredits = { basic: 21, total: 0 };
  assert.equal(secondMajorRequirement(state).detail.entered.total, 18); // 교과교육 9 + 교육과정 9
  assert.equal(state.secondMajorCredits.total, 0); // 판정이 입력값을 바꾸지 않는다

  state.secondMajorCredits = { basic: 20, total: 38 };
  assert.equal(secondMajorRequirement(state).completed, false);
});

// ---------- 요약 · 남은 일 문구 ----------

test("남은 일: 체크하지 않은 과목 이름이 영역별로 나오고, 다 채우면 빈 목록", () => {
  const state = createInitialState(2026, "minor");
  state.secondMajorCredits = { basic: 21, total: 38 };
  state.secondMajorSubjectEducation = { theory: true };

  assert.deepEqual(describeShortfalls(secondMajorRequirement(state)), [
    "교과교육영역: 교과교재연구및지도법, 교과논술교육론",
    `특수교육 교육과정영역: ${CURRICULUM_NAMES.join(", ")}`,
  ]);
  assert.equal(summarizeRequirement(secondMajorRequirement(state)), "제2전공 38 / 38학점");

  checkSpecialCurriculum(checkSubjectEducation(state));
  assert.deepEqual(describeShortfalls(secondMajorRequirement(state)), []);
  assert.equal(summarizeRequirement(secondMajorRequirement(state)), "제2전공 38 / 38학점");
});

test("남은 일(직업교육 복수전공): 학과 확인 전·후 모두 교과교육 과목만 안내한다", () => {
  const state = createInitialState(2026, "double-vocational");
  const line = `교과교육영역: ${GENERIC_NAMES.join(", ")}`;

  assert.deepEqual(describeShortfalls(secondMajorRequirement(state)), ["제2전공 학과에 이수 기준을 확인해 주세요", line]);

  state.secondMajorConfirmed = true;
  assert.deepEqual(describeShortfalls(secondMajorRequirement(state)), [line]);
  assert.equal(summarizeRequirement(secondMajorRequirement(state)), "제2전공 필수 과목 체크 필요");

  checkSubjectEducation(state);
  assert.equal(summarizeRequirement(secondMajorRequirement(state)), "학과 확인 완료");
});

test("남은 일(학과 선택): 총 학점은 교육과정 학점을 더하지 않고 계산하고, 학과 확인 후에도 과목 체크 안내가 남는다", () => {
  const state = checkSubjectEducation(stateExceptAreas("double-special"));
  checkSpecialCurriculum(state, CURRICULUM_CODES.slice(0, 1));
  state.secondMajorCredits.total = 40; // 최소값(21 + 9 + 3 = 33)보다 커서 40 그대로

  assert.deepEqual(describeShortfalls(secondMajorRequirement(state)), [
    "제2전공 총 이수학점 10학점",
    `특수교육 교육과정영역: ${CURRICULUM_NAMES.slice(1).join(", ")}`,
  ]);
  assert.equal(summarizeRequirement(secondMajorRequirement(state)), "사회학과 기본이수 21 / 21학점 · 40 / 50학점");

  state.secondMajorConfirmed = true;
  assert.equal(summarizeRequirement(secondMajorRequirement(state)), "제2전공 필수 과목 체크 필요");
  // 학과 확인 후에는 총 학점 부족분을 남은 일로 안내하지 않는다.
  assert.deepEqual(describeShortfalls(secondMajorRequirement(state)), [`특수교육 교육과정영역: ${CURRICULUM_NAMES.slice(1).join(", ")}`]);

  checkSpecialCurriculum(state);
  assert.equal(summarizeRequirement(secondMajorRequirement(state)), "사회학과 사무실 확인 완료");
  assert.deepEqual(describeShortfalls(secondMajorRequirement(state)), []);
});

// ---------- 체크 내역 (overview) ----------

test("체크 내역: 체크한 과목만 제2전공 영역에 나오고, 총 학점에는 체크 학점을 더하지 않는다", () => {
  for (const departmentId of ["일반사회", null]) {
    const state = createInitialState(2026, "minor", departmentId);
    state.secondMajorCredits.total = 30;
    state.secondMajorSubjectEducation = { essay: true };
    checkSpecialCurriculum(state, CURRICULUM_CODES.slice(0, 2));

    const section = secondMajorSection(state);
    const essay = departmentId ? SOCIAL_NAMES[2] : GENERIC_NAMES[2];
    assert.deepEqual(
      section.items.filter((item) => item.detail.startsWith("교과교육") || item.detail.startsWith("특수교육 교육과정")).map((item) => item.name),
      [essay, ...CURRICULUM_NAMES.slice(0, 2)],
    );
    assert.ok(section.summary.endsWith(departmentId ? "총 30학점" : "전체 30학점"), section.summary);

    // 입력값이 체크한 과목(교과교육 3 + 교육과정 6)보다 작으면 최소값을 보여준다.
    state.secondMajorCredits.total = 0;
    const belowMinimum = secondMajorSection(state);
    assert.ok(belowMinimum.summary.endsWith(departmentId ? "총 9학점" : "전체 9학점"), belowMinimum.summary);
  }
});

test("체크 내역: 직업교육 복수전공은 교과교육만, 전문상담교사는 교과교육 없이 보여준다", () => {
  const vocational = checkSpecialCurriculum(checkSubjectEducation(createInitialState(2026, "double-vocational")));
  assert.deepEqual(secondMajorSection(vocational).items.map((item) => item.name), GENERIC_NAMES);

  const counselor = checkSpecialCurriculum(checkSubjectEducation(createInitialState(2026, "double-special", "전문상담교사(2급)")));
  const section = secondMajorSection(counselor);
  assert.equal(section.items.some((item) => item.detail.startsWith("교과교육")), false);
  assert.equal(section.items.filter((item) => item.detail.startsWith("특수교육 교육과정")).length, 3);
  assert.equal(section.summary, "기본이수 0학점 · 총 50학점");
});

// ---------- 저장 복원 ----------

test("저장 복원: 교과교육·교육과정 체크가 백업 왕복 후에도 같다", () => {
  const state = checkSpecialCurriculum(checkSubjectEducation(stateExceptAreas("minor")));
  const restored = parseStudentStateText(serializeStudentState(state));

  assert.deepEqual(restored, state);
  assert.equal(secondMajorRequirement(restored).completed, true);
});

test("저장 복원: 옛 저장본의 교과교육 8학점·학과 확인은 3과목 체크를 대신하지 않는다", () => {
  const restored = parseStudentStateText(
    JSON.stringify({
      version: 1,
      state: {
        admissionYear: 2024,
        trackId: "minor",
        secondMajorCredits: { basic: 21, subjectEducation: 8, total: 38 },
        secondMajorConfirmed: true,
      },
    }),
  );

  assert.deepEqual(restored.secondMajorSubjectEducation, {});
  assert.equal(secondMajorRequirement(restored).completed, false);
  assert.deepEqual(evaluateSubjectEducation(restored).missing, GENERIC_NAMES);

  // 다시 체크하면 옛 값이 남아 있어도 정상 판정된다
  checkSpecialCurriculum(checkSubjectEducation(restored));
  assert.equal(secondMajorRequirement(restored).completed, true);
});
