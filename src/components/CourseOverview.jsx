import { buildCourseOverview } from "../logic/overview.js";

// 같은 영역(group)으로 이어진 항목끼리 묶는다. 영역이 없는 항목은 제목 없는 묶음이 된다.
function groupByArea(items) {
  return items.reduce((groups, item) => {
    const last = groups[groups.length - 1];
    if (last && last.title === item.group) last.items.push(item);
    else groups.push({ title: item.group, items: [item] });
    return groups;
  }, []);
}

// 체크한 과목을 영역별로 모아서 보여주는 내용.
// 화면에서는 "체크한 과목 한눈에 보기" 버튼을 누르면 뜨는 창 안에 들어가고, 인쇄할 때는 현황 화면 아래에 함께 출력된다. (Dashboard 참고)
// - state: 학생 입력 상태, result: evaluateGraduation 결과
export default function CourseOverview({ state, result }) {
  const sections = buildCourseOverview(state, result);

  return (
    <div className="report-list">
      {sections.map((section) => {
        const isEmpty = section.items.length === 0;

        // 영역마다 한 박스. 체크한 것이 없는 영역은 제목줄만 남겨 짧게 보여준다.
        return (
          <section key={section.id} className={`card panel ${isEmpty ? "report-empty" : ""}`}>
            <div className="panel-head">
              <h3>{section.title}</h3>
              <span>{isEmpty ? "체크 없음" : section.summary}</span>
            </div>

            {/* 영역이 나뉘는 곳에는 영역 제목 띠를 넣는다 */}
            {groupByArea(section.items).map((group) => (
              <div key={group.title ?? section.id}>
                {group.title && <h4 className="report-group">{group.title}</h4>}
                <ul className="report-rows">
                  {group.items.map((item, index) => (
                    <li key={`${item.name}-${index}`} className="report-row">
                      <span>{item.name}</span>
                      <span className="report-detail">{item.detail}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </section>
        );
      })}
    </div>
  );
}
