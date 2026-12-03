import { useState } from "react";
import RequirementPage from "../RequirementPage.jsx";
import AllConfirmedCheck from "../AllConfirmedCheck.jsx";
import Icon from "../Icon.jsx";
import PickerModal from "../PickerModal.jsx";
import { CORE_COURSE_CREDITS } from "../../rules/liberalArts.js";
import { getCoreCourseNames, getSelectableCourseNames } from "../../rules/coreCourses.js";

const MIN_CREDITS = 1;
const MAX_CREDITS = 9;

// 과목을 넣는 두 가지 방식
const INPUT_MODES = [
  { value: "direct", label: "직접 입력" },
  { value: "select", label: "과목 선택" },
];

// 요건 3: 중핵교양 화면.
// 영역마다 최소 학점 이상 이수하고, 전체 합계도 총 학점 이상이어야 한다.
// 이수한 과목을 영역별로 넣는다. 방식은 두 가지 (기본은 직접 입력):
//   - 직접 입력: 과목명(선택)과 학점을 직접 적는다.
//   - 과목 선택: [과목 선택] 버튼을 누르면 모달 창이 뜨고, 입학연도·영역에 맞는 학교의 중핵교양 과목 목록에서
//     과목을 골라 창 아래의 [추가]를 누른다. (3학점, 추가하면 창이 닫힌다)
// 화면 순서: ① 모두 만족 체크 → ② 과목 추가(맨 위, 추가해도 화면이 아래로 밀리지 않게) → ③ 영역별 현황
export default function CoreLiberalPage({ requirement, state, onChange, onBack }) {
  const { areas, earnedCredits, requiredCredits } = requirement.detail;

  // 새 과목 입력 칸의 값
  const [newArea, setNewArea] = useState(areas[0]?.name ?? "");
  const [inputMode, setInputMode] = useState("direct");
  const [newName, setNewName] = useState("");
  const [newCredits, setNewCredits] = useState(CORE_COURSE_CREDITS);
  const [isCoursePickerOpen, setIsCoursePickerOpen] = useState(false);

  const isSelectMode = inputMode === "select";

  // 선택할 수 있는 과목: 이 학번·영역의 목록에서, 이미 추가한 과목(일반/영어 짝 포함)은 뺀다.
  const addedNames = state.coreLiberalCourses
    .filter((course) => course.area === newArea)
    .map((course) => course.name);
  const selectableNames = getSelectableCourseNames(getCoreCourseNames(state.admissionYear, newArea), addedNames);

  // 영역을 바꾼다. 입력 방식은 매번 "직접 입력"으로 되돌린다.
  function changeArea(areaName) {
    setNewArea(areaName);
    setInputMode("direct");
  }

  // 직접 입력한 과목을 목록에 추가한다.
  function addTypedCourse() {
    const course = { area: newArea, name: newName.trim(), credits: newCredits };
    onChange({ coreLiberalCourses: [...state.coreLiberalCourses, course] });
    setNewName("");
  }

  // 모달에서 고른 과목을 목록에 추가한다. (중핵교양 과목은 모두 3학점)
  function addSelectedCourse(courseName) {
    const course = { area: newArea, name: courseName, credits: CORE_COURSE_CREDITS };
    onChange({ coreLiberalCourses: [...state.coreLiberalCourses, course] });
  }

  // 입력한 과목을 목록에서 뺀다. (index는 state.coreLiberalCourses 안에서의 위치)
  function removeCourse(index) {
    onChange({ coreLiberalCourses: state.coreLiberalCourses.filter((_, i) => i !== index) });
  }

  // 학점 칸의 +/- 버튼. 1~9학점 범위를 벗어나지 않게 한다.
  function changeNewCredits(amount) {
    setNewCredits((current) => Math.min(MAX_CREDITS, Math.max(MIN_CREDITS, current + amount)));
  }

  // 학점이 영역 기준에 비해 남는 만큼 (아무 영역에서나 채울 수 있는 학점)
  const minCreditsSum = areas.reduce((sum, area) => sum + area.minCredits, 0);
  const freeCredits = requiredCredits - minCreditsSum;

  return (
    <RequirementPage title={requirement.title} completed={requirement.completed} onBack={onBack}>
      <AllConfirmedCheck
        label="중핵교양 요건을 모두 만족하였습니다."
        checked={state.coreLiberalAllConfirmed}
        onChange={(checked) => onChange({ coreLiberalAllConfirmed: checked })}
      />

      {/* ② 과목 추가: 맨 위에 두어서, 과목을 추가해도 입력 칸이 화면 아래로 밀려나지 않는다 */}
      <section className="card">
        <div className="section-head">
          <h2>이수한 과목 추가</h2>
          <span className="status-chip">{earnedCredits} / {requiredCredits}학점</span>
        </div>

        <div className="add-form">
          <div>
            <p className="field-label">영역</p>
            {/* 영역이 몇 개 안 되므로 목록 대신 버튼으로 고른다 */}
            <div className="chip-group">
              {areas.map((area) => (
                <label key={area.name} className={`chip ${newArea === area.name ? "selected" : ""}`}>
                  <input
                    type="radio"
                    name="core-area"
                    checked={newArea === area.name}
                    onChange={() => changeArea(area.name)}
                  />
                  {area.name}
                </label>
              ))}
            </div>
          </div>

          <div>
            <p className="field-label">입력 방식</p>
            <div className="chip-group">
              {INPUT_MODES.map((mode) => (
                // "과목 선택"을 누르면 바로 선택 창(모달)이 뜬다. 이미 선택된 상태에서 다시 눌러도 열린다.
                // (라디오는 이미 선택된 항목을 다시 눌러도 change 이벤트가 없어서, 클릭으로 열도록 했다)
                // 클릭은 label이 아니라 라디오에서 받는다. label에서 받으면 라디오가 포커스를 받기 전에 창이 떠서,
                // 창을 닫았을 때 돌아갈 곳이 없어진다.
                <label key={mode.value} className={`chip ${inputMode === mode.value ? "selected" : ""}`}>
                  <input
                    type="radio"
                    name="core-input-mode"
                    checked={inputMode === mode.value}
                    onChange={() => setInputMode(mode.value)}
                    onClick={(event) => {
                      if (mode.value !== "select") return;
                      event.currentTarget.focus(); // 일부 브라우저는 클릭만으로 라디오에 포커스를 주지 않는다
                      setIsCoursePickerOpen(true);
                    }}
                  />
                  {mode.label}
                </label>
              ))}
            </div>
          </div>

          {isSelectMode ? (
            // 과목 선택 방식: 과목을 고르고 추가하는 것은 모달 창 안에서 모두 한다. 여기에는 다시 여는 방법만 안내한다.
            <p className="help">과목을 더 넣으려면 "과목 선택"을 다시 눌러 주세요.</p>
          ) : (
            <>
              <div>
                <p className="field-label">과목명 <span className="meta">(선택)</span></p>
                <input
                  className="input full"
                  placeholder="예: 철학의 이해"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                />
              </div>

              <div className="add-form-row">
                <div>
                  <p className="field-label">학점</p>
                  <div className="stepper">
                    <button type="button" aria-label="학점 줄이기" onClick={() => changeNewCredits(-1)} disabled={newCredits <= MIN_CREDITS}>
                      <Icon name="minus" />
                    </button>
                    <span>{newCredits}</span>
                    <button type="button" aria-label="학점 늘리기" onClick={() => changeNewCredits(1)} disabled={newCredits >= MAX_CREDITS}>
                      <Icon name="plus" />
                    </button>
                  </div>
                </div>
                <button className="button primary add-button" onClick={addTypedCourse}>
                  <Icon name="plus" />
                  추가
                </button>
              </div>
            </>
          )}
        </div>

        {/* 과목 선택 모달: 목록에서 과목을 눌러 표시하고, 하단의 [추가]를 누르면 추가되며 창이 닫힌다 */}
        {isCoursePickerOpen && (
          <PickerModal
            title={`${state.admissionYear}학번 ${newArea} 과목 선택`}
            options={selectableNames.map((name) => ({ value: name, label: name }))}
            onSelect={addSelectedCourse}
            onClose={() => setIsCoursePickerOpen(false)}
            searchable
            hint={'목록에 없는 과목은 "직접 입력"으로 넣어 주세요.'}
            emptyText="이 영역에서 선택할 수 있는 과목이 없어요. 직접 입력을 사용해 주세요."
            confirmLabel="추가"
            className="modal-pink"
          />
        )}

        <p className="help">
          영역마다 최소 학점 이상 이수하고, 전체 {requiredCredits}학점을 채워야 해요.
          {freeCredits > 0 && ` 영역별 최소 학점 외에 남는 ${freeCredits}학점은 어느 영역에서든 채워도 됩니다.`}
        </p>
      </section>

      {/* ③ 영역별 현황 */}
      {areas.map((area) => (
        <section key={area.name} className={`card ${area.completed ? "area-done" : "area-todo"}`}>
          <div className="section-head">
            <h2>{area.name}</h2>
            {/* 채웠으면 "✓ 충족", 부족하면 "N학점 부족"으로 한눈에 구분한다 */}
            <span className={`status ${area.completed ? "done" : "todo"}`}>
              {area.completed ? "✓ 충족" : `${area.minCredits - area.earned}학점 부족`} · {area.earned} / {area.minCredits}학점
            </span>
          </div>
          {area.note && <p className="help">{area.note}</p>}

          {/* 담은 과목이 없으면 목록을 만들지 않아, 박스가 제목줄만 남는다 */}
          {state.coreLiberalCourses.some((course) => course.area === area.name) && (
            <ul className="edit-list">
              {state.coreLiberalCourses.map((course, index) =>
                course.area === area.name ? (
                  <li key={index} className="edit-row">
                    <span className="grow">{course.name || "(과목명 없음)"}</span>
                    <span className="meta">{course.credits}학점</span>
                    <button className="button small danger" onClick={() => removeCourse(index)}>삭제</button>
                  </li>
                ) : null,
              )}
            </ul>
          )}
        </section>
      ))}
    </RequirementPage>
  );
}
