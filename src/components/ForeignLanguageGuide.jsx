// 외국어 강의 이수 의무 안내 내용. (외국어 화면의 ? 창에서 보여준다)
// 두 기준을 각각 "제목줄 + 항목" 박스로 나눠, 항목 이름만 훑어도 찾을 수 있게 한다.
const SECTIONS = [
  {
    title: "① 특수교육과 최소이수학점",
    rows: [
      ["기준", <><strong>6학점</strong>을 졸업 시까지 반드시 이수</>],
      ["인정 교과목", "교양 외국어강의 이수의무에서 인정하는 교과목, 전공교과목 중 외국어 강의로 개설된 경우"],
      ["추가 확인", "소속 학과(부, 전공) 졸업기준도 함께 충족해야 해요"],
    ],
  },
  {
    title: "② 교양부분 이수의무",
    rows: [
      ["기준", <>교양(기초교양필수, 중핵교양필수, 자유선택교양) 및 전공기초 중 <strong>5학점 이상</strong></>],
      ["인정 교과목", "교양 및 전공기초 중 외국어 강의 A형·B형으로 지정된 교과목"],
      ["면제", "편입생, 외국인 학생"],
      ["해외 이수", "해외교환학생·어학연수·현장실습·인턴십 등으로 외국에서 취득한 교양 및 전공기초 학점 인정"],
      ["미이수 시", <strong>수료 및 졸업 불가</strong>],
    ],
  },
];

export default function ForeignLanguageGuide() {
  return (
    <div className="report-list">
      {SECTIONS.map((section) => (
        <section key={section.title} className="card panel">
          <div className="panel-head">
            <h3>{section.title}</h3>
          </div>
          <dl className="guide-rows">
            {section.rows.map(([name, text]) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{text}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  );
}
