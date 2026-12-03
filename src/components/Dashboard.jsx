import { useState } from "react";
import { describeShortfalls, summarizeRequirement } from "../logic/summary.js";
import { getTrack } from "../logic/utils.js";
import { countRequirements } from "../rules/requirements.js";
import BackupPanel from "./BackupPanel.jsx";
import CourseOverview from "./CourseOverview.jsx";
import ImportFileButton from "./ImportFileButton.jsx";
import Modal from "./Modal.jsx";

// 졸업 요건 전체 현황 화면. 요건별 이수 여부·요약, 전체 진행률, 아직 남은 일을 보여준다.
// - state: 학생 입력 상태
// - result: evaluateGraduation 의 판정 결과
// - availablePageIds: 체크 화면이 준비된 요건 id 목록 (준비된 요건만 눌러서 들어갈 수 있다)
// - onOpenRequirement(id): 요건을 눌렀을 때
// - onImport(newState): 백업 파일에서 불러온 입력을 적용
export default function Dashboard({ state, result, availablePageIds, onOpenRequirement, onImport }) {
  const track = getTrack(state.trackId);
  const [openDialog, setOpenDialog] = useState(null); // 열린 창: "remaining"(아직 남은 일) | "overview"(체크한 과목) | null
  const [importMessage, setImportMessage] = useState(""); // 제목 줄의 "파일에서 불러오기" 결과 안내
  const totalCount = result.requirements.length;
  const progressPercent = Math.round((result.completedCount / totalCount) * 100);

  // 아직 이수하지 못한 요건과 그 이유
  const unfinished = result.requirements
    .map((requirement) => ({ requirement, lines: describeShortfalls(requirement) }))
    .filter((item) => !item.requirement.completed);

  // 이수 여부와 상관없이 계속 알려야 하는 경고 (예: 마지막 학기에 받는 마약류 검사)
  const reminders = countRequirements.filter((rule) => rule.warning && (state.counts[rule.id] ?? 0) < rule.requiredCount);

  // 아직 이수하지 못한 요건과 부족한 내용 목록 (창과 인쇄 화면에서 함께 쓴다)
  function renderShortfalls() {
    return (
      <ul className="shortfall-list">
        {unfinished.map(({ requirement, lines }) => (
          <li key={requirement.id}>
            <strong>{requirement.id === "subjectArea" && track.usesJobEducation ? "직업교육" : requirement.title}</strong>
            {lines.length > 0 && (
              <ul>
                {lines.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
    );
  }

  return (
    <main className="screen">
      <header className="screen-header">
        <p className="eyebrow">{state.admissionYear}학번 · {track.label}</p>
        <div className="title-row">
          <h1>졸업 요건 현황</h1>
          <span className="no-print">
            <ImportFileButton onImport={onImport} onMessage={setImportMessage} />
          </span>
        </div>
        {importMessage && <p className="help" role="status">{importMessage}</p>}
        {track.secondMajor?.selfCheck && <p className="help">{track.secondMajor.notice}</p>}
        <p className="help">이 결과는 참고용이에요. 정확한 내용은 학과 홈페이지를 확인하고 학과 조교님께 상담받아 주세요.</p>
      </header>

      <section className="card">
        <div className="progress-head">
          <strong>{result.completedCount} / {totalCount} 요건 충족</strong>
          <span>{progressPercent}%</span>
        </div>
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
      </section>

      <section className="card">
        <ul className="requirement-list">
          {result.requirements.map((requirement) => {
            const isAvailable = availablePageIds.includes(requirement.id);

            return (
              <li key={requirement.id}>
                <button
                  className="requirement-item"
                  disabled={!isAvailable}
                  onClick={() => onOpenRequirement(requirement.id)}
                >
                  <span className={`status ${requirement.completed ? "done" : "todo"}`}>
                    {requirement.completed ? "이수" : "미이수"}
                  </span>
                  <span className="requirement-text">
                    <span className="requirement-title">{requirement.title}</span>
                    <span className="requirement-summary">
                      {isAvailable ? summarizeRequirement(requirement) : "준비 중"}
                    </span>
                  </span>
                  {isAvailable && <span className="chevron">›</span>}
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      {/* 아직 남은 일 / 체크한 과목은 버튼을 누르면 창으로 보여준다. (인쇄할 때는 아래 print-only 내용이 출력된다) */}
      <div className="action-row no-print">
        {unfinished.length > 0 && (
          <button type="button" className="button secondary" onClick={() => setOpenDialog("remaining")}>
            아직 남은 일 보기
          </button>
        )}
        <button type="button" className="button secondary" onClick={() => setOpenDialog("overview")}>
          체크한 과목 한눈에 보기
        </button>
      </div>

      {openDialog === "remaining" && (
        <Modal
          title="아직 남은 일"
          className="modal-pink"
          onClose={() => setOpenDialog(null)}
          footer={
            <button type="button" className="button primary" onClick={() => setOpenDialog(null)}>
              닫기
            </button>
          }
        >
          {renderShortfalls()}
        </Modal>
      )}

      {openDialog === "overview" && (
        <Modal
          title="체크한 과목 한눈에 보기"
          className="modal-pink"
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
          <section className="card">
            <h2>아직 남은 일</h2>
            {renderShortfalls()}
          </section>
        )}
        <section className="card">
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
