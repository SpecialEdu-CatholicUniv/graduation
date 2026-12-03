import Icon from "./Icon.jsx";
import logo from "../assets/favicon.png";
import { GRADUATION_INFO_URL } from "../rules/requirements.js";

// 모든 화면 맨 위에 보이는 상단 바. 왼쪽은 학교 로고와 앱 이름, 오른쪽은 버튼들이다. (본문과 같은 폭에 맞춘다)
// - 로고·앱 이름, 처음으로: 입력을 모두 지우고 입학년도·이수 유형 선택 화면으로 돌아간다 (이미 시작한 뒤에만 눌림)
// - 졸업요건 확인: 학과 학사정보 페이지를 새 탭으로 연다
// - 화면 모드: 다크모드 ↔ 밝은 화면 전환
// - onHome: 로고·앱 이름과 "처음으로" 버튼이 함께 쓴다. 아직 시작 전이면 null
// - theme: 현재 모드 ("dark" | "light"), onToggleTheme: 전환 버튼
export default function TopBar({ onHome, theme, onToggleTheme }) {
  const isDark = theme === "dark";
  // 돌아갈 곳이 없는 화면(안내·시작 설정)에서는 누를 수 없는 이름표로만 보여준다.
  const Brand = onHome ? "button" : "div";

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <Brand className="topbar-brand" {...(onHome && { type: "button", onClick: onHome, title: "처음으로" })}>
          <img src={logo} alt="" width="32" height="32" />
          <span className="brand-text">
            <span className="brand-dept">가톨릭대학교 특수교육과</span>
            <span className="brand-name">
              <span>졸업사정</span> <span>자가체크</span>
            </span>
          </span>
        </Brand>

        <div className="topbar-group">
          {onHome && (
            // 좁은 화면에서는 글자를 숨기고 아이콘만 보여준다.
            <button className="pill home-button" onClick={onHome} aria-label="처음으로" title="처음으로">
              <Icon name="home" />
              <span className="wide-only">처음으로</span>
            </button>
          )}
          <a className="pill" href={GRADUATION_INFO_URL} target="_blank" rel="noopener noreferrer">
            졸업요건 확인
            <Icon name="external" size={14} />
          </a>
          <button
            className="pill icon-only"
            onClick={onToggleTheme}
            aria-label={isDark ? "밝은 화면으로 바꾸기" : "다크모드로 바꾸기"}
            title={isDark ? "밝은 화면으로" : "다크모드로"}
          >
            <Icon name={isDark ? "sun" : "moon"} size={18} />
          </button>
        </div>
      </div>
    </header>
  );
}
