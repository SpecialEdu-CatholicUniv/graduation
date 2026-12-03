import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Icon from "./Icon.jsx";
import { useCloseOnBack } from "../hooks/useBackButton.js";

// 닫힐 때 fade 시간 (여는 효과는 index.css의 modal-fade-in)
const FADE_OUT_MS = 180;

// 닫히는 창을 서서히 사라지게 한다.
// 창은 닫기 버튼·항목 선택 등 여러 곳에서 부모가 바로 없애므로, 없어지기 직전 모습을 복사해 두었다가 그 복사본을 fade-out 한다.
// backdrop: 아직 화면에 붙어 있는 .modal-backdrop 요소
function fadeOutCopy(backdrop) {
  const copy = backdrop.cloneNode(true);
  copy.inert = true; // 사라지는 중인 복사본은 누르거나 읽을 수 없다
  copy.style.pointerEvents = "none";
  copy.style.animation = "none"; // 복사본에서 여는 효과가 다시 재생되지 않게 한다
  // 같은 name의 라디오 버튼이 복사되면 화면에 있는 원래 선택이 풀릴 수 있어 name을 뗀다.
  copy.querySelectorAll("input[type=radio]").forEach((radio) => radio.removeAttribute("name"));
  // 여는 효과 도중에 닫아도 깜빡이지 않게, 지금 보이는 투명도에서 사라지기 시작한다.
  const startOpacity = getComputedStyle(backdrop).opacity;
  // "움직임 줄이기"를 켠 사용자에게는 바로 닫는다.
  const duration = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : FADE_OUT_MS;
  // 창이 닫히면 뒤쪽 스크롤바가 다시 생기는데, 이때 창이 옆으로 밀리지 않게 지금 너비로 고정한다.
  copy.style.width = `${backdrop.offsetWidth}px`;
  const scrollTop = backdrop.querySelector(".modal-body").scrollTop;

  // 개발 모드(StrictMode)는 창을 없애지 않고도 정리 함수를 부르므로, 실제로 없어졌을 때만 복사본을 보여준다.
  queueMicrotask(() => {
    if (backdrop.isConnected) return;
    document.body.appendChild(copy);
    copy.querySelector(".modal-body").scrollTop = scrollTop; // 보던 위치 그대로 사라지게 한다
    const fade = copy.animate([{ opacity: startOpacity }, { opacity: 0 }], { duration, easing: "ease-in", fill: "forwards" });
    fade.onfinish = () => copy.remove(); // 효과가 실제로 끝난 뒤에 지운다
  });
}

// 화면 위에 겹쳐서 뜨는 창(모달). 선택 목록 등을 보여줄 때 쓴다.
// 창은 위에서 아래로 세 부분이다. 가운데(children)만 스크롤되고, 위·아래는 항상 보인다.
//   ① 머리글(title + 닫기 X)  ② toolbar(선택: 안내 글·검색칸)  ③ children(스크롤)  ④ footer(선택: 하단 고정 버튼)
// - title: 창 제목
// - showHeader: false면 머리글(제목 + 닫기 X)을 숨긴다. 이때도 title은 스크린리더가 읽는 창 이름으로 쓴다.
// - onClose: 닫기 (X 버튼, 바깥 영역 클릭, Esc 키, 브라우저 뒤로가기)
// - toolbar: 목록 위에 고정해서 보여줄 내용 (선택)
// - footer: 맨 아래에 고정해서 보여줄 내용, 예: 추가/닫기 버튼 (선택)
// - className: 창에 덧붙일 CSS 클래스, 예: 테두리 색을 바꾸는 "modal-pink" (선택)
// 열려 있는 동안에는 뒤쪽 화면이 스크롤되지 않게 막는다. (이때 스크롤바가 사라져도 화면이 움직이지 않게 여백으로 채운다)
// 열 때와 닫을 때 fade 효과가 있다. (여는 효과는 index.css, 닫는 효과는 위의 fadeOutCopy)
// 열려 있는 동안 포커스는 창 안에만 머물고, 닫으면 창을 열었던 버튼으로 돌아간다. (키보드·스크린리더 사용자용)
export default function Modal({ title, onClose, toolbar = null, footer = null, className = "", showHeader = true, children }) {
  const dialogRef = useRef(null);
  const backdropRef = useRef(null);
  // 창을 연 요소. 창 안으로 포커스가 옮겨지기 전에 알아야 하므로 첫 렌더링 때 기억한다.
  const [opener] = useState(() => document.activeElement);

  // layout effect의 정리 함수는 창이 화면에서 지워지기 전에 실행되므로, 이때 모습을 복사할 수 있다.
  useLayoutEffect(() => {
    const backdrop = backdropRef.current;
    return () => fadeOutCopy(backdrop);
  }, []);

  // 부모 화면이 다시 그려질 때마다 onClose 함수가 새로 만들어지므로, 최신 함수를 ref에 담아 두고
  // 아래 effect는 창이 열릴 때 한 번만 실행되게 한다. (안 그러면 검색칸에 글자를 칠 때마다 포커스가 풀린다)
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  useCloseOnBack(onCloseRef);

  // Esc 키로 닫기 + 뒤쪽 화면 스크롤 막기 + 포커스 가두기·돌려주기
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

    // 창은 body 바로 아래에 있으므로, 뒤쪽 화면(#root)을 inert로 만들면 Tab과 스크린리더가 창 밖으로 나가지 못한다.
    const appRoot = document.getElementById("root");
    appRoot.inert = true;

    // 키보드·스크린리더 사용자가 창 안으로 바로 들어가도록 포커스를 옮긴다. (이미 창 안에 포커스가 있으면 그대로 둔다)
    const dialog = dialogRef.current;
    if (dialog && !dialog.contains(document.activeElement)) dialog.focus();

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      document.body.style.paddingRight = previousPaddingRight;
      appRoot.inert = false;
      // 창이 실제로 없어졌을 때만 포커스를 돌려준다. (개발 모드의 StrictMode는 없애지 않고도 정리 함수를 부른다)
      queueMicrotask(() => {
        if (!dialog.isConnected && opener.isConnected) opener.focus({ preventScroll: true });
      });
    };
  }, [opener]);

  // 상단 바 등 다른 요소 위에 확실히 보이도록 body 바로 아래에 그린다.
  return createPortal(
    <div ref={backdropRef} className="modal-backdrop" onClick={onClose}>
      <div
        ref={dialogRef}
        className={`modal ${className}`.trim()}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()} // 창 안쪽 클릭은 닫히지 않게 한다
      >
        {showHeader && (
          <div className="modal-header">
            <h2>{title}</h2>
            <button type="button" className="pill icon-only" onClick={onClose} aria-label="닫기">
              <Icon name="close" size={18} />
            </button>
          </div>
        )}

        {toolbar && <div className="modal-toolbar">{toolbar}</div>}
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}
