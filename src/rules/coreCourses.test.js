import { test } from "node:test";
import assert from "node:assert/strict";

import { coreLiberalArts } from "./liberalArts.js";
import { coreCourseCatalog, getCoreCourseNames, getSelectableCourseNames, isEnglishCourse } from "./coreCourses.js";

test("중핵교양 기준에 있는 모든 영역에는 선택할 과목 목록이 있다", () => {
  for (const [year, rule] of Object.entries(coreLiberalArts)) {
    if (!coreCourseCatalog[year]) continue; // 2020학번은 선택 목록을 두지 않는다
    for (const area of rule.areas) {
      assert.ok(getCoreCourseNames(Number(year), area.name).length > 0, `${year}학번 ${area.name} 과목 목록이 비어 있다`);
    }
  }
});

test("같은 영역 안에서 과목 이름이 겹치지 않는다", () => {
  for (const [year, areas] of Object.entries(coreCourseCatalog)) {
    for (const [areaName, courseNames] of Object.entries(areas)) {
      assert.equal(new Set(courseNames).size, courseNames.length, `${year}학번 ${areaName}에 중복 과목이 있다`);
    }
  }
});

test("2024학번 DESIGN 영역에는 I-DESIGN, Career-DESIGN이 있다", () => {
  const names = getCoreCourseNames(2024, "DESIGN");
  assert.ok(names.includes("I-DESIGN"));
  assert.ok(names.includes("Career-DESIGN"));
});

test("2021학번에는 글로벌·외국어 영역이 없고, 2022학번부터 있다", () => {
  assert.deepEqual(getCoreCourseNames(2021, "글로벌·외국어"), []);
  assert.ok(getCoreCourseNames(2022, "글로벌·외국어").length > 0);
});

test("목록이 아직 없는 새 학번은 가장 최근 학번(2026)의 목록을 쓴다", () => {
  assert.deepEqual(getCoreCourseNames(2030, "인문·사회"), getCoreCourseNames(2026, "인문·사회"));
});

test("2024학번 DESIGN 영역에는 영어 강의 I-DESIGN(영어), Career-DESIGN(영어)도 있다", () => {
  const names = getCoreCourseNames(2024, "DESIGN");
  assert.ok(names.includes("I-DESIGN(영어)"));
  assert.ok(names.includes("Career-DESIGN(영어)"));
  assert.equal(isEnglishCourse("I-DESIGN(영어)"), true);
  assert.equal(isEnglishCourse("I-DESIGN"), false);
});

test("선택 목록: 영어 DESIGN 강의를 추가하면 일반 강의도 빠지고, 반대도 같다", () => {
  const design = getCoreCourseNames(2024, "DESIGN");
  const withoutI = ["Career-DESIGN", "Career-DESIGN(영어)"];
  assert.deepEqual(getSelectableCourseNames(design, ["I-DESIGN(영어)"]), withoutI);
  assert.deepEqual(getSelectableCourseNames(design, ["I-DESIGN"]), withoutI);
  assert.deepEqual(getSelectableCourseNames(design, ["I-DESIGN", "Career-DESIGN(영어)"]), []);
});

test("선택 목록: 추가한 과목이 없으면 목록 전체를 보여주고 원본 목록은 바꾸지 않는다", () => {
  const design = getCoreCourseNames(2024, "DESIGN");
  const before = [...design];
  assert.deepEqual(getSelectableCourseNames(design, []), before);
  getSelectableCourseNames(design, ["I-DESIGN"]);
  assert.deepEqual(design, before);
  assert.deepEqual(getSelectableCourseNames([], ["I-DESIGN"]), []);
});

test("선택 목록: 직접 입력에 앞뒤 공백이나 (영어) 앞 띄어쓰기가 있어도 같은 과목으로 본다", () => {
  const design = getCoreCourseNames(2024, "DESIGN");
  const withoutI = ["Career-DESIGN", "Career-DESIGN(영어)"];
  for (const typed of ["  I-DESIGN  ", " I-DESIGN(영어) ", "I-DESIGN (영어)"]) {
    assert.deepEqual(getSelectableCourseNames(design, [typed]), withoutI, `입력값: "${typed}"`);
  }
});

test("선택 목록: 과목명 없는 입력이나 목록에 없는 과목은 다른 과목에 영향이 없다", () => {
  const design = getCoreCourseNames(2024, "DESIGN");
  assert.deepEqual(getSelectableCourseNames(design, ["", "   ", "(영어)", "DESIGN", "철학의 이해"]), design);
  const design2026 = getCoreCourseNames(2026, "DESIGN");
  assert.deepEqual(
    getSelectableCourseNames(design2026, ["I-DESIGN"]),
    design2026.filter((name) => name !== "I-DESIGN"), // "Global I-DESIGN"은 다른 과목이라 남는다
  );
});

test("선택 목록: 목록 대신 잘못된 값을 넘기면 오류가 난다", () => {
  assert.throws(() => getSelectableCourseNames(undefined, []), TypeError);
  assert.throws(() => getSelectableCourseNames(["I-DESIGN"], undefined), TypeError);
});
