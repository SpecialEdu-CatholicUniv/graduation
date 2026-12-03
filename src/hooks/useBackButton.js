import { useEffect, useRef, useState } from "react";

// 브라우저(휴대폰)의 "뒤로가기"를 앱 안의 동작으로 바꾼다.
// 방문 기록에 "받침" 기록을 하나 쌓아 두면, 뒤로가기를 눌렀을 때 사이트를 벗어나는 대신 popstate 신호가 온다.
// 이때 아래 순서로 처리하고 받침을 다시 쌓는다.
//   ① 열려 있는 창이 있으면 맨 위의 창을 닫는다
//   ② 앱이 닫을 화면(요건 체크 화면)이 있으면 닫는다
//   ③ 두 번 눌러야 나가는 화면이면 안내를 보여주고, 시간 안에 한 번 더 누르면 벗어난다
//   ④ 그 밖의 화면은 바로 벗어난다

const EXIT_WAIT_MS = 2000; // "한 번 더 누르면 나가요" 안내를 기다리는 시간
const openModals = []; // 열려 있는 창들의 닫기 함수 (뒤에 있을수록 위에 뜬 창)

function pushGuard() {
  if (!window.history.state?.backGuard) window.history.pushState({ backGuard: true }, "");
}

// 창(Modal)에서 쓴다: 열려 있는 동안 뒤로가기를 누르면 이 창이 닫힌다.
// - closeRef: 닫기 함수를 담은 ref
export function useCloseOnBack(closeRef) {
  useEffect(() => {
    openModals.push(closeRef);
    pushGuard();
    return () => {
      openModals.splice(openModals.indexOf(closeRef), 1);
    };
  }, [closeRef]);
}

// 앱 전체에서 한 번만 쓴다.
// - closeScreen(): 닫을 화면이 있으면 닫고 true, 없으면 false
// - confirmExit: true면 뒤로가기를 두 번 눌러야 벗어난다
// - 반환: "한 번 더 누르면 나가요" 안내를 보여줄지 여부
export function useBackButton({ closeScreen, confirmExit }) {
  const [isExitHintShown, setIsExitHintShown] = useState(false);

  // popstate 처리 함수는 한 번만 등록하므로, 최신 값은 ref에서 읽는다.
  const latest = useRef({ closeScreen, confirmExit });
  latest.current = { closeScreen, confirmExit };

  useEffect(() => {
    let exitTimer = null;

    function cancelExitWait() {
      clearTimeout(exitTimer);
      setIsExitHintShown(false);
    }

    function handleBack(event) {
      if (event.state?.backGuard) return; // 앞으로가기로 받침에 돌아온 경우
      cancelExitWait();

      const topModal = openModals[openModals.length - 1];
      if (topModal) {
        topModal.current();
        pushGuard();
      } else if (latest.current.closeScreen()) {
        pushGuard();
      } else if (latest.current.confirmExit) {
        // 받침을 바로 쌓지 않으므로, 안내가 보이는 동안 한 번 더 누르면 벗어난다.
        setIsExitHintShown(true);
        exitTimer = setTimeout(() => {
          setIsExitHintShown(false);
          pushGuard();
        }, EXIT_WAIT_MS);
      } else {
        window.history.back();
      }
    }

    // 브라우저는 사용자가 누른 적이 없는 페이지의 기록은 건너뛰므로, 누를 때마다 받침이 있는지 확인한다.
    function handleClick() {
      cancelExitWait();
      pushGuard();
    }

    window.addEventListener("popstate", handleBack);
    window.addEventListener("click", handleClick, true);
    return () => {
      clearTimeout(exitTimer);
      window.removeEventListener("popstate", handleBack);
      window.removeEventListener("click", handleClick, true);
    };
  }, []);

  return isExitHintShown;
}
