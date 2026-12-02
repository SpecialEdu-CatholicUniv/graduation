import { buildCourseOverview } from "../logic/overview.js";

// 체크한 과목을 영역별로 모아서 보여주는 내용.
// 화면에서는 "체크한 과목 한눈에 보기" 버튼을 누르면 뜨는 창 안에 들어가고, 인쇄할 때는 현황 화면 아래에 함께 출력된다. (Dashboard 참고)
// - state: 학생 입력 상태, result: evaluateGraduation 결과
export default function CourseOverview({ state, result }) {
  const sections = buildCourseOverview(state, result);

  return (
    <div className="overview-body">
      {sections.map((section) => (
        <div key={section.id} className="overview-section">
          <div className="overview-head">
            <h3>{section.title}</h3>
            {section.summary && <span className="meta">{section.summary}</span>}
          </div>

          {section.items.length === 0 ? (
            <p className="meta">체크한 내용이 없어요.</p>
          ) : (
            <ul className="overview-list">
              {section.items.map((item, index) => (
                <li key={`${item.name}-${index}`}>
                  <span>{item.name}</span>
                  <span className="meta">{item.detail}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      ))}
    </div>
  );
}
