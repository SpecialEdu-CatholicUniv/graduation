import { useState } from "react";
import ConfirmModal from "./ConfirmModal.jsx";

// 켤 때 한 번 더 되묻는 체크박스. 되묻는 창에서 "네, 확실합니다"를 눌러야 체크되고, 끌 때는 바로 풀린다.
// - checked: 체크 여부, onChange(checked): 바뀔 때, question: 되묻는 문장
export default function ConfirmCheckbox({ checked, onChange, question }) {
  const [isAsking, setIsAsking] = useState(false);

  return (
    <>
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => (event.target.checked ? setIsAsking(true) : onChange(false))}
      />
      {isAsking && (
        <ConfirmModal
          message={question}
          onYes={() => {
            onChange(true);
            setIsAsking(false);
          }}
          onNo={() => setIsAsking(false)}
        />
      )}
    </>
  );
}
