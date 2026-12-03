import { test } from "node:test";
import assert from "node:assert/strict";
import { splitShortfall } from "./summary.js";

test("부족한 점 문장: 모자란 양, 과목 목록, 안내 문장으로 나눈다", () => {
  assert.deepEqual(splitShortfall("교직이론 12학점"), { label: "교직이론", amount: "12학점" });
  assert.deepEqual(splitShortfall("기본이수과목 7과목"), { label: "기본이수과목", amount: "7과목" });
  assert.deepEqual(splitShortfall("필수: 과목A, 과목B"), { label: "필수", courses: ["과목A", "과목B"] });
  assert.deepEqual(splitShortfall("졸업 인증을 통과해야 해요"), { text: "졸업 인증을 통과해야 해요" });
});
