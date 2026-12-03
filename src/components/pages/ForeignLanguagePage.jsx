import RequirementPage from "../RequirementPage.jsx";
import StatusLine from "../StatusLine.jsx";
import Icon from "../Icon.jsx";
import AllConfirmedCheck from "../AllConfirmedCheck.jsx";

const MAX_EXTRA_CREDITS = 18;

// 외국어 강의 이수 의무 화면 (2024학번부터).
// 교양·전공기초 과목 중 "외국어 강의 A형·B형"으로 지정된 과목을 일정 학점 이상 이수해야 하고,
// 이수하지 않으면 수료·졸업이 불가능하다. 편입생·외국인 학생은 면제이고, 해외에서 취득한 학점도 인정된다.
export default function ForeignLanguagePage({ requirement, state, onChange, onBack }) {
  const detail = requirement.detail;

  // 중핵교양 외의 외국어 강의 학점을 1학점씩 바꾼다. (0 ~ 18학점)
  function changeExtraCredits(amount) {
    const next = Math.min(MAX_EXTRA_CREDITS, Math.max(0, detail.extraCredits + amount));
    onChange({ foreignLanguageCredits: next });
  }

  return (
    <RequirementPage title={requirement.title} completed={requirement.completed} onBack={onBack}>
      <AllConfirmedCheck
        label="외국어 강의 이수 요건을 모두 만족하였습니다."
        checked={state.foreignLanguageAllConfirmed === true}
        onChange={(checked) => onChange({ foreignLanguageAllConfirmed: checked })}
        help="체크하면 아래 학점을 입력하지 않아도 이수한 것으로 봐요."
      />

      <section className="card">
        <h2>외국어 강의 이수 의무</h2>
        <p className="help">
          교양(기초·중핵·자유선택)과 전공기초 교과목 중 <strong>외국어 강의 A형·B형</strong>으로 지정된 과목을{" "}
          {detail.requiredCredits}학점 이상 이수해야 해요. 이수하지 않으면 <strong>수료와 졸업이 불가능</strong>합니다.
        </p>
        <div className="notice warn">
          ⚠ 외국어 강의로 인정되는 과목은 학교에서 정한 A·B형 과목만이에요. 어떤 과목이 해당하는지 꼭 확인하세요.
        </div>
        <StatusLine label="외국어 강의 이수 학점" value={detail.earnedCredits} target={detail.requiredCredits} unit="학점" />
      </section>

      <section className="card">
        <h2>이수한 학점</h2>

        {detail.countsCoreGlobal ? (
          <p className="result-line">
            중핵교양 글로벌·외국어에서 입력한 학점 {detail.coreGlobalCredits}학점은 자동으로 포함돼요
          </p>
        ) : (
          <p className="help">이 학번은 중핵교양 글로벌·외국어 학점을 따로 포함해 주지 않아요. 아래에 직접 입력하세요.</p>
        )}

        {detail.englishCourseCredits > 0 && (
          <p className="result-line">
            중핵교양에서 입력한 영어 강의(예: I-DESIGN(영어)) {detail.englishCourseCredits}학점도 자동으로 포함돼요
          </p>
        )}

        <p className="field-label" style={{ marginTop: 16 }}>그 외 외국어 강의 학점</p>
        <div className="stepper">
          <button type="button" aria-label="학점 줄이기" onClick={() => changeExtraCredits(-1)} disabled={detail.extraCredits <= 0}>
            <Icon name="minus" />
          </button>
          <span>{detail.extraCredits}</span>
          <button type="button" aria-label="학점 늘리기" onClick={() => changeExtraCredits(1)} disabled={detail.extraCredits >= MAX_EXTRA_CREDITS}>
            <Icon name="plus" />
          </button>
        </div>
        <p className="help">기초교양·자유선택교양·전공기초에서 이수한 외국어 강의(A·B형)의 학점 합계를 입력하세요.</p>
      </section>

      <section className="card">
        <label className="check-row">
          <input
            type="checkbox"
            checked={state.foreignLanguageExempt}
            onChange={(e) => onChange({ foreignLanguageExempt: e.target.checked })}
          />
          <span>면제 대상(편입생·외국인 학생)이거나, 해외 이수로 이미 충족했어요</span>
        </label>
        <p className="help">해외교환학생·어학연수·현장실습·인턴십 등으로 외국에서 취득한 교양·전공기초 학점도 인정돼요.</p>
      </section>
    </RequirementPage>
  );
}
