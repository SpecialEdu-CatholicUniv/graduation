import Icon from "./Icon.jsx";

// 학점 입력 한 줄: [라벨 ........ [-] [입력칸] [+]]
// 입력칸 옆의 -, + 버튼(아이콘)으로 값을 1씩 바꾼다. (브라우저 기본 위아래 화살표는 CSS로 숨긴다)
// 입력칸에 직접 숫자를 적을 수도 있고, 0은 빈 칸으로 보여준다.
// - label: 입력 이름, hint: 라벨 옆의 작은 안내 (선택)
// - value: 현재 값(정수), onChange(newValue): 값이 바뀔 때
// - max: 올릴 수 있는 최대값 (기본 200)
export default function CreditStepper({ label, hint = "", value, onChange, max = 200 }) {
  // 입력된 글자를 0 이상 max 이하의 정수로 바꾼다. (비었거나 숫자가 아니면 0)
  function toCredits(text) {
    return Math.min(max, Math.max(0, Math.floor(Number(text)) || 0));
  }

  return (
    <div className="stepper-field">
      <span className="stepper-label">
        {label} {hint && <span className="meta">{hint}</span>}
      </span>

      <div className="stepper">
        <button type="button" aria-label={`${label} 1 줄이기`} onClick={() => onChange(toCredits(value - 1))} disabled={value <= 0}>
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
          value={value || ""}
          onChange={(event) => onChange(toCredits(event.target.value))}
        />
        <button type="button" aria-label={`${label} 1 늘리기`} onClick={() => onChange(toCredits(value + 1))} disabled={value >= max}>
          <Icon name="plus" />
        </button>
      </div>
    </div>
  );
}
