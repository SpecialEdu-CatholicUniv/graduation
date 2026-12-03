// 요건 진행 항목·진행 정도 테스트
import test from "node:test";
import assert from "node:assert/strict";
import { createInitialState } from "./studentState.js";
import { evaluateGraduation } from "./evaluateGraduation.js";
import { getProgressRatio, listProgressItems } from "./requirementProgress.js";

const find = (state, id) => evaluateGraduation(state).requirements.find((requirement) => requirement.id === id);

test("진행 항목: 교직과정은 소양·이론·실습의 현재 값과 목표를 보여준다", () => {
  const items = listProgressItems(find(createInitialState(2023, "first-major"), "teaching"));

  assert.deepEqual(items.map((item) => item.label), ["소양", "이론", "실습"]);
  assert.ok(items.every((item) => item.value === 0 && item.target > 0));
});

test("진행 정도: 이수하면 1, 아직이면 값이 다 차도 1이 되지 않는다", () => {
  assert.equal(getProgressRatio({ id: "certification", completed: true, detail: {} }), 1);

  const full = { id: "foreignLanguage", completed: false, detail: { earnedCredits: 99, requiredCredits: 5 } };
  assert.equal(getProgressRatio(full), 0.9);
});

test("직접 모두 만족했다고 체크한 교양은 항목 대신 요약 문구를 쓰도록 빈 목록이다", () => {
  const state = { ...createInitialState(2023, "first-major"), basicLiberalAllConfirmed: true };

  assert.deepEqual(listProgressItems(find(state, "basicLiberal")), []);
});
