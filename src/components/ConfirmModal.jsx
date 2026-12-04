import Modal from "./Modal.jsx";
import ModalMessage, { plainText } from "./ModalMessage.jsx";

// 되묻는 창: 질문 한 문장과 "예" / "아니오" 버튼. 바깥 영역 클릭과 Esc 키는 "아니오"와 같다.
// - message: 질문 (\n으로 줄을 나누고, 강조할 말은 **로 감싼다), note: 덧붙이는 설명 (선택)
// - yesLabel, noLabel: 버튼 문구
// - onYes, onNo: 버튼을 눌렀을 때. 창은 부모가 없앤다.
// - children: 질문 아래에 함께 보여줄 내용 (선택)
export default function ConfirmModal({ message, note, yesLabel = "네, 확실합니다", noLabel = "아니오", onYes, onNo, children }) {
  return (
    <Modal
      title={plainText(message)}
      showHeader={false}
      className="modal-pink"
      onClose={onNo}
      footer={
        <>
          <button type="button" className="button primary" onClick={onYes}>
            {yesLabel}
          </button>
          <button type="button" className="button secondary" onClick={onNo}>
            {noLabel}
          </button>
        </>
      }
    >
      <ModalMessage text={message} note={note} />
      {children}
    </Modal>
  );
}
