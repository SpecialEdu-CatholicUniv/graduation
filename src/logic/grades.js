// ============================================================
// 학점 평균 판정 (전공과목 평균 · 교직과목 평균)
// 학생은 4.5점 만점 또는 100점 만점 중 하나로 평균을 입력하고, 기준 이상인지 판정한다.
// ============================================================

import { gradeAverageRules, gradeScales } from "../rules/requirements.js";

// 평균 입력 한 개를 판정한다.
// - entry: 학생 입력 { scale: "4.5" | "100", value: 숫자 또는 null(아직 입력 안 함) }
// - rule: gradeAverageRules 의 항목
// - 반환: { id, label, scale, value, entered, min(선택한 만점 기준의 최소 평균), completed }
export function evaluateGradeAverage(entry, rule) {
  const scale = entry?.scale === "100" ? "100" : "4.5";
  const value = typeof entry?.value === "number" ? entry.value : null;
  const min = scale === "100" ? rule.min100 : rule.min45;

  return {
    id: rule.id,
    label: rule.label,
    scale,
    value,
    entered: value !== null,
    min,
    completed: value !== null && value >= min,
  };
}

// 전공·교직 평균을 모두 판정한다.
export function evaluateGradeAverages(state) {
  return gradeAverageRules.map((rule) => evaluateGradeAverage(state.grades?.[rule.id], rule));
}

// 평균을 사람이 읽는 글자로 만든다. 예: "3.2 / 4.5", "85 / 100", 입력 전이면 "미입력"
export function formatGrade(grade) {
  if (!grade.entered) return "미입력";
  return `${grade.value} / ${grade.scale}`;
}

// 기준을 두 표기로 함께 보여준다. 예: "2.5 이상 (75점)" (4.5점 만점 기준 / 100점 만점 기준)
export function formatGradeMinimum(rule) {
  return `${formatMinimum(rule.min45, "4.5")} 이상 (${rule.min100}점)`;
}

// 최소 평균을 글자로 만든다. 4.5점 만점은 소수 첫째 자리까지 보여준다. 예: 3 → "3.0", 2.5 → "2.5"
export function formatMinimum(min, scale) {
  return scale === "4.5" ? min.toFixed(1) : String(min);
}

// 선택한 만점 기준의 최대값과 입력 단위를 찾는다.
export function getGradeScale(scale) {
  return gradeScales.find((item) => item.value === scale) ?? gradeScales[0];
}
