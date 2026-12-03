import { useState } from "react";
import logo from "../assets/favicon.png";
import { describeShortfalls } from "../logic/summary.js";
import { getTrack } from "../logic/utils.js";
import { countRequirements } from "../rules/requirements.js";
import BackupPanel from "./BackupPanel.jsx";
import CourseOverview from "./CourseOverview.jsx";
import Icon from "./Icon.jsx";
import ImportFileButton from "./ImportFileButton.jsx";
import Modal from "./Modal.jsx";
import RequirementList from "./RequirementList.jsx";
import ShortfallList from "./ShortfallList.jsx";

// 졸업 요건 전체 현황 화면. 요건별 진행 상황, 남은 요건 수, 아직 남은 일을 보여준다.
// - state: 학생 입력 상태
// - result: evaluateGraduation 의 판정 결과
// - availablePageIds: 체크 화면이 준비된 요건 id 목록 (준비된 요건만 눌러서 들어갈 수 있다)
// - onOpenRequirement(id): 요건을 눌렀을 때
// - onImport(newState): 백업 파일에서 불러온 입력을 적용
export default function Dashboard({ state, result, availablePageIds, onOpenRequirement, onImport }) {
  const track = getTrack(state.trackId);
  const [openDialog, setOpenDialog] = useState(null); // 열린 창: "remaining"(아직 남은 일) | "overview"(체크한 과목) | null
  const totalCount = result.requirements.length;

  // 아직 이수하지 못한 요건과 그 이유
  const unfinished = result.requirements
    .filter((requirement) => !requirement.completed)
    .map((requirement) => ({
      id: requirement.id,
      title: requirement.id === "subjectArea" && track.usesJobEducation ? "직업교육" : requirement.title,
      lines: describeShortfalls(requirement),
    }));

  // 이수 여부와 상관없이 계속 알려야 하는 경고 (예: 마지막 학기에 받는 마약류 검사)
  const reminders = countRequirements.filter((rule) => rule.warning && (state.counts[rule.id] ?? 0) < rule.requiredCount);

  return (
    <main className="screen">
      <header className="screen-header">
        {/* 제목 판: 학번·이수 유형, 불러오기 버튼, 제목. 뒤의 학교 로고는 장식이다 */}
        <div className="title-panel">
          <img className="title-mark no-print" src={logo} alt="" />
          <div className="title-meta">
            <div className="tag-list">
              <span className="tag">{state.admissionYear}학번</span>
              <span className="tag">{track.label}</span>
            </div>
            <span className="no-print">
              <ImportFileButton className="pill" icon="upload" onImport={onImport} />
            </span>
          </div>
          <h1>졸업 요건 현황</h1>
        </div>
        {track.secondMajor?.selfCheck && <p className="help">{track.secondMajor.notice}</p>}
        <p className="help">이 결과는 참고용이에요. 정확한 내용은 학과 홈페이지를 확인하고 학과 조교님께 상담받아 주세요.</p>
      </header>

      <section className="card panel">
        <div className="panel-head progress-head">
          <strong>{result.allCompleted ? "모든 요건 충족" : <>남은 요건 <em>{totalCount - result.completedCount}</em>개</>}</strong>
          <span>{result.completedCount} / {totalCount} 충족</span>
        </div>
        <div className="panel-body">
          {/* 요건 수만큼 나눈 칸을, 충족한 개수만큼 앞에서부터 채운다 (위의 글과 같은 내용이라 읽어주지 않는다) */}
          <div className="progress-segments" aria-hidden="true">
            {result.requirements.map((requirement, index) => (
              <span key={requirement.id} className={index < result.completedCount ? "filled" : ""} />
            ))}
          </div>
          {result.allCompleted && (
            <>
              <p className="success-note">졸업이 가능합니다.</p>
              <div className="notice warn">
                ⚠ 이 졸업사정에는 오류가 있을 수 있어요. 반드시 학과 조교님께 확인을 받으세요.
              </div>
            </>
          )}
          {reminders.map((rule) => (
            <div key={rule.id} className="notice warn">⚠ {rule.warning}</div>
          ))}
        </div>
      </section>

      <RequirementList requirements={result.requirements} availablePageIds={availablePageIds} onOpen={onOpenRequirement} />

      {/* 아직 남은 일 / 체크한 과목은 줄을 누르면 창으로 보여준다. (인쇄할 때는 아래 print-only 내용이 출력된다) */}
      <section className="card panel no-print">
        <div className="panel-head">
          <h2>결과 확인</h2>
        </div>
        <div className="menu-list">
          {unfinished.length > 0 && (
            <button type="button" className="menu-row" onClick={() => setOpenDialog("remaining")}>
              <span className="menu-icon"><Icon name="list" size={18} /></span>
              아직 남은 일 보기
            </button>
          )}
          <button type="button" className="menu-row" onClick={() => setOpenDialog("overview")}>
            <span className="menu-icon"><Icon name="checklist" size={18} /></span>
            체크한 과목 한눈에 보기
          </button>
        </div>
      </section>

      {openDialog === "remaining" && (
        <Modal
          title="아직 남은 일"
          className="modal-pink modal-report"
          onClose={() => setOpenDialog(null)}
          footer={
            <button type="button" className="button primary" onClick={() => setOpenDialog(null)}>
              닫기
            </button>
          }
        >
          <ShortfallList items={unfinished} />
        </Modal>
      )}

      {openDialog === "overview" && (
        <Modal
          title="체크한 과목 한눈에 보기"
          className="modal-pink modal-report"
          onClose={() => setOpenDialog(null)}
          footer={
            <button type="button" className="button primary" onClick={() => setOpenDialog(null)}>
              닫기
            </button>
          }
        >
          <CourseOverview state={state} result={result} />
        </Modal>
      )}

      {/* 인쇄 전용: 화면에서는 숨기고, 인쇄/PDF 저장할 때만 보여서 창으로 보던 내용이 함께 출력된다 */}
      <div className="print-only">
        {unfinished.length > 0 && (
          <section className="print-section">
            <h2>아직 남은 일</h2>
            <ShortfallList items={unfinished} />
          </section>
        )}
        <section className="print-section">
          <h2>체크한 과목 한눈에 보기</h2>
          <CourseOverview state={state} result={result} />
        </section>
      </div>

      <BackupPanel state={state} onImport={onImport} />

      <div className="button-row">
        <button className="button secondary" onClick={() => window.print()}>인쇄 / PDF 저장</button>
      </div>
    </main>
  );
}
