import { getTrack } from "../logic/utils.js";
import {
  findSecondMajorDepartment,
  hasDepartmentChecklist,
  getBasicItems,
  getSelectableOptions,
  makeCourseKey,
  evaluateBasicItem,
  evaluateSecondMajorBasic,
  resolveDataYear,
  BASIC_COURSE_CREDITS,
} from "../logic/secondMajorCourses.js";
import { useState } from "react";
import StatusLine from "./StatusLine.jsx";
import Modal from "./Modal.jsx";
import Icon from "./Icon.jsx";
import CreditStepper from "./CreditStepper.jsx";
import SecondMajorCourseAreas from "./SecondMajorCourseAreas.jsx";
import { evaluateSpecialCurriculum } from "../logic/subjectEducation.js";

// 제2전공 학과를 고른 경우의 화면: 엑셀 기준 기본이수과목 체크리스트 + 총 이수학점 입력.
//  - 과목이 하나뿐인 항목은 체크박스 한 줄, "중 택N" 항목은 N개를 고르도록 묶어서 보여준다.
//  - 폐지된 과목은 체크할 수 없게 막고, 전부 폐지된 항목은 이수 요건에서 뺀다.
//  - 총 이수학점은 학과마다 달라서 "기준 학점"과 "이수한 학점"을 학생이 직접 입력한다.
function DepartmentChecklist({ state, onChange, track }) {
  const department = findSecondMajorDepartment(state.secondMajorDepartment);
  const items = getBasicItems(state.secondMajorDepartment, state.admissionYear);
  const basic = evaluateSecondMajorBasic(state);
  const curriculum = evaluateSpecialCurriculum(state);
  const checked = state.secondMajorChecked ?? {};
  const [isHelpOpen, setIsHelpOpen] = useState(false); // ? 안내 창

  // 과목 하나의 체크를 바꾼다.
  function toggleCourse(item, option, isChecked) {
    onChange({ secondMajorChecked: { ...checked, [makeCourseKey(item, option)]: isChecked } });
  }

  // 항목 하나를 그린다.
  function renderItem(item, itemIndex) {
    const result = evaluateBasicItem(item, checked);
    const selectable = getSelectableOptions(item);
    const isChoice = item.options.length > 1 || item.pickCount > 1;
    const noteText = item.notes.join(" · ");

    // 전부 폐지된 항목: 체크할 수 없고 요건에서도 빠진다.
    if (!result.required) {
      return (
        <li key={`${item.serialNumber}-${itemIndex}`} className="basic-item">
          <p className="basic-item-title">
            <span className="strike">{item.options.map((option) => option.name).join(" / ")}</span>
            <span className="badge">폐지</span>
          </p>
          <p className="help">폐지된 과목이라 이수 요건에서 제외돼요.{noteText && ` (${noteText})`}</p>
        </li>
      );
    }

    return (
      <li key={`${item.serialNumber}-${itemIndex}`} className="basic-item">
        {isChoice && (
          <p className="basic-item-title">
            {selectable.length}과목 중 {result.need}과목 선택 · {result.need * BASIC_COURSE_CREDITS}학점{result.mustTake && " · 필수"}
            <span className={`status ${result.satisfied ? "done" : "todo"}`}>
              {result.picked} / {result.need}
            </span>
          </p>
        )}
        {item.options.map((option, optionIndex) => (
          <label key={`${option.name}-${optionIndex}`} className={`check-row ${option.abolished ? "disabled" : ""}`}>
            <input
              type="checkbox"
              checked={!option.abolished && checked[makeCourseKey(item, option)] === true}
              disabled={option.abolished}
              onChange={(event) => toggleCourse(item, option, event.target.checked)}
            />
            <span className="course-name">
              <span className={option.abolished ? "strike" : ""}>{option.name}</span>
              {option.abolished && <span className="badge">폐지</span>}
              {option.replacement && <span className="badge">대체</span>}
            </span>
            {result.mustTake && item.options.length === 1 && <span className="badge">필수</span>}
            <span className="meta">{BASIC_COURSE_CREDITS}학점</span>
          </label>
        ))}
        {(noteText || item.changed) && (
          <p className="help">{[item.changed ? "과목 변경" : "", noteText].filter(Boolean).join(" · ")}</p>
        )}
        {selectable.length < item.options.length && <p className="help">폐지된 과목은 선택할 수 없어요.</p>}
      </li>
    );
  }

  return (
    <>
      <section className="card">
        <div className="section-head">
          <h2>
            제2전공 · {department.department}({department.isSecondarySubject ? `표시과목: ${department.subjectName}` : `이수 자격: ${department.certificate}`}){" "}
            <span className="accent-value">{resolveDataYear(state.admissionYear)}학번 기준</span>
          </h2>
          <button type="button" className="pill icon-only" aria-label="안내 보기" onClick={() => setIsHelpOpen(true)}>
            <Icon name="help" size={18} />
          </button>
        </div>
        <StatusLine label="기본이수 학점" value={basic.earnedCredits} target={basic.requiredCredits} unit="학점" />
        <StatusLine label="기본이수 과목" value={basic.earnedCourses} target={basic.requiredCourses} unit="과목" />
        {basic.missingRequired.length > 0 && <div className="notice warn">필수: {basic.missingRequired.join(", ")}</div>}

        {/* 학과 사무실에서 제2전공 졸업이 가능하다고 확인받았으면 체크한다. 체크하면 기본이수·학점 입력과 상관없이 인정한다. (교과교육·교육과정 과목 영역은 체크해야 한다) */}
        <label className="check-row">
          <input
            type="checkbox"
            checked={state.secondMajorConfirmed === true}
            onChange={(event) => onChange({ secondMajorConfirmed: event.target.checked })}
          />
          <span>제2전공 졸업 가능 여부를 학과 사무실에서 확인받았습니다.</span>
        </label>

        {/* 졸업시험 등 졸업요건 충족은 반드시 체크해야 이수 처리된다 (필수) */}
        <label className="check-row">
          <input
            type="checkbox"
            checked={state.secondMajorRequirementsMet === true}
            onChange={(event) => onChange({ secondMajorRequirementsMet: event.target.checked })}
          />
          <span>제2전공 졸업요건(졸업시험 등) 충족</span>
          <span className="badge">필수</span>
        </label>
      </section>

      {isHelpOpen && (
        <Modal
          title="제2전공 안내"
          className="modal-pink"
          onClose={() => setIsHelpOpen(false)}
          footer={
            <button type="button" className="button primary" onClick={() => setIsHelpOpen(false)}>
              닫기
            </button>
          }
        >
          {track.secondMajor.selfCheck && <p className="modal-help-text">{track.secondMajor.notice}</p>}
          <p className="modal-help-text">
            기본이수과목은 {basic.requiredCredits}학점({basic.requiredCourses}과목)을 만족해야 합니다. 한 과목은 {BASIC_COURSE_CREDITS}학점이고, 여러 과목 중 선택하는 항목은 정해진 수만큼만 학점으로 인정돼요.
          </p>
        </Modal>
      )}

      <section className="card">
        <h2>제2전공 총 이수학점</h2>
        <p className="help">기본이수과목 외에 총 이수학점은 학과마다 달라요. 학과에서 안내받은 기준을 입력하세요.</p>

        <CreditStepper
          label="제2전공 이수학점 기준"
          hint="(학과 확인)"
          value={state.secondMajorRequiredTotal}
          onChange={(value) => onChange({ secondMajorRequiredTotal: value })}
        />

        <CreditStepper
          label="내가 이수한 제2전공 학점"
          value={state.secondMajorCredits.total}
          onChange={(value) => onChange({ secondMajorCredits: { ...state.secondMajorCredits, total: value } })}
        />

        {/* 특수교육 교육과정영역에서 체크한 학점은 위에 입력한 학점에 자동으로 더한다 */}
        {curriculum.items.length > 0 && (
          <p className="help">
            교육과정영역 {curriculum.credits}학점을 더해 총 {state.secondMajorCredits.total + curriculum.credits}학점 (위에는 빼고 입력)
          </p>
        )}

        {state.secondMajorRequiredTotal === 0 && !state.secondMajorConfirmed && (
          <div className="notice warn">총 이수학점 기준을 입력해야 이수로 판정돼요.</div>
        )}
      </section>

      <SecondMajorCourseAreas state={state} onChange={onChange} />

      <section className="card">
        <h2>기본이수과목</h2>
        <ul className="basic-item-list">{items.map(renderItem)}</ul>
      </section>
    </>
  );
}

// 제2전공 입력 칸. 이수 유형에 따라 두 가지 방식으로 보여준다.
//  - 복수전공: 이수 기준이 학과마다 달라서, 학과에 확인한 뒤 "충족했어요"를 직접 체크한다.
//  - 부전공: 제2전공에서 이수한 학점(기본이수 / 전체)을 직접 입력한다.
// 두 방식 모두 교과교육·특수교육 교육과정 과목 영역(SecondMajorCourseAreas)을 함께 보여준다.
// - state, onChange: 학생 입력 상태와 변경 함수
export default function SecondMajorPanel({ state, onChange }) {
  const track = getTrack(state.trackId);
  const secondMajor = track.secondMajor;

  // 시작 화면에서 제2전공 학과를 골랐고 그 학번의 기본이수 기준이 있으면 체크리스트 화면을 보여준다.
  if (hasDepartmentChecklist(state)) {
    return <DepartmentChecklist state={state} onChange={onChange} track={track} />;
  }

  // 복수전공
  if (secondMajor.selfCheck) {
    return (
      <>
        <section className="card">
          <h2>제2전공 이수 확인</h2>
          <div className="notice info">{secondMajor.notice}</div>
          <label className="check-row">
            <input
              type="checkbox"
              checked={state.secondMajorConfirmed}
              onChange={(e) => onChange({ secondMajorConfirmed: e.target.checked })}
            />
            <span>제2전공 학과에 확인했고, 이수 기준을 충족했어요</span>
          </label>
        </section>
        <SecondMajorCourseAreas state={state} onChange={onChange} />
      </>
    );
  }

  // 부전공: 입력 항목과 필요 학점
  const fields = [
    { key: "basic", label: "기본이수과목 학점", required: secondMajor.basicCredits },
    { key: "total", label: "제2전공 전체 학점", required: secondMajor.credits },
  ];

  return (
    <>
      <section className="card">
        <h2>제2전공(부전공) 이수 학점</h2>
        <p className="help">제2전공 학과에서 이수한 학점을 입력하세요.</p>

        {fields.map((field) => (
          <label key={field.key} className="field">
            <span>
              {field.label} <span className="meta">({field.required}학점 이상)</span>
            </span>
            <input
              className="input"
              type="number"
              min="0"
              inputMode="numeric"
              value={state.secondMajorCredits[field.key]}
              onChange={(e) =>
                onChange({ secondMajorCredits: { ...state.secondMajorCredits, [field.key]: Math.max(0, Number(e.target.value) || 0) } })
              }
            />
          </label>
        ))}
        <p className="help">전체 학점에는 아래 교육과정영역을 빼고 입력하세요. 체크하면 자동으로 더해요.</p>
      </section>
      <SecondMajorCourseAreas state={state} onChange={onChange} />
    </>
  );
}
