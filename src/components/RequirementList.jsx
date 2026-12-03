import { getProgressRatio, listProgressItems } from "../logic/requirementProgress.js";
import { summarizeRequirement } from "../logic/summary.js";
import Icon from "./Icon.jsx";

// 목록을 나누는 묶음. 요건 id 순서는 판정 결과의 순서를 그대로 따른다.
const GROUPS = [
  { title: "학점", ids: ["totalCredits"] },
  { title: "교양", ids: ["basicLiberal", "coreLiberal", "foreignLanguage"] },
  { title: "전공", ids: ["majorBasic", "subjectArea", "secondMajor", "specialEducation"] },
  { title: "교직 · 인증", ids: ["teaching", "certification"] },
];

// 현황 화면의 요건 목록. 묶음별 카드 안에 요건 한 줄씩을 보여준다.
// - requirements: 판정 결과의 요건 목록
// - availablePageIds: 눌러서 들어갈 수 있는 요건 id 목록
// - onOpen(id): 요건을 눌렀을 때
export default function RequirementList({ requirements, availablePageIds, onOpen }) {
  return GROUPS.map((group) => {
    const members = requirements.filter((requirement) => group.ids.includes(requirement.id));
    if (members.length === 0) return null;
    const doneCount = members.filter((requirement) => requirement.completed).length;

    return (
      <section key={group.title} className="requirement-group">
        <div className="group-head">
          <h2>{group.title}</h2>
          <span>{doneCount} / {members.length}</span>
        </div>
        <ul className="requirement-list card">
          {members.map((requirement) => (
            <RequirementRow
              key={requirement.id}
              requirement={requirement}
              isAvailable={availablePageIds.includes(requirement.id)}
              onOpen={onOpen}
            />
          ))}
        </ul>
      </section>
    );
  });
}

// 요건 한 줄: 둥근 진행 표시 + 이름 + 진행 항목. 누르면 체크 화면으로 이동한다.
function RequirementRow({ requirement, isAvailable, onOpen }) {
  const items = listProgressItems(requirement);

  return (
    <li>
      <button className="requirement-item" disabled={!isAvailable} onClick={() => onOpen(requirement.id)}>
        <ProgressRing ratio={getProgressRatio(requirement)} completed={requirement.completed} />
        <span className="requirement-text">
          <span className="requirement-title">
            {requirement.title}
            {/* 진행 표시는 그림이라서, 화면을 읽어주는 도구에는 이수 여부를 글로 알린다 */}
            <span className="sr-only">{requirement.completed ? " 이수" : " 미이수"}</span>
          </span>
          {isAvailable && items.length > 0 ? (
            <span className="requirement-facts">
              {items.map((item) => (
                <Fact key={item.label} item={item} />
              ))}
            </span>
          ) : (
            <span className="requirement-summary">{isAvailable ? summarizeRequirement(requirement) : "준비 중"}</span>
          )}
        </span>
        {isAvailable && <span className="chevron" aria-hidden="true">›</span>}
      </button>
    </li>
  );
}

// 진행 항목 하나. 숫자 항목은 "라벨 값/목표", 체크 항목은 표시(✓ 또는 빈 동그라미)와 라벨.
function Fact({ item }) {
  if ("done" in item) {
    return (
      <span className={`fact ${item.done ? "done" : ""}`}>
        <span className="fact-mark" aria-hidden="true">{item.done && <Icon name="check" size={10} />}</span>
        {item.label}
        <span className="sr-only">{item.done ? " 확인함" : " 확인 전"}</span>
      </span>
    );
  }

  return (
    <span className={`fact ${item.value >= item.target ? "done" : ""}`}>
      {item.label}
      {/* 값과 목표는 한 덩어리로 붙여 둔다 */}
      <span><strong>{item.value}</strong>/{item.target}{item.unit}</span>
    </span>
  );
}

// 요건의 둥근 진행 표시. 채운 만큼 분홍 호가 그려지고, 이수하면 초록 원에 체크가 나타난다.
function ProgressRing({ ratio, completed }) {
  if (completed) {
    return (
      <span className="ring completed" aria-hidden="true">
        <Icon name="check" size={18} />
      </span>
    );
  }

  return (
    <span className="ring" aria-hidden="true">
      <svg viewBox="0 0 36 36">
        <circle className="ring-track" cx="18" cy="18" r="15.5" />
        {/* pathLength를 100으로 두어, 비율을 그대로 점선 길이로 쓴다 */}
        {ratio > 0 && <circle className="ring-value" cx="18" cy="18" r="15.5" pathLength="100" strokeDasharray={`${ratio * 100} 100`} />}
      </svg>
    </span>
  );
}
