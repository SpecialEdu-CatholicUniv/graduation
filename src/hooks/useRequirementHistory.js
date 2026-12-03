import { useEffect, useState } from "react";

// 지금 열어 둔 요건 화면을 브라우저의 방문 기록과 맞춘다.
// 요건 화면을 열 때 기록을 하나 쌓아 두므로, 브라우저(휴대폰)의 "뒤로가기"를 누르면 사이트를 벗어나지 않고 현황으로 돌아간다.
// - initialId: 처음에 열어 둘 요건 id (새로고침하면 보던 화면을 유지한다). 없으면 null
// - 반환: { openRequirementId, openRequirement(id), closeRequirement() }
export function useRequirementHistory(initialId) {
  const [openRequirementId, setOpenRequirementId] = useState(initialId);

  // 뒤로가기·앞으로가기를 누르면 그 기록에 적어 둔 화면을 보여준다. (적힌 것이 없으면 현황)
  useEffect(() => {
    const showFromHistory = (event) => setOpenRequirementId(event.state?.requirementId ?? null);
    window.addEventListener("popstate", showFromHistory);
    return () => window.removeEventListener("popstate", showFromHistory);
  }, []);

  function openRequirement(id) {
    window.history.pushState({ requirementId: id }, "");
    setOpenRequirementId(id);
  }

  // "현황으로"·"완료"·"처음으로": 열 때 쌓은 기록을 되돌려서, 현황에서 뒤로가기를 눌렀을 때 요건 화면이 다시 열리지 않게 한다.
  function closeRequirement() {
    if (window.history.state?.requirementId) window.history.back();
    setOpenRequirementId(null);
  }

  return { openRequirementId, openRequirement, closeRequirement };
}
