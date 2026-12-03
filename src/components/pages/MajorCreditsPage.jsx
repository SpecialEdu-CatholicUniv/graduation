import RequirementPage from "../RequirementPage.jsx";
import DuplicationNotice from "../DuplicationNotice.jsx";
import StatusLine from "../StatusLine.jsx";

// 요건 7: 특수교육 + 직업교육 학점 화면. (직업교육 유형에만 있다)
// 입력할 것은 없고, 앞에서 체크한 과목으로 "성적표에 쌓이는 학점"이 어떻게 계산되는지 보여준다.
// 중복 인정 과목은 두 요건에 모두 들어가지만 성적표에는 한 번만 쌓이므로 그만큼 빼서 계산한다.
export default function MajorCreditsPage({ requirement, result, onBack }) {
  const { transcriptCredits, requiredCredits, duplicatedCredits } = requirement.detail;

  const findRequirement = (id) => result.requirements.find((item) => item.id === id);
  const specialCredits = findRequirement("specialEducation").detail.totalCredits;
  const jobCredits = findRequirement("subjectArea").detail.totalCredits;

  return (
    <RequirementPage title={requirement.title} completed={requirement.completed} onBack={onBack}>
      <section className="card">
        <h2>성적표 기준 학점 계산</h2>

        <ul className="plain-list calc">
          <li><span>특수교육</span><span>{specialCredits}학점</span></li>
          <li><span>+ 직업교육</span><span>{jobCredits}학점</span></li>
          <li><span>− 중복 인정</span><span>{duplicatedCredits}학점</span></li>
          <li className="total"><span>= 성적표 기준 전공 학점</span><span>{transcriptCredits}학점</span></li>
        </ul>

        <StatusLine label="필요한 학점" value={transcriptCredits} target={requiredCredits} unit="학점" />
        <p className="help">
          특수교육과 직업교육에서 한 과목이 양쪽에 인정되어도 성적표에는 한 번만 쌓여서, 두 영역을 합친 학점보다 적게 계산돼요.
        </p>
      </section>

      <DuplicationNotice duplication={result.duplication} />
    </RequirementPage>
  );
}
