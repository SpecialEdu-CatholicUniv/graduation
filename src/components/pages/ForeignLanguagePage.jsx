import { useState } from "react";
import RequirementPage from "../RequirementPage.jsx";
import ConfirmCheckbox from "../ConfirmCheckbox.jsx";
import Modal from "../Modal.jsx";
import StatusLine from "../StatusLine.jsx";
import ForeignLanguageGuide from "../ForeignLanguageGuide.jsx";
import Icon from "../Icon.jsx";

const MAX_EXTRA_CREDITS = 18;

// 외국어 강의 이수 의무 화면 (2024학번부터). 박스 하나에 두 기준 → 이수 학점 입력 → 예외 체크 순서로 보여준다.
// 두 기준(학과 최소이수학점, 교양·전공기초)을 모두 채워야 한다. 자세한 안내는 ? 버튼의 창(ForeignLanguageGuide)에 있다.
export default function ForeignLanguagePage({ requirement, state, onChange, onBack }) {
  const detail = requirement.detail;
  const autoCredits = detail.coreGlobalCredits + detail.englishCourseCredits; // 중핵교양 입력에서 자동으로 세는 학점
  // 학점 입력 줄: 저장 이름, 현재 값, 이름과 설명
  const inputs = [
    { key: "foreignLanguageCredits", value: detail.extraCredits, label: "그 외 교양·전공기초", note: "A·B형 (기초·자유선택교양, 전공기초)" },
    { key: "foreignLanguageMajorCredits", value: detail.majorCredits, label: "전공 외국어 강의", note: "학과 최소이수학점에만 반영" },
  ];
  const [isHelpOpen, setIsHelpOpen] = useState(false);

  // 입력한 학점을 1학점씩 바꾼다. (0 ~ 18학점)
  function changeCredits({ key, value }, amount) {
    onChange({ [key]: Math.min(MAX_EXTRA_CREDITS, Math.max(0, value + amount)) });
  }

  return (
    <RequirementPage title={requirement.title} completed={requirement.completed} onBack={onBack}>
      <section className="card">
        <div className="section-head">
          <h2>이수 학점</h2>
          <button type="button" className="pill icon-only" aria-label="외국어 강의 안내 보기" onClick={() => setIsHelpOpen(true)}>
            <Icon name="help" size={18} />
          </button>
        </div>

        {/* 채워야 하는 두 기준 */}
        <div className="foreign-goals">
          <StatusLine label="학과 외국어 강의 최소이수학점" value={detail.earnedCredits} target={detail.requiredCredits} unit="학점" />
          {detail.exempt ? (
            <div className="status-line">
              <span>교양·전공기초</span>
              <span className="status done">면제·해외 이수</span>
            </div>
          ) : (
            <StatusLine
              label={<>교양·전공기초<small>교양(기초교양필수, 중핵교양필수, 자유선택교양) 및 전공기초</small></>}
              value={detail.liberalCredits}
              target={detail.liberalRequired}
              unit="학점"
            />
          )}
        </div>

        <ul className="report-rows foreign-rows">
          <li className="report-row">
            <span>
              중핵교양 자동 반영
              <small>글로벌·외국어, (영어) 강의</small>
            </span>
            <strong>{autoCredits}학점</strong>
          </li>
          {inputs.map((input) => (
            <li key={input.key} className="report-row">
              <span>
                {input.label}
                <small>{input.note}</small>
              </span>
              <div className="stepper">
                <button type="button" aria-label={`${input.label} 학점 줄이기`} onClick={() => changeCredits(input, -1)} disabled={input.value <= 0}>
                  <Icon name="minus" />
                </button>
                <span>{input.value}</span>
                <button type="button" aria-label={`${input.label} 학점 늘리기`} onClick={() => changeCredits(input, 1)} disabled={input.value >= MAX_EXTRA_CREDITS}>
                  <Icon name="plus" />
                </button>
              </div>
            </li>
          ))}
        </ul>

        {/* 학점을 세지 않고 이수로 보는 경우 */}
        <div className="foreign-checks">
          <label className="check-row">
            <ConfirmCheckbox
              checked={state.foreignLanguageAllConfirmed === true}
              onChange={(checked) => onChange({ foreignLanguageAllConfirmed: checked })}
              question="요건을 **모두 만족**한 것이 확실한가요?"
            />
            <span>요건을 모두 만족했어요</span>
          </label>
          <label className="check-row">
            <input
              type="checkbox"
              checked={state.foreignLanguageExempt}
              onChange={(e) => onChange({ foreignLanguageExempt: e.target.checked })}
            />
            <span>교양부분은 면제(편입생·외국인)이거나 해외 이수로 충족했어요</span>
          </label>
        </div>
      </section>

      {isHelpOpen && (
        <Modal
          title="외국어 강의 안내"
          className="modal-pink modal-report"
          onClose={() => setIsHelpOpen(false)}
          footer={
            <button type="button" className="button primary" onClick={() => setIsHelpOpen(false)}>
              닫기
            </button>
          }
        >
          <ForeignLanguageGuide />
        </Modal>
      )}
    </RequirementPage>
  );
}
