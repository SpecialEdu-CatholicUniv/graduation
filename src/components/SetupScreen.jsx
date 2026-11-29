import { useState } from "react";
import { getAdmissionYears, getDefaultAdmissionYear, getLatestRuleYear } from "../rules/liberalArts.js";
import { tracks } from "../rules/requirements.js";
import PickerModal from "./PickerModal.jsx";

// 입학연도와 이수 유형을 고르는 첫 화면. (다시 고르려면 상단의 "처음으로"를 누른다)
// - onSubmit(year, trackId): "시작하기"를 눌렀을 때
export default function SetupScreen({ onSubmit }) {
  // 기본으로 "올해 - 3" 학번이 선택되어 있다. (4학년이 가장 많이 쓰기 때문)
  const [year, setYear] = useState(getDefaultAdmissionYear());
  const [trackId, setTrackId] = useState("first-major");
  const [isYearPickerOpen, setIsYearPickerOpen] = useState(false);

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
            onSelect={setYear}
            onClose={() => setIsYearPickerOpen(false)}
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
                onChange={() => setTrackId(track.id)}
              />
              <span className="option-title">{track.label}</span>
              <span className="option-sub">{track.certificate}</span>
              <span className="option-sub">{track.creditSummary}</span>
            </label>
          ))}
        </div>
      </section>

      <div className="button-row">
        <button className="button primary" disabled={year === null} onClick={() => onSubmit(year, trackId)}>
          시작하기
        </button>
      </div>

      {/* 교직을 이수하지 않는 일반 복수전공은 따로 유형이 없어서, 어떻게 쓰면 되는지 안내한다 */}
      <p className="help">
        교직을 이수하지 않는 일반 복수전공은 &quot;제1전공심화&quot;를 선택하세요. 제2전공 이수 요건은 해당 학과에 별도로 확인해야 해요.
      </p>
    </main>
  );
}
