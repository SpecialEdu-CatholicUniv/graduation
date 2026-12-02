import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import Icon from "./Icon.jsx";

// 화면 위에 겹쳐서 뜨는 창(모달). 선택 목록 등을 보여줄 때 쓴다.
// 창은 위에서 아래로 세 부분이다. 가운데(children)만 스크롤되고, 위·아래는 항상 보인다.
//   ① 머리글(title + 닫기 X)  ② toolbar(선택: 안내 글·검색칸)  ③ children(스크롤)  ④ footer(선택: 하단 고정 버튼)
// - title: 창 제목
// - onClose: 닫기 (X 버튼, 바깥 영역 클릭, Esc 키)
// - toolbar: 목록 위에 고정해서 보여줄 내용 (선택)
// - footer: 맨 아래에 고정해서 보여줄 내용, 예: 추가/닫기 버튼 (선택)
// - className: 창에 덧붙일 CSS 클래스, 예: 테두리 색을 바꾸는 "modal-pink" (선택)
// 열려 있는 동안에는 뒤쪽 화면이 스크롤되지 않게 막는다. (이때 스크롤바가 사라져도 화면이 움직이지 않게 여백으로 채운다)
export default function Modal({ title, onClose, toolbar = null, footer = null, className = "", children }) {
  const dialogRef = useRef(null);

  // 부모 화면이 다시 그려질 때마다 onClose 함수가 새로 만들어지므로, 최신 함수를 ref에 담아 두고
  // 아래 effect는 창이 열릴 때 한 번만 실행되게 한다. (안 그러면 검색칸에 글자를 칠 때마다 포커스가 풀린다)
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // Esc 키로 닫기 + 뒤쪽 화면 스크롤 막기
  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === "Escape") onCloseRef.current();
    }
    document.addEventListener("keydown", handleKeyDown);

    // 스크롤을 막으면 스크롤바가 사라져서 화면 폭이 넓어지고 페이지가 옆으로 움직여 보인다.
    // 스크롤바가 있던 너비만큼 오른쪽 여백을 더해서 내용이 움직이지 않게 한다. (모바일처럼 스크롤바가 얹혀 보이는 환경은 너비가 0이다)
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    const previousOverflow = document.body.style.overflow;
    const previousPaddingRight = document.body.style.paddingRight;
    document.body.style.overflow = "hidden";
    if (scrollbarWidth > 0) {
      const currentPaddingRight = parseFloat(getComputedStyle(document.body).paddingRight) || 0;
      document.body.style.paddingRight = `${currentPaddingRight + scrollbarWidth}px`;
    }

    // 키보드·스크린리더 사용자가 창 안으로 바로 들어가도록 포커스를 옮긴다. (이미 창 안에 포커스가 있으면 그대로 둔다)
    const dialog = dialogRef.current;
    if (dialog && !dialog.contains(document.activeElement)) dialog.focus();

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      document.body.style.paddingRight = previousPaddingRight;
    };
  }, []);

  // 상단 바 등 다른 요소 위에 확실히 보이도록 body 바로 아래에 그린다.
  return createPortal(
    <div className="modal-backdrop" onClick={onClose}>
      <div
        ref={dialogRef}
        className={`modal ${className}`.trim()}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()} // 창 안쪽 클릭은 닫히지 않게 한다
      >
        <div className="modal-header">
          <h2>{title}</h2>
          <button type="button" className="pill icon-only" onClick={onClose} aria-label="닫기">
            <Icon name="close" size={18} />
          </button>
        </div>

        {toolbar && <div className="modal-toolbar">{toolbar}</div>}
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}
