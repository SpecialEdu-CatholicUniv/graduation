import { GRADUATION_INFO_URL, departmentContact } from "../rules/requirements.js";
import { getTrack } from "../logic/utils.js";

// 링크로 접속하면 항상 맨 처음에 보이는 안내 화면.
// 이 페이지가 참고용이라는 점과, 정확한 내용은 홈페이지·학과 조교에게 확인해야 한다는 점을 먼저 알린다.
// - savedState: 이 브라우저에 저장된 이전 입력 (없으면 null). 있으면 "이어서 하기" 버튼을 함께 보여준다.
// - onStart: 시작(또는 이어서 하기) 버튼
// - onStartFresh: 저장된 입력이 있을 때의 "새로 시작하기" 버튼
export default function IntroScreen({ savedState, onStart, onStartFresh }) {
  const savedLabel = savedState ? `${savedState.admissionYear}학번 · ${getTrack(savedState.trackId).label}` : "";

  return (
    <main className="screen">
      <header className="screen-header">
        <p className="eyebrow">가톨릭대학교 특수교육과</p>
        <h1>졸업사정 자가체크</h1>
        <p className="lead">
          이 페이지는 가톨릭대학교 특수교육과 학생들의 졸업사정을 돕기 위한 페이지입니다.
        </p>
      </header>

      <section className="card">
        <h2>시작하기 전에 꼭 읽어 주세요</h2>
        <ul className="notice-list">
          <li>
            <strong>참고용으로만 사용해 주세요.</strong>
            <span>졸업 요건을 계산하는 방식에 오류가 있을 수 있어요. 이 결과가 졸업을 보장하지 않습니다.</span>
          </li>
          <li>
            <strong>정확한 내용은 꼭 확인해 주세요.</strong>
            <span>
              <a href={GRADUATION_INFO_URL} target="_blank" rel="noopener noreferrer">학과 홈페이지의 졸업 요건</a>을
              확인하고, 학과 조교님께 상담을 받아 주세요.
            </span>
          </li>
          <li>
            <strong>입력한 내용은 내 기기에만 저장돼요.</strong>
            <span>서버로 전송되지 않고, 이 브라우저에만 저장됩니다.</span>
          </li>
        </ul>

        <p className="help">
          학과 사무실 {departmentContact.phone} · {departmentContact.email}
        </p>
      </section>

      {savedState ? (
        <div className="button-row">
          <button className="button secondary" onClick={onStartFresh}>새로 시작하기</button>
          <button className="button primary" onClick={onStart}>이어서 하기 ({savedLabel})</button>
        </div>
      ) : (
        <div className="button-row">
          <button className="button primary" onClick={onStart}>확인했어요, 시작하기</button>
        </div>
      )}
    </main>
  );
}
