import Modal from "./Modal.jsx";
import ModalMessage, { plainText } from "./ModalMessage.jsx";

// 알려주기만 하는 창: 문장 하나와 "확인" 버튼.
// - message: 문장 (\n으로 줄을 나누고, 강조할 말은 **로 감싼다)
// - onClose: 창을 닫을 때. 창은 부모가 없앤다.
export default function NoticeModal({ message, onClose }) {
  return (
    <Modal
      title={plainText(message)}
      showHeader={false}
      className="modal-pink"
      onClose={onClose}
      footer={
        <button type="button" className="button primary" onClick={onClose}>
          확인
        </button>
      }
    >
      <ModalMessage text={message} />
    </Modal>
  );
}
