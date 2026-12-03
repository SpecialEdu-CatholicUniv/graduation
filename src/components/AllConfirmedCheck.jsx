import ConfirmCheckbox from "./ConfirmCheckbox.jsx";

// "요건을 모두 만족하였습니다" 체크 카드. (기초교양·중핵교양 화면 맨 위에서 사용)
// 체크하면 아래에서 하나씩 입력하지 않아도 그 요건을 이수한 것으로 본다. 체크할 때는 한 번 더 되묻는다.
// - label: 체크 문구, checked: 체크 여부, onChange(checked): 바뀔 때, help: 카드 아래 설명
export default function AllConfirmedCheck({ label, checked, onChange, help = "체크하면 아래 과목을 하나씩 입력하지 않아도 이수한 것으로 봐요." }) {
  return (
    <section className="card confirm-card">
      <h2>한 번에 확인</h2>
      <label className="check-row">
        <ConfirmCheckbox checked={checked} onChange={onChange} question="요건을 **모두 만족**한 것이 확실한가요?" />
        <span><strong>{label}</strong></span>
      </label>
      <p className="help">{help}</p>
    </section>
  );
}
