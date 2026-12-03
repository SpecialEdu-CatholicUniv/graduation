import { useEffect, useState } from "react";
import Icon from "./Icon.jsx";
import Modal from "./Modal.jsx";
import ModalMessage, { plainText } from "./ModalMessage.jsx";

// 최소값보다 낮게 입력했을 때의 안내 창이 떠 있는 시간
const WARNING_MS = 2000;

// 학점 입력 한 줄: [라벨 ........ [-] [입력칸] [+]]
// 입력칸 옆의 -, + 버튼(아이콘)으로 값을 1씩 바꾼다. (브라우저 기본 위아래 화살표는 CSS로 숨긴다)
// 입력칸에 직접 숫자를 적을 수도 있고, 0은 빈 칸으로 보여준다.
// - label: 입력 이름, hint: 라벨 옆의 작은 안내 (선택)
// - value: 현재 값(정수), onChange(newValue): 값이 바뀔 때
// - max: 올릴 수 있는 최대값 (기본 200)
// - min: 입력할 수 있는 최소값 (기본 0). 이보다 낮게 입력하면 반영하지 않고 belowMinMessage를 2초 동안 창으로 알려준다.
export default function CreditStepper({ label, hint = "", value, onChange, min = 0, belowMinMessage = "", max = 200 }) {
  // 최소값보다 낮아서 아직 반영하지 않은 입력 글자. "45"를 치는 도중의 "4"를 바로 경고하지 않으려고 잠시 담아 둔다.
  const [draft, setDraft] = useState(null);
  const [isWarningOpen, setIsWarningOpen] = useState(false);

  useEffect(() => {
    if (!isWarningOpen) return undefined;
    const timer = setTimeout(() => setIsWarningOpen(false), WARNING_MS);
    return () => clearTimeout(timer);
  }, [isWarningOpen]);

  // 입력된 글자를 0 이상 max 이하의 정수로 바꾼다. (비었거나 숫자가 아니면 0)
  function toCredits(text) {
    return Math.min(max, Math.max(0, Math.floor(Number(text)) || 0));
  }

  // -, + 버튼: 최소값보다 낮아지면 안내만 한다.
  function step(amount) {
    const next = toCredits(value + amount);
    if (next < min) setIsWarningOpen(true);
    else onChange(next);
  }

  // 직접 입력: 최소값 이상이면 바로 반영한다.
  function type(text) {
    const next = toCredits(text);
    if (next < min) {
      setDraft(text);
      return;
    }
    setDraft(null);
    onChange(next);
  }

  // 입력을 마쳤는데(다른 곳을 누르거나 Enter) 최소값보다 낮으면, 원래 값으로 되돌리고 안내한다.
  function finishTyping() {
    if (draft === null) return;
    setDraft(null);
    setIsWarningOpen(true);
  }

  return (
    <div className="stepper-field">
      <span className="stepper-label">
        {label} {hint && <span className="meta">{hint}</span>}
      </span>

      <div className="stepper">
        <button type="button" aria-label={`${label} 1 줄이기`} onClick={() => step(-1)} disabled={value <= 0}>
          <Icon name="minus" />
        </button>
        <input
          className="stepper-input"
          type="number"
          min="0"
          max={max}
          inputMode="numeric"
          aria-label={label}
          placeholder="0"
          value={draft ?? (value || "")}
          onChange={(event) => type(event.target.value)}
          onBlur={finishTyping}
          onKeyDown={(event) => event.key === "Enter" && finishTyping()}
        />
        <button type="button" aria-label={`${label} 1 늘리기`} onClick={() => step(1)} disabled={value >= max}>
          <Icon name="plus" />
        </button>
      </div>

      {isWarningOpen && (
        <Modal title={plainText(belowMinMessage)} showHeader={false} className="modal-pink" onClose={() => setIsWarningOpen(false)}>
          <ModalMessage text={belowMinMessage} />
        </Modal>
      )}
    </div>
  );
}
