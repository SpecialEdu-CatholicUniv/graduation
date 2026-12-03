import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { loadSessionState, saveSessionState } from "./storage/sessionState.js";
import { useStudentState } from "./hooks/useStudentState.js";
import { useTheme } from "./hooks/useTheme.js";
import { useBackButton } from "./hooks/useBackButton.js";
import { turnPage } from "./hooks/pageTurn.js";
import { createInitialState } from "./logic/studentState.js";
import { evaluateGraduation } from "./logic/evaluateGraduation.js";
import TopBar from "./components/TopBar.jsx";
import ConfirmModal from "./components/ConfirmModal.jsx";
import IntroScreen from "./components/IntroScreen.jsx";
import SetupScreen from "./components/SetupScreen.jsx";
import Dashboard from "./components/Dashboard.jsx";
import TotalCreditsPage from "./components/pages/TotalCreditsPage.jsx";
import BasicLiberalPage from "./components/pages/BasicLiberalPage.jsx";
import CoreLiberalPage from "./components/pages/CoreLiberalPage.jsx";
import ForeignLanguagePage from "./components/pages/ForeignLanguagePage.jsx";
import MajorBasicPage from "./components/pages/MajorBasicPage.jsx";
import SubjectAreaPage from "./components/pages/SubjectAreaPage.jsx";
import SecondMajorPage from "./components/pages/SecondMajorPage.jsx";
import SpecialEducationPage from "./components/pages/SpecialEducationPage.jsx";
import TeachingPage from "./components/pages/TeachingPage.jsx";
import CertificationPage from "./components/pages/CertificationPage.jsx";

// 요건 id → 그 요건의 체크 화면. 새 체크 화면을 만들면 여기에 한 줄 추가한다.
const requirementPages = {
  totalCredits: TotalCreditsPage,
  basicLiberal: BasicLiberalPage,
  coreLiberal: CoreLiberalPage,
  foreignLanguage: ForeignLanguagePage,
  majorBasic: MajorBasicPage,
  subjectArea: SubjectAreaPage,
  secondMajor: SecondMajorPage,
  specialEducation: SpecialEducationPage,
  teaching: TeachingPage,
  certification: CertificationPage,
};

// 앱 전체 흐름을 정한다. 위쪽의 상단 바는 모든 화면에서 똑같이 보이고, 아래 내용만 바뀐다.
//   링크로 새로 접속했다      → 항상 안내 화면 (이전 입력이 있으면 "이어서 하기"도 선택 가능)
//   안내 화면을 읽었다        → 입학년도·이수 유형 선택 화면
//   요건을 눌렀다             → 그 요건의 체크 화면
//   그 외                     → 요건 현황 화면
// 같은 탭에서 새로고침(F5)하면 보던 화면과 입력이 그대로 유지된다. (sessionState.js 참고)
// 입학년도·이수 유형을 바꾸려면 상단의 "처음으로"를 눌러 입력을 지우고 다시 시작한다. (이때 입학년도만은 남겨 둔다)
export default function App() {
  const { state, setState, saveFailed, reset } = useStudentState();
  const { theme, toggleTheme } = useTheme();

  // 이 탭에서 안내 화면을 읽었는지, 어떤 요건 화면을 열어 뒀는지.
  // 새 탭(링크 접속)이면 저장된 값이 없어서 안내 화면부터 시작하고, 새로고침이면 값이 남아 있어 그 화면을 유지한다.
  const [hasReadIntro, setHasReadIntro] = useState(() => loadSessionState().introRead === true);
  const [openRequirementId, setOpenRequirementId] = useState(() => loadSessionState().openRequirementId ?? null);

  // "처음으로"로 돌아올 때 남겨 둔 입학연도. 시작 화면에서 그대로 선택된 채로 보여준다. (새로고침해도 이 탭에서는 유지)
  const [keptYear, setKeptYear] = useState(() => loadSessionState().keptAdmissionYear ?? null);

  const [isAskingHome, setIsAskingHome] = useState(false); // "처음으로" 확인 창

  // 요건 화면은 항상 맨 위에서 열고, 현황으로 돌아오면 보던 위치를 되돌린다. (열 때 현황의 스크롤 위치를 기억해 둔다)
  const dashboardScroll = useRef(null);

  function openRequirement(id) {
    dashboardScroll.current = window.scrollY;
    turnPage("forward", () => setOpenRequirementId(id));
  }

  function closeRequirement() {
    turnPage("backward", () => setOpenRequirementId(null));
  }

  // 새로고침으로 보던 요건 화면이 다시 그려질 때(기억해 둔 위치가 없음)는 건드리지 않는다.
  useLayoutEffect(() => {
    if (dashboardScroll.current === null) return;
    if (openRequirementId !== null) {
      window.scrollTo(0, 0);
      return;
    }
    window.scrollTo(0, dashboardScroll.current);
    dashboardScroll.current = null;
  }, [openRequirementId]);

  // 화면 상태가 바뀔 때마다 이 탭의 세션에 저장한다.
  useEffect(() => {
    saveSessionState({ introRead: hasReadIntro, openRequirementId, keptAdmissionYear: keptYear });
  }, [hasReadIntro, openRequirementId, keptYear]);

  // 학생 입력이 바뀔 때만 졸업 요건을 다시 판정한다. (처음 시작 전에는 null)
  const result = useMemo(() => (state === null ? null : evaluateGraduation(state)), [state]);

  // 입력의 일부만 바꾼다. 예: handleChange({ totalCredits: 120 })
  function handleChange(patch) {
    setState((previous) => ({ ...previous, ...patch }));
  }

  // 처음으로 돌아간다. 입학연도를 뺀 입력한 정보가 모두 지워지므로, 확인 창에서 "처음으로"를 눌러야 실행한다.
  function goHome() {
    turnPage("backward", () => {
      setIsAskingHome(false);
      if (state !== null) setKeptYear(state.admissionYear); // 입학연도는 지우지 않고 남겨 둔다
      setOpenRequirementId(null);
      reset();
      window.scrollTo(0, 0);
    });
  }

  // 백업 파일에서 불러온 입력을 적용한다.
  function handleImport(importedState) {
    setOpenRequirementId(null);
    setState(importedState);
  }

  // 시작 화면에서 "시작하기"를 눌렀을 때: 선택한 값으로 입력 상태를 만든다. (이후 졸업 요건 현황 화면이 보인다)
  // 제2전공 학과는 현황 화면의 제2전공 요건(표시과목 또는 제2전공)을 눌러 체크한다.
  function handleStart(year, trackId, secondMajorDepartment) {
    turnPage("forward", () => {
      setState(createInitialState(year, trackId, secondMajorDepartment));
      window.scrollTo(0, 0);
    });
  }

  // 브라우저(휴대폰) 뒤로가기: 창 닫기 → 요건 화면에서 현황으로 → 현황에서는 두 번 눌러야 벗어난다. (useBackButton.js 참고)
  const isStarted = hasReadIntro && state !== null;
  const isExitHintShown = useBackButton({
    closeScreen: () => {
      if (!isStarted || openRequirementId === null) return false;
      closeRequirement();
      return true;
    },
    confirmExit: isStarted, // 안내·시작 설정 화면에서는 한 번에 벗어난다
  });

  // 안내 화면을 넘긴다. before: 넘기면서 함께 할 일 (선택)
  function leaveIntro(before) {
    turnPage("forward", () => {
      before?.();
      setHasReadIntro(true);
      window.scrollTo(0, 0);
    });
  }

  // 지금 보여줄 화면을 고른다.
  function renderScreen() {
    // 링크로 새로 접속했으면 항상 안내 화면부터 보여준다.
    // 이 브라우저에 저장된 이전 입력이 있으면 "이어서 하기"로 이어갈 수 있다.
    if (!hasReadIntro) {
      return (
        <IntroScreen
          savedState={state}
          onStart={() => leaveIntro()}
          onStartFresh={() => leaveIntro(() => setState(null))} // 저장된 입력은 새로 시작해서 값을 만들 때까지 지우지 않는다
        />
      );
    }

    // 선택한 값으로 새 입력 상태를 만든다.
    if (state === null) {
      return <SetupScreen onSubmit={handleStart} keptYear={keptYear} />;
    }

    // 요건 체크 화면
    const Page = requirementPages[openRequirementId];
    const shownRequirement = result.requirements.find((requirement) => requirement.id === openRequirementId);
    if (Page && shownRequirement) {
      return (
        <Page
          requirement={shownRequirement}
          result={result}
          state={state}
          onChange={handleChange}
          onBack={closeRequirement}
        />
      );
    }

    return (
      <Dashboard
        state={state}
        result={result}
        availablePageIds={Object.keys(requirementPages)}
        onOpenRequirement={openRequirement}
        onImport={handleImport}
      />
    );
  }

  return (
    <>
      <TopBar onHome={state === null || !hasReadIntro ? null : () => setIsAskingHome(true)} theme={theme} onToggleTheme={toggleTheme} />
      {isAskingHome && (
        <ConfirmModal
          message={"처음으로 돌아가면 입력한 정보가\n**모두 초기화**됩니다. 계속할까요?"}
          note="입학연도는 그대로 남아요. 이수 유형은 다시 선택해야 해요."
          yesLabel="처음으로"
          noLabel="취소"
          onYes={goHome}
          onNo={() => setIsAskingHome(false)}
        />
      )}
      {saveFailed && (
        <div className="warning-banner">
          이 브라우저에서는 자동 저장이 되지 않아요. 창을 닫으면 입력한 내용이 사라질 수 있습니다.
        </div>
      )}
      {renderScreen()}
      {isExitHintShown && (
        <p className="exit-hint no-print" role="status">
          한 번 더 누르면 나가요
        </p>
      )}
    </>
  );
}
