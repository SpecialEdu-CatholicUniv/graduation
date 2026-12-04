// ============================================================
// 요건별 한 줄 요약 문구 (현황 화면에서 요건 이름 아래에 보여준다)
// 예: "기초교양 → 9 / 13학점"
// ============================================================

import { TOTAL_REQUIRED_CREDITS, specialEducation, jobEducation, teaching } from "../rules/requirements.js";

// 요건 하나(evaluateGraduation 결과의 requirements 항목)를 한 줄 문구로 요약한다.
export function summarizeRequirement(requirement) {
  const { id, completed, detail } = requirement;

  switch (id) {
    case "totalCredits":
      return `${detail.earned} / ${TOTAL_REQUIRED_CREDITS}학점 · ` +
        detail.grades.map((grade) => `${grade.label.replace("과목 평균", "")} 평균 ${grade.completed ? "충족" : "미확인"}`).join(" · ");

    case "basicLiberal":
    case "coreLiberal":
      if (detail.allConfirmed) return "요건을 모두 만족했다고 체크함";
      return `${detail.earnedCredits} / ${detail.requiredCredits}학점`;

    case "foreignLanguage":
      if (detail.allConfirmed) return "요건을 모두 만족했다고 체크함";
      return `학과 ${detail.earnedCredits} / ${detail.requiredCredits}학점 · ` +
        (detail.exempt ? "교양 면제·해외 이수" : `교양 ${detail.liberalCredits} / ${detail.liberalRequired}학점`);

    case "majorBasic": {
      const slotText = detail.slots.map((slot) => `${slot.label} ${slot.completed ? "이수" : "미이수"}`);
      const requiredText = detail.requiredCourseChecked ? "필수 과목 이수" : "필수 과목 미이수";
      const secondText = detail.needsSecondMajorBasic ? [`복수전공 ${detail.secondMajorBasicDone ? "이수" : "미이수"}`] : [];
      return [requiredText, ...slotText, ...secondText].join(" · ");
    }

    case "subjectArea":
      return summarizeSubjectArea(detail);

    case "secondMajor":
      return summarizeSubjectArea(detail);

    case "specialEducation":
      return `기본이수 ${detail.basicCourseCount} / ${specialEducation.basicCourses}과목 · 합계 ${detail.totalCredits} / ${specialEducation.totalCredits}학점`;

    case "teaching":
      return `소양 ${detail.literacyCredits}/${teaching.literacyCredits} · 이론 ${detail.theoryCredits}/${teaching.theoryCredits} · 실습 ${detail.practiceCourseCount}/${detail.requiredPractice.courses}과목`;

    case "certification":
      return completed ? "통과" : "아직 통과하지 않음";

    default:
      return "";
  }
}

// ===== 아직 남은 일 =====

// 목표에 못 미치면 "○○ N학점"(부족한 만큼) 문구를, 충분하면 null을 돌려준다.
function shortOf(label, value, target, unit) {
  return value < target ? `${label} ${target - value}${unit}` : null;
}

// 미이수 요건 하나에 대해 "무엇이 부족한지"를 문장 목록으로 돌려준다. (이수한 요건이면 빈 목록)
export function describeShortfalls(requirement) {
  const { id, completed, detail } = requirement;
  if (completed) return [];

  const lines = [];

  switch (id) {
    case "totalCredits":
      lines.push(shortOf("총 이수 학점", detail.earned, TOTAL_REQUIRED_CREDITS, "학점"));
      for (const grade of detail.grades) {
        if (!grade.completed) lines.push(`${grade.label} ${grade.standard}을 만족하는지 확인해 주세요`);
      }
      break;

    case "basicLiberal":
      if (detail.missing.length > 0) lines.push(`과목: ${detail.missing.join(", ")}`);
      else lines.push("기초교양 과목 목록이 비어 있어요");
      break;

    case "coreLiberal": {
      for (const area of detail.areas) lines.push(shortOf(area.name, area.earned, area.minCredits, "학점"));
      // 영역별 최소는 채웠는데 전체 학점이 모자란 경우
      lines.push(shortOf("중핵교양 전체", detail.earnedCredits, detail.requiredCredits, "학점"));
      break;
    }

    case "foreignLanguage":
      lines.push(shortOf("학과 외국어 강의 최소이수학점", detail.earnedCredits, detail.requiredCredits, "학점"));
      if (!detail.exempt) lines.push(shortOf("교양·전공기초 외국어 강의(A·B형)", detail.liberalCredits, detail.liberalRequired, "학점"));
      lines.push("이수하지 않으면 수료·졸업이 불가능해요");
      break;

    case "majorBasic":
      if (!detail.requiredCourseChecked) lines.push("장애의이해와재활");
      for (const slot of detail.slots) if (!slot.completed) lines.push(`${slot.label} 과목`);
      if (!detail.secondMajorBasicDone) lines.push("복수전공 전공기초 과목");
      break;

    case "subjectArea":
    case "secondMajor":
      lines.push(...describeSubjectAreaShortfalls(detail));
      break;

    case "specialEducation":
      if (detail.missingRequired.length > 0) lines.push(`필수: ${detail.missingRequired.join(", ")}`);
      lines.push(shortOf("기본이수과목", detail.basicCourseCount, specialEducation.basicCourses, "과목"));
      lines.push(shortOf("전체 학점", detail.totalCredits, specialEducation.totalCredits, "학점"));
      break;

    case "teaching":
      if (detail.missingRequired.length > 0) lines.push(`필수: ${detail.missingRequired.join(", ")}`);
      lines.push(shortOf("교직소양", detail.literacyCredits, teaching.literacyCredits, "학점"));
      lines.push(shortOf("교직이론", detail.theoryCredits, teaching.theoryCredits, "학점"));
      lines.push(shortOf("교육실습", detail.practiceCourseCount, detail.requiredPractice.courses, "과목"));
      for (const item of detail.counts.items) {
        if (item.blocksCompletion) lines.push(shortOf(item.label, item.count, item.requiredCount, "회"));
      }
      break;

    case "certification":
      lines.push("졸업 인증(한국사 3급 이상 등) 중 하나를 통과해야 해요");
      break;
  }

  return lines.filter(Boolean);
}

// 아직 이수하지 못한 요건과 그 이유. ("아직 남은 일" 화면과 인쇄에서 쓴다)
export function listUnfinished(requirements, usesJobEducation) {
  return requirements
    .filter((requirement) => !requirement.completed)
    .map((requirement) => ({
      id: requirement.id,
      title: requirement.id === "subjectArea" && usesJobEducation ? "직업교육" : requirement.title,
      lines: describeShortfalls(requirement),
    }));
}

// 부족한 점 문장을 화면에서 읽기 좋게 나눈다.
//  - "교직이론 12학점"      → { label: "교직이론", amount: "12학점" }  (모자란 양)
//  - "필수: 과목A, 과목B"   → { label: "필수", courses: ["과목A", "과목B"] }
//  - 그 밖의 안내 문장       → { text }
export function splitShortfall(line) {
  const list = line.match(/^([^:]+): (.+)$/);
  if (list) return { label: list[1], courses: list[2].split(", ") };

  const amount = line.match(/^(.+) (\d+(?:학점|과목|회))$/);
  if (amount) return { label: amount[1], amount: amount[2] };

  return { text: line };
}

// 표시과목·제2전공 요건의 부족한 점을 이수 유형에 맞게 정리한다.
function describeSubjectAreaShortfalls(detail) {
  // 제2전공 과목 영역(교과교육·특수교육 교육과정)에서 아직 체크하지 않은 과목
  const areaLines = [
    detail.subjectEducation?.missing.length > 0 ? `교과교육영역: ${detail.subjectEducation.missing.join(", ")}` : null,
    detail.specialCurriculum?.missing.length > 0 ? `특수교육 교육과정영역: ${detail.specialCurriculum.missing.join(", ")}` : null,
  ];

  // 제2전공 학과를 고른 경우: 기본이수 항목, 총 이수학점, 과목 영역
  if (detail.byDepartment) {
    const requirementsLine = detail.requirementsMet ? null : "제2전공 졸업요건(졸업시험 등) 충족 체크가 필요해요";
    // 학과 사무실 확인은 다른 항목을 모두 대신하므로 남은 일이 없다.
    if (detail.confirmed) return [];
    return [
      requirementsLine,
      detail.basic.missingRequired.length > 0 ? `제2전공 필수: ${detail.basic.missingRequired.join(", ")}` : null,
      shortOf("제2전공 기본이수", detail.basic.earnedCredits, detail.basic.requiredCredits, "학점"),
      detail.requiredTotal > 0
        ? shortOf("제2전공 총 이수학점", detail.earnedTotal, detail.requiredTotal, "학점")
        : "제2전공 총 이수학점 기준을 입력해 주세요",
      ...areaLines,
    ];
  }

  if (detail.selfCheck) return [detail.confirmed ? null : "제2전공 학과에 이수 기준을 확인해 주세요", ...areaLines];

  if (detail.entered) {
    return [
      shortOf("제2전공 기본이수", detail.entered.basic, detail.required.basicCredits, "학점"),
      shortOf("제2전공 전체", detail.entered.total, detail.required.credits, "학점"),
      ...areaLines,
    ];
  }

  return [
    detail.missingRequired.length > 0 ? `필수: ${detail.missingRequired.join(", ")}` : null,
    shortOf("기본이수과목", detail.basicCourseCount, jobEducation.basicCourses, "과목"),
    shortOf("교과교육영역", detail.subjectEducationCredits, jobEducation.subjectEducationCredits, "학점"),
    shortOf("교육과정영역", detail.curriculumCredits, jobEducation.curriculumCredits, "학점"),
    shortOf("직업교육 전체", detail.totalCredits, jobEducation.totalCredits, "학점"),
  ];
}

// 표시과목 요건은 이수 유형에 따라 내용이 달라서 따로 요약한다.
//  - 직업교육: 기본이수 과목 수와 학점 합계
//  - 복수전공(직접 체크): 학과 확인 여부
//  - 부전공: 입력한 제2전공 학점
function summarizeSubjectArea(detail) {
  if (detail.byDepartment && detail.confirmed) return `${detail.department.department} 사무실 확인 완료`;
  if (detail.byDepartment && !detail.requirementsMet) return `${detail.department.department} 졸업요건(졸업시험 등) 충족 체크 필요`;
  // 직접 체크 방식: 학과 확인은 했지만 과목 영역 체크가 남은 경우
  const areasPending = detail.subjectEducation?.completed === false || detail.specialCurriculum?.completed === false;
  if (detail.confirmed && areasPending) return "제2전공 필수 과목 체크 필요";

  if (detail.byDepartment) {
    const totalText = detail.requiredTotal > 0 ? `${detail.earnedTotal} / ${detail.requiredTotal}학점` : "총 학점 기준 미입력";
    return `${detail.department.department} 기본이수 ${detail.basic.earnedCredits} / ${detail.basic.requiredCredits}학점 · ${totalText}`;
  }
  if (detail.selfCheck) {
    return detail.completed ? "학과 확인 완료" : "제2전공 학과에 문의해서 확인해 주세요";
  }
  if (detail.entered) {
    return `제2전공 ${detail.entered.total} / ${detail.required.credits}학점`;
  }
  return `기본이수 ${detail.basicCourseCount} / ${jobEducation.basicCourses}과목 · 합계 ${detail.totalCredits} / ${jobEducation.totalCredits}학점`;
}
