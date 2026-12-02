import { useState } from "react";
import Modal from "./Modal.jsx";
import Icon from "./Icon.jsx";

// 목록에서 하나를 고르는 모달 창. 브라우저 기본 select 대신 쓴다. (항목이 많을 때 검색할 수 있고, 휴대폰에서도 고르기 편하다)
// 선택 방식이 두 가지다.
//   - 바로 선택(기본): 항목을 누르면 바로 선택되고 창이 닫힌다.
//   - 확인 후 선택(confirmLabel을 주면): 항목을 눌러 표시만 해 두고, 아래의 [확인 버튼]을 눌러야 선택된다.
//     [확인 버튼]을 누르면 창이 닫힌다. 하단에는 [닫기]도 항상 보인다.
// - title: 창 제목
// - options: [{ value, label }] 선택할 수 있는 항목
// - value: 처음에 선택되어 있는 값 (없으면 "")
// - onSelect(value): 선택이 확정될 때
// - onClose: 창을 닫을 때
// - searchable: true면 목록 위에 검색 칸을 보여준다
// - hint: 목록 위(검색 칸 위)에 작은 글씨로 보여줄 안내 (선택)
// - emptyText: 항목이 하나도 없을 때 안내 글
// - confirmLabel: 확인 후 선택 방식으로 쓸 때 확인 버튼 글자 (예: "추가")
// - searchPlaceholder: 검색 칸에 흐리게 보일 안내 글 (기본: "과목 이름으로 검색")
// - className: 창에 덧붙일 CSS 클래스, 예: 분홍 테두리 "modal-pink" (선택)
export default function PickerModal({
  title,
  options,
  value = "",
  onSelect,
  onClose,
  searchable = false,
  hint = "",
  emptyText = "선택할 수 있는 항목이 없어요",
  confirmLabel = "",
  searchPlaceholder = "과목 이름으로 검색",
  className = "",
}) {
  const [query, setQuery] = useState("");
  const [pendingValue, setPendingValue] = useState(value); // 확인 후 선택 방식에서 눌러 둔 항목
  const isConfirmMode = confirmLabel !== "";

  // 검색어가 있으면 이름에 검색어가 들어간 항목만 보여준다. (대소문자 구분 없이)
  const keyword = query.trim().toLowerCase();
  const visibleOptions = keyword ? options.filter((option) => option.label.toLowerCase().includes(keyword)) : options;

  // 항목을 눌렀을 때: 바로 선택 방식이면 확정하고 닫고, 확인 후 선택 방식이면 표시만 해 둔다.
  function handleOptionClick(optionValue) {
    if (isConfirmMode) {
      setPendingValue(optionValue);
      return;
    }
    onSelect(optionValue);
    onClose();
  }

  // [확인 버튼]을 눌렀을 때: 선택을 확정하고 창을 닫는다.
  function handleConfirm() {
    onSelect(pendingValue);
    onClose();
  }

  const currentValue = isConfirmMode ? pendingValue : value;

  // 목록 위에 고정되는 부분: 안내 글 + 검색 칸
  const toolbar =
    hint || (searchable && options.length > 0) ? (
      <>
        {hint && <p className="picker-hint">{hint}</p>}
        {searchable && options.length > 0 && (
          <input
            className="input full"
            type="search"
            placeholder={searchPlaceholder}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            autoFocus
          />
        )}
      </>
    ) : null;

  // 맨 아래에 고정되는 버튼들 (목록과 따로 있어서 스크롤하지 않아도 항상 보인다)
  const footer = isConfirmMode ? (
    <>
      <button type="button" className="button secondary" onClick={onClose}>닫기</button>
      <button type="button" className="button primary" onClick={handleConfirm} disabled={pendingValue === ""}>
        {confirmLabel}
      </button>
    </>
  ) : null;

  return (
    <Modal title={title} onClose={onClose} toolbar={toolbar} footer={footer} className={className}>
      {options.length === 0 && <p className="help">{emptyText}</p>}
      {options.length > 0 && visibleOptions.length === 0 && <p className="help">검색 결과가 없어요</p>}

      <ul className="picker-list" role="listbox">
        {visibleOptions.map((option) => (
          <li key={option.value}>
            <button
              type="button"
              role="option"
              aria-selected={option.value === currentValue}
              className={`picker-option ${option.value === currentValue ? "selected" : ""}`}
              onClick={() => handleOptionClick(option.value)}
            >
              <span>{option.label}</span>
              {option.value === currentValue && <Icon name="check" size={18} />}
            </button>
          </li>
        ))}
      </ul>
    </Modal>
  );
}
