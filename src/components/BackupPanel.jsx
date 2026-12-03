import { serializeStudentState } from "../storage/studentStorage.js";
import Icon from "./Icon.jsx";
import ImportFileButton from "./ImportFileButton.jsx";

// 입력 내용을 파일로 저장하거나(내보내기), 저장해 둔 파일에서 되살린다(불러오기).
// 서버가 없어서 입력이 이 브라우저에만 저장되므로, 다른 기기나 브라우저로 옮길 때 사용한다.
// - state: 학생 입력 상태
// - onImport(newState): 불러온 입력을 앱에 적용
export default function BackupPanel({ state, onImport }) {
  // 현재 입력을 JSON 파일로 내려받는다. 파일 이름 예: graduation-2023.json
  function exportFile() {
    const blob = new Blob([serializeStudentState(state)], { type: "application/json" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = `graduation-${state.admissionYear}.json`;
    link.click();

    URL.revokeObjectURL(url);
  }

  return (
    <section className="card panel no-print">
      <div className="panel-head">
        <h2>입력 내용 저장하기</h2>
      </div>
      {/* 저장·불러오기를 요건 목록과 같은 모양의 두 줄로 놓는다 */}
      <div className="menu-list">
        <button type="button" className="menu-row" onClick={exportFile}>
          <span className="menu-icon"><Icon name="download" size={18} /></span>
          파일로 저장
        </button>
        <ImportFileButton className="menu-row" icon="upload" iconClassName="menu-icon" iconSize={18} onImport={onImport} />
      </div>
    </section>
  );
}
