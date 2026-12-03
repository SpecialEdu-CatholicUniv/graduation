import Icon from "./Icon.jsx";
import { parseStudentStateText } from "../storage/studentStorage.js";

// "파일에서 불러오기" 버튼. 저장해 둔 파일을 골라 입력을 되살린다. (현황 화면의 제목 줄과 저장 카드에서 함께 쓴다)
// - onImport(newState): 불러온 입력을 앱에 적용
// - onMessage(text): 결과 안내 문구를 보여줄 곳
// - className: 버튼 모양 (놓이는 자리마다 다르다)
// - icon, iconSize, iconClassName: 글자 앞에 붙일 아이콘
export default function ImportFileButton({ onImport, onMessage, className = "button small secondary", icon, iconSize = 16, iconClassName }) {
  // 선택한 파일을 읽어 입력을 되살린다. 올바른 파일이 아니면 안내만 한다.
  async function importFile(event) {
    const file = event.target.files[0];
    event.target.value = ""; // 같은 파일을 다시 골라도 동작하도록 비운다
    if (!file) return;

    const restored = parseStudentStateText(await file.text());
    if (restored === null) {
      onMessage("이 파일은 불러올 수 없어요. 이 앱에서 저장한 파일인지 확인해 주세요.");
      return;
    }

    if (!window.confirm("지금 입력한 내용이 파일의 내용으로 바뀝니다. 계속할까요?")) return;
    onImport(restored);
    onMessage("파일에서 불러왔어요.");
  }

  return (
    <label className={`${className} file-button`}>
      {icon && (
        <span className={iconClassName}>
          <Icon name={icon} size={iconSize} />
        </span>
      )}
      파일에서 불러오기
      <input type="file" accept="application/json,.json" onChange={importFile} />
    </label>
  );
}
