import Icon from "./Icon.jsx";

// "결과 확인" 화면(아직 남은 일 / 체크한 과목)의 공통 틀. 요건 체크 화면처럼 위에 돌아가기 버튼 줄과 제목이 있다.
// - title: 화면 제목
// - onBack: 현황 화면으로 돌아가기
export default function ReportPage({ title, onBack, children }) {
  return (
    <main className="screen">
      <div className="page-toolbar">
        <button className="pill" onClick={onBack}>
          <Icon name="arrowLeft" />
          현황으로
        </button>
      </div>

      <header className="page-title">
        <h1>{title}</h1>
      </header>

      {children}

      <div className="button-row">
        <button className="button primary" onClick={onBack}>현황으로</button>
      </div>
    </main>
  );
}
