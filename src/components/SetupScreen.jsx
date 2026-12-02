import { useState } from "react";
import { getAdmissionYears, getDefaultAdmissionYear, getLatestRuleYear } from "../rules/liberalArts.js";
import { tracks } from "../rules/requirements.js";
import { getTrack } from "../logic/utils.js";
import PickerModal from "./PickerModal.jsx";
import {
  resolveDataYear,
  listSecondMajorDepartments,
  findSecondMajorDepartment,
  describeDepartmentSetting,
} from "../logic/secondMajorCourses.js";

// 입학연도와 이수 유형을 고르는 첫 화면. (다시 고르려면 상단의 "처음으로"를 누른다)
// 부전공·복수전공을 고르면 제2전공 학과를 고르는 창이 뜨고, 고른 뒤 "표시과목을 ~로 설정합니다." 안내가 나온다.
// - onSubmit(year, trackId, departmentId): "시작하기"를 눌렀을 때. departmentId는 제2전공 학과 id (고르지 않았으면 null)
// - keptYear: "처음으로"로 돌아왔을 때 남겨 둔 입학연도 (없으면 null)
export default function SetupScreen({ onSubmit, keptYear = null }) {
  // 남겨 둔 입학연도가 있으면 그 학번을, 없으면 기본으로 "올해 - 3" 학번을 선택해 둔다. (4학년이 가장 많이 쓰기 때문)
  const [year, setYear] = useState(keptYear ?? getDefaultAdmissionYear());
  const [trackId, setTrackId] = useState("first-major");
  // 화면에 들어오자마자 입학연도 선택 창을 띄운다. 단, "처음으로"로 돌아와 입학연도가 이미 있으면 띄우지 않는다.
  const [isYearPickerOpen, setIsYearPickerOpen] = useState(keptYear === null);

  // 제2전공 학과 선택 (부전공·복수전공일 때만 쓴다)
  const [departmentId, setDepartmentId] = useState(null);
  const [isDepartmentPickerOpen, setIsDepartmentPickerOpen] = useState(false);

  const hasSecondMajor = getTrack(trackId).secondMajor !== null;

  // 이 학번에 쓸 엑셀 기준이 있는지. 기준이 없는 오래된 학번이면 학과 선택 없이 기존 방식(직접 확인)으로 진행한다.
  const hasDepartmentData = year !== null && resolveDataYear(year) !== null;
  const departments = year === null ? [] : listSecondMajorDepartments(year);
  const selectedDepartment = departmentId === null ? null : findSecondMajorDepartment(departmentId);

  // 학번을 바꿨을 때 이미 고른 학과가 그 학번에는 폐지되어 있으면 선택을 지운다.
  function handleYearSelect(newYear) {
    setYear(newYear);
    if (departmentId !== null && !listSecondMajorDepartments(newYear).some((department) => department.id === departmentId)) {
      setDepartmentId(null);
    }
  }

  // 이수 유형 버튼을 눌렀을 때: 부전공·복수전공이면 학과 선택 창을 띄운다.
  //  - 라디오 버튼은 이미 선택된 버튼을 다시 눌러도 onChange가 오지 않으므로, 누를 때마다 호출되는 onClick에 연결해서 쓴다.
  //  - 이미 선택된 유형을 다시 누르면 학과를 다시 고를 수 있게 항상 창을 띄운다. (창을 그냥 닫았을 때 다시 열기 위해서)
  //  - 다른 유형으로 바꿀 때는 이미 학과를 골랐다면 다시 묻지 않는다.
  // 제1전공심화로 바꾸면 고른 학과는 지운다.
  function handleTrackSelect(newTrackId) {
    const isSameTrack = newTrackId === trackId;
    setTrackId(newTrackId);
    if (getTrack(newTrackId).secondMajor === null) {
      setDepartmentId(null);
      return;
    }
    if ((departmentId === null || isSameTrack) && year !== null && resolveDataYear(year) !== null) setIsDepartmentPickerOpen(true);
  }

  // 시작하기는 제2전공 유형이면 학과를 고른 뒤에만 누를 수 있다. (학번 기준이 없는 경우는 예외)
  const canStart = year !== null && (!hasSecondMajor || !hasDepartmentData || selectedDepartment !== null);

  // 학과 선택 창 위에 보여줄 안내. 복수전공이면 교직을 이수하지 않는 일반 복수전공의 이수 유형 안내를 덧붙인다.
  const isDoubleMajor = getTrack(trackId).secondMajor?.selfCheck === true;
  const departmentPickerHint =
    `${resolveDataYear(year)}학번 기준 · 교직과정이 폐지된 학과는 목록에 나오지 않아요` +
    (isDoubleMajor ? '\n교직을 이수하지 않는 일반 복수전공은 "제1전공심화"를 선택하세요. 제2전공 이수 요건은 해당 학과에 별도로 확인해야 해요.' : "");

  return (
    <main className="screen">
      <header className="screen-header">
        <p className="eyebrow">가톨릭대학교 특수교육과</p>
        <h1>졸업사정 자가체크</h1>
        <p className="lead">
          입학연도와 이수 유형을 고르면, 졸업 요건을 하나씩 체크해 볼 수 있어요.
          입력한 내용은 이 브라우저에 자동으로 저장됩니다.
        </p>
      </header>

      <section className="card">
        {/* 학번이 해마다 늘어나므로 목록 대신 버튼을 누르면 뜨는 선택 창(모달)에서 고른다.
            고르기 전에는 "입학연도 선택", 고른 뒤에는 고른 연도를 강조해서 보여주고 버튼은 "입학연도 재설정"이 된다. */}
        <div className="section-head">
          <h2>
            1. 입학연도 {year !== null && <span className="accent-value">{year}</span>}
          </h2>
          <button type="button" className="pill" onClick={() => setIsYearPickerOpen(true)}>
            {year === null ? "입학연도 선택" : "입학연도 재설정"}
          </button>
        </div>

        {isYearPickerOpen && (
          <PickerModal
            title="입학연도 선택"
            value={year ?? ""}
            options={getAdmissionYears().map((admissionYear) => ({ value: admissionYear, label: `${admissionYear}학번` }))}
            onSelect={handleYearSelect}
            onClose={() => setIsYearPickerOpen(false)}
            className="modal-pink"
          />
        )}

        {/* 기준이 아직 등록되지 않은 새 학번이면 가장 최근 기준을 쓴다는 것을 알려준다 */}
        {year !== null && year > getLatestRuleYear() && (
          <p className="help">
            아직 {year}학번 기준이 등록되지 않아, 가장 최근({getLatestRuleYear()}학번) 기준으로 확인합니다.
          </p>
        )}
      </section>

      <section className="card">
        <h2>2. 이수 유형</h2>
        <p className="help">교직과정을 어떤 방식으로 이수하는지 골라 주세요.</p>
        <div className="option-list">
          {tracks.map((track) => (
            <label key={track.id} className={`option ${trackId === track.id ? "selected" : ""}`}>
              <input
                type="radio"
                name="track"
                checked={trackId === track.id}
                onClick={() => handleTrackSelect(track.id)}
                onChange={() => {}} /* 선택은 onClick에서 처리한다 (같은 버튼을 다시 눌러도 동작하게) */
              />
              <span className="option-title">{track.label}</span>
              <span className="option-sub">{track.certificate}</span>
              <span className="option-sub">{track.creditSummary}</span>
            </label>
          ))}
        </div>
      </section>

      {/* 부전공·복수전공: 제2전공 학과를 고르면 표시과목(또는 이수 자격)을 어떻게 설정하는지 알려준다 */}
      {hasSecondMajor && (
        <section className="card">
          <div className="section-head">
            <h2>
              3. 제2전공 학과 {selectedDepartment && <span className="accent-value">{selectedDepartment.department}</span>}
            </h2>
            {hasDepartmentData && (
              <button type="button" className="pill" onClick={() => setIsDepartmentPickerOpen(true)}>
                {selectedDepartment ? "학과 재선택" : "학과 선택"}
              </button>
            )}
          </div>

          {!hasDepartmentData && (
            <p className="help">
              {year}학번은 제2전공 기본이수과목 기준표에 없어요. 이 경우 제2전공 이수 기준은 해당 학과에 직접 확인해 주세요.
            </p>
          )}
          {hasDepartmentData && !selectedDepartment && <p className="help">제2전공으로 이수하는 학과를 선택해 주세요.</p>}
          {selectedDepartment && <div className="notice info">{describeDepartmentSetting(selectedDepartment)}</div>}
        </section>
      )}

      {isDepartmentPickerOpen && (
        <PickerModal
          title="제2전공 학과 선택"
          value={departmentId ?? ""}
          options={departments.map((department) => ({
            value: department.id,
            label: department.isSecondarySubject ? `${department.department} (${department.subjectName})` : `${department.department} (${department.certificate})`,
          }))}
          onSelect={setDepartmentId}
          onClose={() => setIsDepartmentPickerOpen(false)}
          searchable
          className="modal-pink"
          searchPlaceholder="학과 이름으로 검색"
          hint={departmentPickerHint}
        />
      )}

      <div className="button-row">
        <button className="button primary" disabled={!canStart} onClick={() => onSubmit(year, trackId, selectedDepartment?.id ?? null)}>
          시작하기
        </button>
      </div>
    </main>
  );
}
