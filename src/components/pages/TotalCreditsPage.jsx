import RequirementPage from "../RequirementPage.jsx";
import { TOTAL_REQUIRED_CREDITS, gradeAverageRules, gradeScales } from "../../rules/requirements.js";
import { formatGradeMinimum, formatMinimum, getGradeScale } from "../../logic/grades.js";

// 요건 1: 총 이수학점 및 학점평균 입력 화면.
// 학교 포털의 성적 조회 화면에서 "취득 학점 합계"와 전공·교직과목 평균을 확인해 입력한다.
// - requirement: 이 요건의 판정 결과 (detail.grades 에 전공·교직 평균 판정이 들어 있다)
// - state, onChange: 학생 입력 상태와 변경 함수
export default function TotalCreditsPage({ requirement, state, onChange, onBack }) {
  const { grades } = requirement.detail;

  // 전공 또는 교직 평균 입력의 일부(만점 기준, 점수)를 바꾼다.
  function updateGrade(id, patch) {
    onChange({ grades: { ...state.grades, [id]: { ...state.grades[id], ...patch } } });
  }

  // 만점 기준을 바꾼다. 점수의 범위가 달라지므로 입력한 점수는 지운다.
  function changeScale(id, scale) {
    updateGrade(id, { scale, value: null });
  }

  // 점수를 바꾼다. 비우면 "입력 전"(null), 만점을 넘으면 만점으로 맞춘다.
  function changeValue(id, scale, text) {
    if (text === "") return updateGrade(id, { value: null });
    const number = Number(text);
    if (Number.isNaN(number)) return;
    updateGrade(id, { value: Math.min(getGradeScale(scale).max, Math.max(0, number)) });
  }

  return (
    <RequirementPage title={requirement.title} completed={requirement.completed} onBack={onBack}>
      <section className="card">
        <h2>총 이수 학점</h2>
        <p className="help">성적 조회 화면에서 확인한 지금까지의 총 취득 학점을 입력하세요.</p>
        <div className="notice warn">
          ⚠ 입력하는 수고를 줄이려고 기본값을 {TOTAL_REQUIRED_CREDITS}학점으로 해 두었어요.
          실제로 {TOTAL_REQUIRED_CREDITS}학점 이상을 이수했는지 성적 조회에서 반드시 확인하고, 다르면 숫자를 고쳐 주세요.
        </div>

        <label className="field">
          <span>총 이수 학점</span>
          <input
            className="input"
            type="number"
            min="0"
            max="300"
            inputMode="numeric"
            value={state.totalCredits}
            onChange={(event) => onChange({ totalCredits: Math.max(0, Number(event.target.value) || 0) })}
          />
        </label>

        <p className="result-line">
          {state.totalCredits} / {TOTAL_REQUIRED_CREDITS}학점
          {state.totalCredits < TOTAL_REQUIRED_CREDITS && ` (${TOTAL_REQUIRED_CREDITS - state.totalCredits}학점 부족)`}
        </p>
      </section>

      {/* 전공·교직 평균: 같은 모양의 카드를 두 번 보여준다 */}
      {gradeAverageRules.map((rule) => {
        const entry = state.grades[rule.id];
        const grade = grades.find((item) => item.id === rule.id);
        const scale = getGradeScale(entry.scale);

        return (
          <section key={rule.id} className={`card ${grade.completed ? "area-done" : "area-todo"}`}>
            <div className="section-head">
              <h2>{rule.label}</h2>
              <span className={`status ${grade.completed ? "done" : "todo"}`}>
                {grade.completed ? "✓ 충족" : grade.entered ? "기준 미달" : "입력 필요"}
              </span>
            </div>
            <p className="help">기준: {formatGradeMinimum(rule)}이어야 해요. 성적표에 있는 만점 기준을 골라 입력하세요.</p>

            <div className="chip-group">
              {gradeScales.map((item) => (
                <label key={item.value} className={`chip ${entry.scale === item.value ? "selected" : ""}`}>
                  <input
                    type="radio"
                    name={`grade-scale-${rule.id}`}
                    checked={entry.scale === item.value}
                    onChange={() => changeScale(rule.id, item.value)}
                  />
                  {item.label}
                </label>
              ))}
            </div>

            <label className="field">
              <span>{rule.label} ({scale.max}점 만점)</span>
              <input
                className="input"
                type="number"
                min="0"
                max={scale.max}
                step={scale.step}
                inputMode="decimal"
                placeholder={`예: ${entry.scale === "100" ? "85.5" : "3.75"}`}
                value={entry.value ?? ""}
                onChange={(event) => changeValue(rule.id, entry.scale, event.target.value)}
              />
            </label>

            <p className="result-line">
              {grade.entered ? `${entry.value} / ${scale.max}점 만점` : "아직 입력하지 않았어요"} · 기준 {formatMinimum(grade.min, entry.scale)} 이상
            </p>
          </section>
        );
      })}
    </RequirementPage>
  );
}
