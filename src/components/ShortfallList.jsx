import { splitShortfall } from "../logic/summary.js";

// 아직 이수하지 못한 요건마다 "제목줄 + 부족한 내용" 박스를 보여준다. ("아직 남은 일" 화면과 인쇄 화면에서 함께 쓴다)
// - items: [{ id, title, lines }] (lines: describeShortfalls의 문장 목록)
export default function ShortfallList({ items }) {
  return (
    <div className="report-list">
      {items.map((item) => (
        <section key={item.id} className="card panel">
          <div className="panel-head">
            <h3>{item.title}</h3>
          </div>
          {item.lines.length > 0 && (
            <ul className="report-rows">
              {item.lines.map((line) => (
                <ShortfallRow key={line} line={line} />
              ))}
            </ul>
          )}
        </section>
      ))}
    </div>
  );
}

// 부족한 내용 한 줄. 모자란 양은 오른쪽에 굵게, 남은 과목은 하나씩 칸으로 나눠 보여준다.
function ShortfallRow({ line }) {
  const { label, amount, courses, text } = splitShortfall(line);

  if (courses) {
    return (
      <li className="report-courses">
        <span className="report-label">{label}</span>
        <ul>
          {courses.map((course) => (
            <li key={course}>{course}</li>
          ))}
        </ul>
      </li>
    );
  }

  if (amount) {
    return (
      <li className="report-row">
        <span>{label}</span>
        <span className="report-amount">{amount} 부족</span>
      </li>
    );
  }

  return <li>{text}</li>;
}
