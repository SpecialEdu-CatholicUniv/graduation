import { useState } from "react";
import { serializeStudentState } from "../storage/studentStorage.js";
import Icon from "./Icon.jsx";
import ImportFileButton from "./ImportFileButton.jsx";

// 입력 내용을 파일로 저장하거나(내보내기), 저장해 둔 파일에서 되살린다(불러오기).
// 서버가 없어서 입력이 이 브라우저에만 저장되므로, 다른 기기나 브라우저로 옮길 때 사용한다.
// - state: 학생 입력 상태
// - onImport(newState): 불러온 입력을 앱에 적용
export default function BackupPanel({ state, onImport }) {
  const [message, setMessage] = useState("");

  // 현재 입력을 JSON 파일로 내려받는다. 파일 이름 예: graduation-2023.json
  function exportFile() {
    const blob = new Blob([serializeStudentState(state)], { type: "application/json" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = `graduation-${state.admissionYear}.json`;
    link.click();

    URL.revokeObjectURL(url);
    setMessage(""); // 이전의 불러오기 안내는 지운다
  }

  return (
    <section className="card no-print">
      <h2>입력 내용 저장하기</h2>
      {/* 저장·불러오기를 같은 크기의 큰 버튼 두 개로 나란히 놓는다 */}
      <div className="save-actions">
        <button type="button" className="save-tile" onClick={exportFile}>
          <span className="save-icon"><Icon name="download" size={20} /></span>
          파일로 저장
        </button>
        <ImportFileButton className="save-tile" icon="upload" iconClassName="save-icon" iconSize={20} onImport={onImport} onMessage={setMessage} />
      </div>

      {message && <p className="help">{message}</p>}
    </section>
  );
}
