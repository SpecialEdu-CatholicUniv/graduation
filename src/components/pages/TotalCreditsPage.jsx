import RequirementPage from "../RequirementPage.jsx";
import { TOTAL_REQUIRED_CREDITS } from "../../rules/requirements.js";

// 요건 1: 총 이수학점 및 학점평균 화면.
// - 총 이수 학점: 학교 포털의 성적 조회 화면에서 "취득 학점 합계"를 확인해 입력한다.
// - 전공·교직과목 평균: 성적표를 보고 기준(전공 2.5/75점, 교직 3.0/80점 이상)을 만족하는지 체크한다.
// - requirement: 이 요건의 판정 결과 (detail.grades 에 전공·교직 평균 판정이 들어 있다)
// - state, onChange: 학생 입력 상태와 변경 함수
export default function TotalCreditsPage({ requirement, state, onChange, onBack }) {
  const { grades } = requirement.detail;

  // 전공 또는 교직 평균 체크를 바꾼다.
  function changeConfirmed(id, checked) {
    onChange({ gradesConfirmed: { ...state.gradesConfirmed, [id]: checked } });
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

      {/* 전공·교직 평균: 같은 모양의 카드를 두 번 보여준다. 만족하면 초록, 아니면 주황으로 눈에 띄게 한다 */}
      {grades.map((grade) => (
        <section key={grade.id} className={`card ${grade.completed ? "area-done" : "area-todo"}`}>
          <div className="section-head">
            <h2>{grade.label}</h2>
            <span className={`status ${grade.completed ? "done" : "todo"}`}>{grade.completed ? "✓ 충족" : "확인 필요"}</span>
          </div>
          <label className="check-row">
            <input
              type="checkbox"
              checked={grade.completed}
              onChange={(event) => changeConfirmed(grade.id, event.target.checked)}
            />
            <span><strong>{grade.label} {grade.standard}을 만족합니다.</strong></span>
          </label>
          <p className="help">성적표의 {grade.label}이 기준 이상일 때만 체크하세요. (4.5점 만점 또는 100점 만점 성적표 모두 위 기준으로 확인)</p>
        </section>
      ))}
    </RequirementPage>
  );
}
