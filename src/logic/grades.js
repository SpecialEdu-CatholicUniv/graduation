// ============================================================
// 학점 평균 판정 (전공과목 평균 · 교직과목 평균)
// 학생이 성적표를 보고 "기준을 만족한다"고 체크했는지로 판정한다.
// ============================================================

import { gradeAverageRules } from "../rules/requirements.js";

// 전공·교직 평균 요건을 모두 판정한다.
// - 반환: [{ id, label, standard, completed }, ...]  (completed: 기준을 만족한다고 체크했는지)
export function evaluateGradeAverages(state) {
  return gradeAverageRules.map((rule) => ({
    id: rule.id,
    label: rule.label,
    standard: rule.standard,
    completed: state.gradesConfirmed?.[rule.id] === true,
  }));
}
