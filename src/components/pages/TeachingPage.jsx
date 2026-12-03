import RequirementPage from "../RequirementPage.jsx";
import CourseCheckRow from "../CourseCheckRow.jsx";
import StatusLine from "../StatusLine.jsx";
import { setCourseChecked, isChecked } from "../courseHelpers.js";
import { teachingCourses, teachingExclusiveGroups, teachingRequiredChoiceGroups } from "../../rules/courses.js";
import { teaching, countRequirements } from "../../rules/requirements.js";
import { isCourseAvailableForTrack, isCourseRequired } from "../../logic/utils.js";

// 요건 8: 교직과정 화면.
// 교직소양 6학점 + 교직이론 12학점 + 교육실습 + 횟수 요건(적성검사·심폐소생술 등)을 확인한다.
export default function TeachingPage({ requirement, state, onChange, onBack }) {
  const detail = requirement.detail;

  // "하나만 선택" 묶음(교직실무 2학점 / 1학점)에서 다른 과목이 이미 체크되어 있으면 true.
  // 이 경우 이 과목은 체크할 수 없게 막는다. (먼저 다른 쪽 체크를 풀어야 바꿀 수 있다)
  function isBlockedByExclusiveCourse(code) {
    const group = teachingExclusiveGroups.find((codes) => codes.includes(code));
    if (!group) return false;
    return group.some((otherCode) => otherCode !== code && isChecked(state, otherCode));
  }

  // "둘 중 하나"가 필수인 과목(교직실무)이면 true. 필수 표시를 붙이는 데 쓴다.
  function isRequiredChoiceCourse(code) {
    return teachingRequiredChoiceGroups.some((group) => group.codes.includes(code));
  }

  // 교직실무 두 과목 줄에 붙일 짧은 안내. "둘 중 하나만 이수"는 묶음 위의 제목에서 한 번만 알려주므로 여기서는 반복하지 않는다.
  function noteForChoiceCourse(code) {
    return code === "04718" ? "(이전 학번 이수자용)" : "";
  }

  // 횟수 요건 입력값을 바꾼다.
  function changeCount(id, count) {
    onChange({ counts: { ...state.counts, [id]: Math.max(0, count) } });
  }

  // 영역별 과목 목록
  const sections = [
    { title: "교직소양영역", group: "literacy", hint: `${teaching.literacyCredits}학점 이상` },
    { title: "교직이론영역", group: "theory", hint: `${teaching.theoryCredits}학점 이상` },
  ];

  return (
    <RequirementPage title={requirement.title} completed={requirement.completed} onBack={onBack}>
      <section className="card">
        <h2>이수 현황</h2>
        <StatusLine label="교직소양" value={detail.literacyCredits} target={teaching.literacyCredits} unit="학점" />
        <StatusLine label="교직이론" value={detail.theoryCredits} target={teaching.theoryCredits} unit="학점" />
        <StatusLine label="교육실습 과목" value={detail.practiceCourseCount} target={detail.requiredPractice.courses} unit="과목" />
        <StatusLine label="교육실습 학점" value={detail.practiceCredits} target={detail.requiredPractice.credits} unit="학점" />
        {detail.missingRequired.length > 0 && (
          <div className="notice warn">아직 이수하지 않은 필수 과목: {detail.missingRequired.join(", ")}</div>
        )}
      </section>

      {sections.map((section) => (
        <section key={section.group} className="card">
          <div className="section-head">
            <h2>{section.title}</h2>
            <span className="meta">{section.hint}</span>
          </div>
          <ul className="check-list">
            {/* 일반 과목: 교직실무처럼 "둘 중 하나"인 과목은 빼고 먼저 보여준다 */}
            {teachingCourses
              .filter((course) => course.group === section.group && !isRequiredChoiceCourse(course.code))
              .map((course) => (
                <li key={course.code}>
                  <CourseCheckRow
                    course={{ ...course, required: isCourseRequired(course, state.admissionYear) }}
                    checked={isChecked(state, course.code)}
                    onToggle={(value) => setCourseChecked(state, onChange, course.code, value)}
                  />
                </li>
              ))}

            {/* "둘 중 하나는 필수"인 과목(교직실무)은 맨 아래에 구분선으로 묶는다. 필수·하나만 이수는 제목에서 한 번만 알려준다. */}
            {teachingCourses.some((course) => course.group === section.group && isRequiredChoiceCourse(course.code)) && (
              <li className="choice-group">
                <p className="choice-caption">
                  교직실무(특수교육) · 둘 중 하나만 이수 <span className="badge">필수</span>
                </p>
                <ul className="check-list">
                  {teachingCourses
                    .filter((course) => course.group === section.group && isRequiredChoiceCourse(course.code))
                    .map((course) => (
                      <li key={course.code}>
                        <CourseCheckRow
                          course={course}
                          checked={isChecked(state, course.code)}
                          onToggle={(value) => setCourseChecked(state, onChange, course.code, value)}
                          disabled={isBlockedByExclusiveCourse(course.code)}
                          note={noteForChoiceCourse(course.code)}
                        />
                      </li>
                    ))}
                </ul>
              </li>
            )}
          </ul>
        </section>
      ))}

      <section className="card">
        <div className="section-head">
          <h2>교육실습영역</h2>
          <span className="meta">
            {detail.requiredPractice.courses}과목 {detail.requiredPractice.credits}학점 이상
          </span>
        </div>
        <ul className="check-list">
          {teachingCourses
            .filter((course) => course.group === "practice" && isCourseAvailableForTrack(course, state.trackId))
            .map((course) => (
              <li key={course.code}>
                <CourseCheckRow
                  course={course}
                  checked={isChecked(state, course.code)}
                  onToggle={(value) => setCourseChecked(state, onChange, course.code, value)}
                />
              </li>
            ))}
        </ul>
      </section>

      <section className="card">
        <h2>횟수로 확인하는 항목</h2>
        <p className="help">지금까지 받은 횟수를 입력하세요.</p>
        <div className="notice warn">
          ⚠ 입력하는 수고를 줄이려고 기본값을 모두 채운 횟수로 해 두었어요. 실제로 모두 받았는지 반드시 확인하고, 다르면 숫자를 고쳐 주세요.
        </div>
        {detail.counts.items.map((item) => {
          const rule = countRequirements.find((requirementItem) => requirementItem.id === item.id);
          return (
            <div key={item.id} className="count-row">
              <span className="grow">
                {item.label}
                {rule.note && <span className="meta"> ({rule.note})</span>}
              </span>
              <input
                className="input narrow"
                type="number"
                min="0"
                inputMode="numeric"
                value={item.count}
                onChange={(e) => changeCount(item.id, Number(e.target.value) || 0)}
              />
              <span className={`status ${item.completed ? "done" : "todo"}`}>
                {item.count} / {item.requiredCount}회
              </span>
            </div>
          );
        })}

        {/* 마지막 학기에 받는 항목은 완료 조건에서는 빠지지만, 반드시 받아야 한다는 경고를 계속 보여준다 */}
        {countRequirements
          .filter((rule) => rule.warning)
          .map((rule) => (
            <div key={rule.id} className="notice warn">⚠ {rule.warning}</div>
          ))}
      </section>
    </RequirementPage>
  );
}
