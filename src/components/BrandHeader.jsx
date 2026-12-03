import logo from "../assets/favicon.png";

// 안내 화면과 시작 설정 화면의 머리글: 학과 이름, 앱 이름, 설명을 한 판에 담는다.
// 현황 화면의 제목 판(title-panel)과 같은 모양이며, 뒤의 학교 로고는 장식이다.
// - children: 앱 이름 아래의 설명 문장
export default function BrandHeader({ children }) {
  return (
    <header className="screen-header">
      <div className="title-panel brand-panel">
        <img className="title-mark no-print" src={logo} alt="" />
        <div className="tag-list title-meta">
          <span className="tag">가톨릭대학교 특수교육과</span>
        </div>
        <h1>
          졸업사정 <span className="keep-together">자가체크</span>
        </h1>
        <p className="lead">{children}</p>
      </div>
    </header>
  );
}
