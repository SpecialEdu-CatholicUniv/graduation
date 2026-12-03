// 안내·확인 창의 가운데 문장. 글은 보통 굵기로 보여주고, 강조할 말만 **이렇게** 감싸면 굵은 분홍색이 된다.
// - text: 문장 (\n으로 줄을 나눌 수 있다), note: 아래에 작게 덧붙이는 설명 (선택)
export default function ModalMessage({ text, note = "" }) {
  return (
    <p className="modal-message">
      {/* "**"로 나누면 홀수 번째 조각이 강조할 말이다 */}
      {text.split("**").map((part, index) => (index % 2 === 1 ? <strong key={index}>{part}</strong> : part))}
      {note && <span className="modal-note">{note}</span>}
    </p>
  );
}

// 강조 표시(**)를 뺀 글. 스크린리더가 읽는 창 이름에 쓴다.
export const plainText = (text) => text.replaceAll("**", "");
