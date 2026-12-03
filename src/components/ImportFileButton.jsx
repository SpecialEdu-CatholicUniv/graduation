import { useState } from "react";
import Icon from "./Icon.jsx";
import ConfirmModal from "./ConfirmModal.jsx";
import NoticeModal from "./NoticeModal.jsx";
import { parseStudentStateText } from "../storage/studentStorage.js";

// "파일에서 불러오기" 버튼. 저장해 둔 파일을 골라 입력을 되살린다. (현황 화면의 제목 줄과 저장 카드에서 함께 쓴다)
// 불러오기 전 확인과 결과 안내는 앱의 창으로 보여준다. (파일을 고르는 창만 기기의 것을 쓴다)
// - onImport(newState): 불러온 입력을 앱에 적용
// - className: 버튼 모양 (놓이는 자리마다 다르다)
// - icon, iconSize, iconClassName: 글자 앞에 붙일 아이콘
export default function ImportFileButton({ onImport, className = "button small secondary", icon, iconSize = 16, iconClassName }) {
  const [pendingState, setPendingState] = useState(null); // 읽은 파일의 입력. 확인을 기다리는 동안 담아 둔다
  const [notice, setNotice] = useState(""); // 결과 안내 창의 문장

  // 선택한 파일을 읽는다. 올바른 파일이면 바꿀지 되묻고, 아니면 안내만 한다.
  async function importFile(event) {
    const file = event.target.files[0];
    event.target.value = ""; // 같은 파일을 다시 골라도 동작하도록 비운다
    if (!file) return;

    const restored = parseStudentStateText(await file.text());
    if (restored === null) {
      setNotice("이 파일은 불러올 수 없어요.\n이 앱에서 저장한 파일인지 확인해 주세요.");
      return;
    }

    setPendingState(restored);
  }

  // 확인 창에서 "불러오기"를 눌렀을 때: 입력을 파일의 내용으로 바꾼다.
  function applyImport() {
    onImport(pendingState);
    setPendingState(null);
    setNotice("파일에서 불러왔어요.");
  }

  return (
    <>
      <label className={`${className} file-button`}>
        {icon && (
          <span className={iconClassName}>
            <Icon name={icon} size={iconSize} />
          </span>
        )}
        파일에서 불러오기
        <input type="file" accept="application/json,.json" onChange={importFile} />
      </label>

      {pendingState && (
        <ConfirmModal
          message={"지금 입력한 내용이\n**파일의 내용**으로 바뀝니다. 계속할까요?"}
          yesLabel="불러오기"
          noLabel="취소"
          onYes={applyImport}
          onNo={() => setPendingState(null)}
        />
      )}
      {notice && <NoticeModal message={notice} onClose={() => setNotice("")} />}
    </>
  );
}
