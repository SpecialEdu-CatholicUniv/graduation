import { flushSync } from "react-dom";

// 화면을 바꿀 때 책장을 넘기듯 옆으로 밀리는 효과를 준다. (모양은 index.css의 "화면 전환")
// - direction: "forward"(다음 화면으로: 오른쪽에서 들어온다) | "backward"(이전 화면으로: 왼쪽에서 들어온다)
// - update: 화면을 바꾸는 함수
// 효과를 지원하지 않는 브라우저와 "움직임 줄이기"를 켠 사용자에게는 바로 바꾼다.
export function turnPage(direction, update) {
  if (!document.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    update();
    return;
  }

  const root = document.documentElement;
  root.dataset.turn = direction;
  // 브라우저가 바뀐 화면을 찍을 수 있도록 flushSync로 바로 다시 그린다.
  const transition = document.startViewTransition(() => flushSync(update));
  // 연달아 눌러 앞의 효과가 취소돼도, 마지막 효과가 끝났을 때만 표시를 지운다.
  // 화면을 연달아 바꿔 효과가 건너뛰어지는 것은 정상이라 오류로 남기지 않는다.
  transition.ready.catch(() => {});
  turnPage.latest = transition;
  transition.finished.finally(() => {
    if (turnPage.latest === transition) delete root.dataset.turn;
  });
}
