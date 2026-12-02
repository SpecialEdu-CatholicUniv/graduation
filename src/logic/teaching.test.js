// ============================================================
// 교직 필수 과목 테스트: 교직실무(특수교육) 둘 중 하나 필수, 복수전공의 학교현장실습(제2전공 교과) 필수
// ============================================================

import { test } from "node:test";
import assert from "node:assert/strict";

import { createInitialState } from "./studentState.js";
import { evaluateTeaching } from "./teaching.js";

// 교직 요건을 모두 채운 과목 (교직실무는 일부러 뺀다). 소양: 2+2+1(디지털교육) = 5학점 + 교직실무로 6학점을 채운다.
const BASE_COURSES = [
  "04782", "06021", "07161", // 소양 (교직실무 제외)
  "00127", "00125", "00123", "00122", "04717", "00126", // 이론 13학점
  "04714", "04735", // 교육실습
];

// 필수 교직 과목을 체크한 상태를 만든다.
function makeState(codes, trackId = "first-major", year = 2024) {
  const state = createInitialState(year, trackId);
  for (const code of codes) state.checkedCourses[code] = true;
  return state;
}

test("교직실무(특수교육): 둘 다 체크하지 않으면 필수 과목 미이수", () => {
  const detail = evaluateTeaching(makeState(BASE_COURSES));

  assert.ok(detail.missingRequired.includes("교직실무(특수교육)"));
  assert.equal(detail.completed, false);
});

test("교직실무(특수교육): 1학점·2학점 중 하나만 체크해도 필수를 채운다", () => {
  for (const code of ["07160", "04718"]) {
    const detail = evaluateTeaching(makeState([...BASE_COURSES, code]));
    assert.ok(!detail.missingRequired.includes("교직실무(특수교육)"), `${code} 체크`);
    assert.equal(detail.completed, true, `${code} 체크`);
  }
});

test("교직실무(특수교육): 둘 다 체크하면 하나만 인정하고 충돌로 알린다 (필수는 충족)", () => {
  const detail = evaluateTeaching(makeState([...BASE_COURSES, "04718", "07160"]));

  assert.ok(!detail.missingRequired.includes("교직실무(특수교육)"));
  assert.equal(detail.conflicts.length, 1);
});

test("학교현장실습(복수전공: 제2전공 교과): 복수전공에서는 필수 과목이다", () => {
  for (const trackId of ["double-vocational", "double-special"]) {
    const withoutIt = evaluateTeaching(makeState([...BASE_COURSES, "07160"], trackId));
    assert.ok(withoutIt.missingRequired.includes("학교현장실습 (복수전공: 제2전공 교과)"), `${trackId} 미체크`);
    assert.equal(withoutIt.completed, false, `${trackId} 미체크`);

    const withIt = evaluateTeaching(makeState([...BASE_COURSES, "07160", "05699"], trackId));
    assert.ok(!withIt.missingRequired.includes("학교현장실습 (복수전공: 제2전공 교과)"), `${trackId} 체크`);
    assert.equal(withIt.completed, true, `${trackId} 체크`);
  }
});

test("학교현장실습(복수전공: 제2전공 교과): 복수전공이 아니면 필수가 아니다", () => {
  for (const trackId of ["first-major", "minor"]) {
    const detail = evaluateTeaching(makeState([...BASE_COURSES, "07160"], trackId));
    assert.ok(!detail.missingRequired.some((name) => name.includes("제2전공 교과")), trackId);
    assert.equal(detail.completed, true, trackId);
  }
});
