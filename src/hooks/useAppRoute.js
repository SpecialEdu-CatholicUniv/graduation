import { useEffect, useRef, useState } from "react";
import { turnPage } from "./pageTurn.js";
import { historyStack, nextHistoryStep, parseHash, routeDepth } from "../logic/routes.js";

// 화면 주소(#/…)와 브라우저(휴대폰) 뒤로가기를 관리한다. (경로 이름과 계산은 logic/routes.js)
// 방문 기록은 화면을 옮기거나 창을 열 때(사용자가 누른 때)만 쌓는다.
// 뒤로가기를 처리하면서 새로 쌓으면 모바일 브라우저가 그 기록을 건너뛰어 사이트를 벗어날 수 있다.
//   창이 열려 있으면 → 맨 위의 창을 닫는다
//   메뉴 화면이면   → 현황으로
//   현황이면        → "한 번 더 누르면 나가요" 안내. 그 시간 안에 한 번 더 누르면 벗어난다
//   설정 화면이면   → 첫 화면으로

const EXIT_WAIT_MS = 2000; // "한 번 더 누르면 나가요" 안내를 기다리는 시간
const openModals = []; // 열려 있는 창들의 닫기 함수 (뒤에 있을수록 위에 뜬 창)

let currentRoute = "home"; // 지금 있어야 할 경로
let isMoving = false; // 코드가 부른 history.go/forward가 끝나기를 기다리는 중
let exitTimer = null; // 나가기 안내가 보이는 동안의 타이머

// 지금 방문 기록에 적어 둔 칸 목록. 앱이 쌓은 기록이 아니면 null
const savedStack = () => window.history.state?.stack ?? null;

// 방문 기록을 지금 화면과 열린 창에 맞춘다.
function syncHistory() {
  if (isMoving || exitTimer !== null) return;
  const desired = historyStack(currentRoute, openModals.length);
  const write = (method, stack) => {
    const screen = stack.filter((name) => name !== "modal").at(-1);
    window.history[method]({ stack }, "", `#/${screen}`);
  };

  // 처음 접속했거나 주소를 직접 고친 경우에는 지금 기록을 첫 칸으로 삼는다.
  if (!savedStack()) write("replaceState", desired.slice(0, 1));

  for (let step = nextHistoryStep(savedStack(), desired); step; step = nextHistoryStep(savedStack(), desired)) {
    if (step.go) {
      isMoving = true; // 이동은 나중에 끝나므로 popstate에서 이어서 맞춘다
      window.history.go(step.go);
      return;
    }
    if (step.push) write("pushState", step.push);
    else write("replaceState", step.replace);
  }
}

// 창을 닫고 바로 다른 창을 여는 경우처럼 여러 변화가 한꺼번에 일어나면 마지막 모습에만 맞춘다.
const scheduleSync = () => queueMicrotask(syncHistory);

// 창(Modal)에서 쓴다: 열려 있는 동안 뒤로가기를 누르면 이 창이 닫힌다.
// - closeRef: 닫기 함수를 담은 ref
export function useCloseOnBack(closeRef) {
  useEffect(() => {
    openModals.push(closeRef);
    scheduleSync();
    return () => {
      openModals.splice(openModals.indexOf(closeRef), 1);
      scheduleSync();
    };
  }, [closeRef]);
}

// 앱 전체에서 한 번만 쓴다.
// - confirmExit: 현황에서 뒤로가기를 두 번 눌러야 벗어나게 할지 (입력을 시작한 뒤)
// - 반환: route(지금 경로), navigate(경로, 함께 할 일), isExitHintShown(나가기 안내 표시 여부)
export function useAppRoute({ confirmExit }) {
  const [route, setRoute] = useState(() => {
    currentRoute = savedStack()?.filter((name) => name !== "modal").at(-1) ?? parseHash(window.location.hash);
    return currentRoute;
  });
  const [isExitHintShown, setIsExitHintShown] = useState(false);

  // popstate 처리 함수는 한 번만 등록하므로, 최신 값은 ref에서 읽는다.
  const confirmExitRef = useRef(confirmExit);
  confirmExitRef.current = confirmExit;

  // 화면을 옮긴다. 깊은 화면으로 가면 다음 장, 얕은 화면으로 가면 이전 장처럼 넘긴다.
  // - before: 화면을 바꾸면서 함께 할 일 (선택)
  function show(next, before) {
    const direction = routeDepth(next) < routeDepth(currentRoute) ? "backward" : "forward";
    const isSameScreen = next === currentRoute;
    currentRoute = next;
    const update = () => {
      before?.();
      setRoute(next);
    };
    if (isSameScreen) update();
    else turnPage(direction, update);
  }

  function navigate(next, before) {
    show(next, before);
    scheduleSync();
  }

  useEffect(() => {
    // 화면을 바꿀 때의 스크롤 위치는 App에서 정한다.
    window.history.scrollRestoration = "manual";
    scheduleSync();

    // 나가기 안내를 끝내고, 벗어나지 않았으면 현황의 기록으로 다시 앞으로 간다.
    function endExitWait() {
      if (exitTimer === null) return;
      clearTimeout(exitTimer);
      exitTimer = null;
      setIsExitHintShown(false);
      isMoving = true;
      window.history.forward();
    }

    function handlePopState() {
      // 코드가 부른 이동이 끝난 경우: 남은 차이를 마저 맞춘다.
      if (isMoving) {
        isMoving = false;
        syncHistory();
        return;
      }

      const stack = savedStack();
      const next = stack?.filter((name) => name !== "modal").at(-1) ?? parseHash(window.location.hash);
      const extraModals = openModals.length - (stack?.filter((name) => name === "modal").length ?? 0);

      if (extraModals > 0) {
        openModals.slice(-extraModals).reverse().forEach((closeRef) => closeRef.current());
        if (next === currentRoute) return; // 창이 사라지면 useCloseOnBack이 기록을 맞춘다
      }

      // 현황에서 뒤로가기: 화면은 그대로 두고 안내만 보여준다.
      if (confirmExitRef.current && stack && next === "home" && currentRoute === "checklist") {
        setIsExitHintShown(true);
        exitTimer = setTimeout(endExitWait, EXIT_WAIT_MS);
        return;
      }

      show(next);
      scheduleSync();
    }

    window.addEventListener("popstate", handlePopState);
    window.addEventListener("click", endExitWait, true); // 안내 중에 화면을 누르면 계속 쓰는 것으로 본다
    return () => {
      window.removeEventListener("popstate", handlePopState);
      window.removeEventListener("click", endExitWait, true);
    };
    // show는 ref와 모듈 값만 읽으므로 처음 한 번만 등록해도 된다.
  }, []);

  return { route, navigate, isExitHintShown };
}
