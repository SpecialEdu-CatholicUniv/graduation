import { useState } from "react";
import { evaluateSubjectEducation, evaluateSpecialCurriculum } from "../logic/subjectEducation.js";
import { setSecondMajorCourseChecked } from "../logic/secondMajorCourses.js";
import Modal from "./Modal.jsx";
import Icon from "./Icon.jsx";

// 제2전공 화면의 과목 체크 영역: 교과교육영역 + 특수교육 교육과정영역. 해당하지 않는 영역은 보이지 않는다.
// - state, onChange: 학생 입력 상태와 변경 함수
export default function SecondMajorCourseAreas({ state, onChange }) {
  const subjectEducation = evaluateSubjectEducation(state);
  const curriculum = evaluateSpecialCurriculum(state);
  const [isHelpOpen, setIsHelpOpen] = useState(false); // 교과교육영역 ? 안내 창

  // 영역 제목 옆의 "체크한 수 / 전체" 표시
  function renderCount(area) {
    return (
      <span className={`status ${area.completed ? "done" : "todo"}`}>
        {area.items.length - area.missing.length} / {area.items.length}과목
      </span>
    );
  }

  return (
    <>
      {subjectEducation.items.length > 0 && (
        <section className="card">
          <div className="section-head">
            <h2>교과교육영역 {renderCount(subjectEducation)}</h2>
            <button type="button" className="pill icon-only" aria-label="교과교육영역 안내 보기" onClick={() => setIsHelpOpen(true)}>
              <Icon name="help" size={18} />
            </button>
          </div>
          {subjectEducation.items.map((item) => (
            <label key={item.key} className="check-row">
              <input
                type="checkbox"
                checked={item.checked}
                // 기본이수과목에도 있는 과목은 그쪽 체크도 함께 바뀐다
                onChange={(event) => onChange(setSecondMajorCourseChecked(state, { subjectKey: item.key }, event.target.checked))}
              />
              <span className="course-name">{item.name}</span>
              <span className="badge">필수</span>
              <span className="meta">{item.credits}학점</span>
            </label>
          ))}
        </section>
      )}

      {curriculum.items.length > 0 && (
        <section className="card">
          <h2>특수교육 교육과정영역 {renderCount(curriculum)}</h2>
          {curriculum.items.map((item) => (
            <label key={item.code} className="check-row">
              <input
                type="checkbox"
                checked={item.checked}
                onChange={(event) => onChange({ checkedCourses: { ...state.checkedCourses, [item.code]: event.target.checked } })}
              />
              <span className="course-name">{item.name}</span>
              <span className="badge">필수</span>
              <span className="meta">{item.credits}학점</span>
            </label>
          ))}
        </section>
      )}

      {isHelpOpen && (
        <Modal
          title="교과교육영역 안내"
          className="modal-pink"
          onClose={() => setIsHelpOpen(false)}
          footer={
            <button type="button" className="button primary" onClick={() => setIsHelpOpen(false)}>
              닫기
            </button>
          }
        >
          <p className="modal-help-text">교과교육론, 교과교재연구및지도법, 교과논술교육론 <strong>3과목(8학점 이상)</strong>을 이수해야 합니다.</p>
          <p className="modal-help-text">
            교과논술교육론은 <strong>학과 계열(인문·사회 / 이학·공학)</strong>에 맞춰 들어야 해요. 계열이 다르면 졸업이 어려울 수 있어요.
          </p>
          <p className="modal-help-text">
            막학기에 교직과의 허락을 받아 교차 수강했다면, 특수교육과 사무실에 이수구분을 "기타"에서 <strong>"전선2"</strong>로 바꿔 달라고 요청하세요.
          </p>
        </Modal>
      )}
    </>
  );
}
