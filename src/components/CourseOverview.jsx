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
            // 영역이 나뉘는 곳에는 구분선과 영역 제목을 넣는다
            groupByArea(section.items).map((group) => (
              <div key={group.title ?? section.id} className="overview-group">
                {group.title && <h4>{group.title}</h4>}
                <ul className="overview-list">
                  {group.items.map((item, index) => (
                    <li key={`${item.name}-${index}`}>
                      <span>{item.name}</span>
                      <span className="meta">{item.detail}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))
          )}
        </div>
      ))}
    </div>
  );
}
