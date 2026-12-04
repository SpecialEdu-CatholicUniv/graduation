import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { loadSessionState, saveSessionState } from "./storage/sessionState.js";
import { useStudentState } from "./hooks/useStudentState.js";
import { useTheme } from "./hooks/useTheme.js";
import { useAppRoute } from "./hooks/useAppRoute.js";
import { loadStudentState } from "./storage/studentStorage.js";
import { REPORT_ROUTES, resolveRoute, routeDepth, routeOfRequirement } from "./logic/routes.js";
import { listUnfinished } from "./logic/summary.js";
import { getTrack } from "./logic/utils.js";
import { createInitialState } from "./logic/studentState.js";
import { evaluateGraduation } from "./logic/evaluateGraduation.js";
import TopBar from "./components/TopBar.jsx";
import ConfirmModal from "./components/ConfirmModal.jsx";
import IntroScreen from "./components/IntroScreen.jsx";
import SetupScreen from "./components/SetupScreen.jsx";
import Dashboard from "./components/Dashboard.jsx";
import ReportPage from "./components/ReportPage.jsx";
import ShortfallList from "./components/ShortfallList.jsx";
import CourseOverview from "./components/CourseOverview.jsx";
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
// 어떤 화면을 보여줄지는 주소(#/…)가 정한다. (경로 목록은 logic/routes.js, 뒤로가기는 hooks/useAppRoute.js)
// 링크로 새로 접속하면 항상 안내 화면이고, 같은 탭에서 새로고침(F5)하면 보던 화면과 입력이 그대로 유지된다. (sessionState.js 참고)
// 입학년도·이수 유형을 바꾸려면 상단의 "처음으로"를 눌러 입력을 지우고 다시 시작한다. (이때 입학년도만은 남겨 둔다)
export default function App() {
  const { state, setState, saveFailed, reset } = useStudentState();
  const { theme, toggleTheme } = useTheme();

  // 이 탭에서 안내 화면을 읽었는지. 새 탭(링크 접속)이면 저장된 값이 없어서 안내 화면부터 시작한다.
  const [hasReadIntro, setHasReadIntro] = useState(() => loadSessionState().introRead === true);

  // "처음으로"로 돌아올 때 남겨 둔 입학연도. 시작 화면에서 그대로 선택된 채로 보여준다. (새로고침해도 이 탭에서는 유지)
  const [keptYear, setKeptYear] = useState(() => loadSessionState().keptAdmissionYear ?? null);

  const [isAskingHome, setIsAskingHome] = useState(false); // "처음으로" 확인 창

  const isStarted = hasReadIntro && state !== null;
  const { route, navigate, isExitHintShown } = useAppRoute({ confirmExit: isStarted });

  // 학생 입력이 바뀔 때만 졸업 요건을 다시 판정한다. (처음 시작 전에는 null)
  const result = useMemo(() => (state === null ? null : evaluateGraduation(state)), [state]);

  // 지금 입력에서 들어갈 수 있는 메뉴 경로 → 요건
  const usesJobEducation = state !== null && getTrack(state.trackId).usesJobEducation === true;
  const requirementByRoute = Object.fromEntries(
    (result?.requirements ?? []).map((requirement) => [routeOfRequirement(requirement.id, usesJobEducation), requirement]),
  );
  const menuRoutes = [
    ...Object.keys(requirementByRoute),
    ...REPORT_ROUTES.filter((name) => name !== "remaining" || result?.allCompleted === false),
  ];

  // 주소가 가리키는 화면을 보여줄 수 없으면 알맞은 화면으로 바꾼다.
  const shownRoute = resolveRoute(route, { hasReadIntro, isStarted: state !== null, menuRoutes });
  useEffect(() => {
    if (shownRoute !== route) navigate(shownRoute);
  }, [shownRoute, route]);

  // 첫 화면에 다시 오면, "새로 시작하기"로 접어 둔 저장 입력을 다시 보여줄 수 있게 읽어 온다.
  useEffect(() => {
    if (shownRoute === "home" && state === null) setState(loadStudentState());
  }, [shownRoute]);

  // 화면 상태가 바뀔 때마다 이 탭의 세션에 저장한다.
  useEffect(() => {
    saveSessionState({ introRead: hasReadIntro, keptAdmissionYear: keptYear });
  }, [hasReadIntro, keptYear]);

  // 메뉴 화면은 항상 맨 위에서 열고, 현황으로 돌아오면 보던 위치를 되돌린다.
  const checklistScroll = useRef(0);
  const previousRoute = useRef(shownRoute);
  useLayoutEffect(() => {
    if (previousRoute.current === shownRoute) return;
    const isReturning = shownRoute === "checklist" && routeDepth(previousRoute.current) > routeDepth("checklist");
    previousRoute.current = shownRoute;
    window.scrollTo(0, isReturning ? checklistScroll.current : 0);
  }, [shownRoute]);

  function openMenu(name) {
    checklistScroll.current = window.scrollY;
    navigate(name);
  }

  const backToChecklist = () => navigate("checklist");

  // 입력의 일부만 바꾼다. 예: handleChange({ totalCredits: 120 })
  function handleChange(patch) {
    setState((previous) => ({ ...previous, ...patch }));
  }

  // 맨 처음 안내 화면으로 돌아간다. 입학연도를 뺀 입력한 정보가 모두 지워지므로, 확인 창에서 "처음으로"를 눌러야 실행한다.
  function goHome() {
    navigate("home", () => {
      setIsAskingHome(false);
      if (state !== null) setKeptYear(state.admissionYear); // 입학연도는 지우지 않고 남겨 둔다
      reset();
    });
  }

  // 시작 화면에서 "시작하기"를 눌렀을 때: 선택한 값으로 입력 상태를 만든다. (이후 졸업 요건 현황 화면이 보인다)
  // 제2전공 학과는 현황 화면의 제2전공 요건(표시과목 또는 제2전공)을 눌러 체크한다.
  function handleStart(year, trackId, secondMajorDepartment) {
    navigate("checklist", () => setState(createInitialState(year, trackId, secondMajorDepartment)));
  }

  // 안내 화면을 넘긴다. keepsInput: 저장된 입력을 이어서 쓸지
  function leaveIntro(keepsInput) {
    const next = keepsInput && state !== null ? "checklist" : "settings";
    navigate(next, () => {
      if (!keepsInput) setState(null); // 저장된 입력은 새로 시작해서 값을 만들 때까지 지우지 않는다
      setHasReadIntro(true);
    });
  }

  // 지금 경로의 화면을 고른다.
  function renderScreen() {
    if (shownRoute === "home") {
      return <IntroScreen savedState={state} onStart={() => leaveIntro(true)} onStartFresh={() => leaveIntro(false)} />;
    }

    // 선택한 값으로 새 입력 상태를 만든다.
    if (shownRoute === "settings") {
      return <SetupScreen onSubmit={handleStart} keptYear={keptYear} />;
    }

    // 요건 체크 화면
    const requirement = requirementByRoute[shownRoute];
    if (requirement) {
      const Page = requirementPages[requirement.id];
      return <Page requirement={requirement} result={result} state={state} onChange={handleChange} onBack={backToChecklist} />;
    }

    if (shownRoute === "remaining") {
      return (
        <ReportPage title="아직 남은 일" onBack={backToChecklist}>
          <ShortfallList items={listUnfinished(result.requirements, usesJobEducation)} />
        </ReportPage>
      );
    }

    if (shownRoute === "course-overview") {
      return (
        <ReportPage title="체크한 과목 한눈에 보기" onBack={backToChecklist}>
          <CourseOverview state={state} result={result} />
        </ReportPage>
      );
    }

    return (
      <Dashboard
        state={state}
        result={result}
        availablePageIds={Object.keys(requirementPages)}
        onOpenRequirement={(id) => openMenu(routeOfRequirement(id, usesJobEducation))}
        onOpenReport={openMenu}
        onImport={setState}
      />
    );
  }

  return (
    <>
      <TopBar onHome={shownRoute === "home" || shownRoute === "settings" ? null : () => setIsAskingHome(true)} theme={theme} onToggleTheme={toggleTheme} />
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
