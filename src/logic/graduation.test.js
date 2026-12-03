// ============================================================
// 졸업 판정 로직 테스트
// 실행: npm.cmd test
// 화면 없이 "이렇게 체크하면 이렇게 판정되어야 한다"를 자동으로 확인한다.
// ============================================================

import { test } from "node:test";
import assert from "node:assert/strict";

import { createInitialState } from "./studentState.js";
import { evaluateGraduation } from "./evaluateGraduation.js";
import { getCoreCourseNames, isEnglishCourse } from "../rules/coreCourses.js";

// ----- 테스트용 과목 코드 묶음 -----
// 직업교육 표시과목 39학점: 기본이수 7 + 교과교육 3 + 교육과정 3 (13과목)
const JOB_COURSES = [
  "02706", "02723", "02721", "05062", // 직업재활개론, 전환교육, 직업재활상담, 재활실습 (중복 대상)
  "02728", "04286", "04839", // 지원고용, 재활행정및정책, 직업평가
  "04836", "04837", "04666", // 교과교육론, 교재연구및지도법, 논리및윤리(중복 대상)
  "07068", "07066", "07067", // 교육과정영역 3과목
];

// 특수교육 쪽에서 직접 이수하는 9과목 (기본이수 9과목, 필수인 교육과정론 포함)
const SPECIAL_COURSES = [
  "06039", "04834", "06045", "06043", "06042", "06047", "06048", "06046", "06040",
];

// 교직: 소양 6학점 + 이론 13학점 + 교육실습 2과목
const TEACHING_COURSES = [
  "04782", "06021", "07161", "07160", // 소양: 2 + 2 + 1 + 1 = 6학점
  "00127", "00125", "00123", "00122", "04717", "00126", // 이론: 3 + 2×5 = 13학점
  "04714", "04735", // 교육실습: 교육봉사활동, 학교현장실습(특수교육)
];

// 코드 목록을 체크한 상태를 만든다.
function stateWithChecked(codes, year = 2023, trackId = "first-major") {
  const state = createInitialState(year, trackId);
  for (const code of codes) state.checkedCourses[code] = true;
  return state;
}

// 교과교육영역 3과목을 모두 체크한다.
function checkSubjectEducation(state) {
  state.secondMajorSubjectEducation = { theory: true, materials: true, essay: true };
  return state;
}

// 특수교육 교육과정영역 3과목(9학점)을 체크한다. (부전공·특수 2전공에서만 해당)
function checkSpecialCurriculum(state) {
  for (const code of ["07068", "07066", "07067"]) state.checkedCourses[code] = true;
  return state;
}

// 결과에서 요건 하나를 id로 찾는다.
function findRequirement(result, id) {
  return result.requirements.find((requirement) => requirement.id === id);
}

// ---------- 전체 ----------

test("과목을 하나도 체크하지 않으면, 학점 평균을 입력하기 전까지 아무 요건도 이수로 나오지 않는다", () => {
  const result = evaluateGraduation(createInitialState(2023));
  const completedIds = result.requirements.filter((r) => r.completed).map((r) => r.id);

  assert.deepEqual(completedIds, []);
  assert.equal(result.allCompleted, false);
});

test("총 이수학점 및 학점평균: 130학점 + 전공·교직 평균 기준 만족 체크가 모두 있어야 이수", () => {
  const total = (state) => findRequirement(evaluateGraduation(state), "totalCredits");
  const state = createInitialState(2023);

  state.gradesConfirmed = { major: true, teaching: true };
  assert.equal(total(state).completed, true);

  state.gradesConfirmed = { major: false, teaching: true };
  assert.equal(total(state).completed, false); // 전공 평균 미확인

  state.gradesConfirmed = { major: true, teaching: false };
  assert.equal(total(state).completed, false); // 교직 평균 미확인

  // 총 학점이 부족하면 평균을 체크해도 이수가 아니다
  state.gradesConfirmed = { major: true, teaching: true };
  state.totalCredits = 120;
  assert.equal(total(state).completed, false);
});

// ---------- 전공: 중복 인정 ----------

test("제1전공심화: 직업 13과목 + 특수 9과목을 체크하면 성적표 66학점이 된다", () => {
  const result = evaluateGraduation(stateWithChecked([...JOB_COURSES, ...SPECIAL_COURSES]));

  const special = findRequirement(result, "specialEducation");
  const job = findRequirement(result, "subjectArea");

  assert.equal(job.completed, true, "직업교육 39학점 충족");
  assert.equal(special.completed, true, "직업 중복 5과목 + 특수 9과목 = 14과목 42학점");
  assert.equal(special.detail.totalCredits, 42);
  assert.equal(result.duplication.credits, 15);
  // 중복 인정 과목은 성적표에 한 번만 쌓이므로 과목 코드 기준으로 합친다.
  const unique = new Map([...result.sides.specialSide, ...result.sides.jobSide].map((course) => [course.code, course]));
  assert.equal([...unique.values()].reduce((sum, course) => sum + course.credits, 0), 66);
  assert.equal(findRequirement(result, "majorCredits"), undefined, "전공 학점은 따로 판정하지 않는다");
});

test("전공 요건 순서: 직업교육 유형은 직업교육→특수교육→제2전공, 그 외는 특수교육→표시과목", () => {
  const majorOrder = (trackId) =>
    evaluateGraduation(stateWithChecked([], 2023, trackId))
      .requirements.map((requirement) => requirement.id)
      .filter((id) => ["subjectArea", "specialEducation", "secondMajor"].includes(id));

  assert.deepEqual(majorOrder("first-major"), ["subjectArea", "specialEducation"]);
  assert.deepEqual(majorOrder("double-vocational"), ["subjectArea", "specialEducation", "secondMajor"]);
  assert.deepEqual(majorOrder("minor"), ["specialEducation", "subjectArea"]);
  assert.deepEqual(majorOrder("double-special"), ["specialEducation", "subjectArea"]);
});

test("필수 과목(특수교육교육과정론)을 빼면 특수교육이 미완료이다", () => {
  const codes = [...JOB_COURSES, ...SPECIAL_COURSES.filter((code) => code !== "06045")];
  const special = findRequirement(evaluateGraduation(stateWithChecked(codes)), "specialEducation");

  assert.equal(special.completed, false);
  assert.deepEqual(special.detail.missingRequired, ["특수교육교육과정론"]);
});

test("중복과목은 5과목·15학점을 넘으면 초과로 분류된다", () => {
  // 직업교육 중복과목 5개 + 진단평가를 직업교육에서 선택 = 중복과목 6개
  const state = stateWithChecked([...JOB_COURSES, ...SPECIAL_COURSES, "06044"]);
  state.diagnosisAssignedTo = "job";

  const { duplication } = evaluateGraduation(state);
  assert.equal(duplication.accepted.length, 5);
  assert.equal(duplication.credits, 15);
  assert.equal(duplication.overflow.length, 1);
  assert.equal(duplication.overflow[0].name, "재활실습", "목록 순서상 마지막 중복과목이 초과분이 된다");
});

test("진단평가는 선택한 쪽의 기본이수로만 인정된다", () => {
  const special = (state) => findRequirement(evaluateGraduation(state), "specialEducation").detail;
  const job = (state) => findRequirement(evaluateGraduation(state), "subjectArea").detail;

  const toSpecial = stateWithChecked(["06044"]);
  toSpecial.diagnosisAssignedTo = "special";
  assert.equal(special(toSpecial).basicCourseCount, 1);
  assert.equal(job(toSpecial).basicCourseCount, 0);

  const toJob = stateWithChecked(["06044"]);
  toJob.diagnosisAssignedTo = "job";
  assert.equal(special(toJob).basicCourseCount, 0);
  assert.equal(job(toJob).basicCourseCount, 1);
});

test("진단평가를 직업교육에서 선택하면 특수교육에는 중복과목으로만 들어간다", () => {
  const state = stateWithChecked(["06044"]);
  state.diagnosisAssignedTo = "job";

  const result = evaluateGraduation(state);
  const special = findRequirement(result, "specialEducation").detail;

  assert.equal(special.basicCourseCount, 0, "특수교육 기본이수로는 세지 않는다");
  assert.equal(special.courseCount, 1, "특수교육 전체 과목에는 중복과목으로 들어온다");
  assert.equal(result.duplication.accepted.length, 1);
  assert.equal(result.duplication.accepted[0].code, "06044");
});

test("진단평가를 특수교육 기본이수로 선택하면 직업교육·중복과목에는 들어가지 않는다", () => {
  const state = stateWithChecked(["06044"]);
  state.diagnosisAssignedTo = "special";

  const result = evaluateGraduation(state);
  assert.equal(findRequirement(result, "subjectArea").detail.courseCount ?? 0, 0);
  assert.equal(findRequirement(result, "subjectArea").detail.totalCredits, 0);
  assert.equal(result.duplication.accepted.length, 0);
});

test("부전공: 제2전공 학점 입력으로 표시과목을 판정하고, 직업교육 과목은 표시과목으로 세지 않는다", () => {
  const state = stateWithChecked([...JOB_COURSES, ...SPECIAL_COURSES], 2023, "minor");
  state.secondMajorCredits = { basic: 21, total: 38 };
  checkSubjectEducation(state); // 교과교육 9학점 + JOB_COURSES의 교육과정영역 9학점 = 최소 18학점

  const result = evaluateGraduation(state);
  assert.equal(findRequirement(result, "subjectArea").completed, true);
  assert.equal(findRequirement(result, "subjectArea").detail.entered.total, 38, "체크한 과목 학점은 입력한 38학점에 더하지 않는다");

  state.secondMajorCredits.total = 0;
  const belowMinimum = findRequirement(evaluateGraduation(state), "subjectArea");
  assert.equal(belowMinimum.detail.entered.total, 18, "최소값에는 영역 과목만 들어가고 다른 직업교육 과목은 세지 않는다");
  assert.equal(belowMinimum.completed, false);
});

test("부전공·복수전공(특수 2전공): 직업교육 중복과목은 일반 특수교육 과목처럼 세고(한도 없음), 그 외 직업 과목은 무시한다", () => {
  for (const trackId of ["minor", "double-special"]) {
    // 중복과목 5개(직업재활개론 등) + 중복이 아닌 직업 과목(지원고용) + 특수교육 9과목
    const state = stateWithChecked(["02706", "02723", "02721", "04666", "05062", "02728", ...SPECIAL_COURSES], 2023, trackId);
    const result = evaluateGraduation(state);
    const special = findRequirement(result, "specialEducation");

    assert.equal(special.detail.courseCount, 14, `${trackId}: 특수 9과목 + 중복과목 5과목`);
    assert.equal(special.detail.totalCredits, 42);
    assert.equal(special.completed, true);
    assert.equal(special.detail.basicCourseCount, 9, "중복과목은 특수교육 기본이수로 세지 않는다");
    assert.equal(result.duplication.accepted.length, 0, "중복 인정 계산(5과목·15학점 한도)을 하지 않는다");
    assert.equal(result.duplication.overflow.length, 0);
  }
});

test("직업교육을 쓰지 않는 유형에서도 진단평가는 특수교육 기본이수 과목이다", () => {
  const state = stateWithChecked(["06044"], 2023, "minor");
  const special = findRequirement(evaluateGraduation(state), "specialEducation").detail;

  assert.equal(special.basicCourseCount, 1);
  assert.equal(special.courseCount, 1);
});

test("복수전공(직업교육): 제2전공은 학점 기준 없이 학생이 학과에 확인한 뒤 직접 체크한다", () => {
  const state = stateWithChecked([...JOB_COURSES, ...SPECIAL_COURSES], 2023, "double-vocational");

  const before = evaluateGraduation(state);
  assert.equal(findRequirement(before, "secondMajor").completed, false);

  state.secondMajorConfirmed = true;
  assert.equal(findRequirement(evaluateGraduation(state), "secondMajor").completed, false, "학과 확인은 교과교육영역을 대신하지 않는다");

  checkSubjectEducation(state);
  assert.equal(findRequirement(evaluateGraduation(state), "secondMajor").completed, true);
});

test("복수전공(특수 2전공표시과목): 표시과목 요건이 제2전공 직접 체크로 판정된다", () => {
  const state = stateWithChecked(SPECIAL_COURSES, 2023, "double-special");
  assert.equal(findRequirement(evaluateGraduation(state), "subjectArea").completed, false);

  state.secondMajorConfirmed = true;
  assert.equal(findRequirement(evaluateGraduation(state), "subjectArea").completed, false, "학과 확인만으로는 부족");

  checkSubjectEducation(state);
  assert.equal(findRequirement(evaluateGraduation(state), "subjectArea").completed, false, "교육과정영역 미체크");

  checkSpecialCurriculum(state);
  assert.equal(findRequirement(evaluateGraduation(state), "subjectArea").completed, true);
});

test("제1전공심화에는 제2전공 요건이 없다", () => {
  const result = evaluateGraduation(createInitialState(2023, "first-major"));
  assert.equal(findRequirement(result, "secondMajor"), undefined);
  assert.equal(result.requirements.length, 8);
});

// ---------- 교양 ----------

test("기초교양: 입학년도 기본 목록을 모두 체크하면 완료, 하나라도 빠지면 미완료", () => {
  const state = createInitialState(2024);
  state.basicLiberal.checked = { 인간학1: true, 인간학2: true, 그리스도교사상과문화: true, 키스톤디자인: true };
  assert.equal(findRequirement(evaluateGraduation(state), "basicLiberal").completed, false);

  state.basicLiberal.checked["사랑나누기"] = true;
  assert.equal(findRequirement(evaluateGraduation(state), "basicLiberal").completed, true);
});

test("기초교양: 학생이 고친 목록 기준으로 판정한다", () => {
  const state = createInitialState(2024);
  state.basicLiberal.customCourses = [{ name: "내가추가한과목", credits: 2 }];
  state.basicLiberal.checked = { 내가추가한과목: true };

  const basic = findRequirement(evaluateGraduation(state), "basicLiberal");
  assert.equal(basic.completed, true);
  assert.equal(basic.detail.requiredCredits, 2);
});

test("중핵교양 2025학번: 4개 영역을 1과목씩 채워도 18학점이 안 되면 미완료, 남는 학점은 아무 영역이나 가능", () => {
  const state = createInitialState(2025);
  const areas = ["인문·사회", "자연·과학", "휴먼·테크", "글로벌·외국어"];
  state.coreLiberalCourses = areas.map((area) => ({ area, credits: 3 })); // 12학점
  assert.equal(findRequirement(evaluateGraduation(state), "coreLiberal").completed, false);

  state.coreLiberalCourses.push({ area: "인문·사회", credits: 3 }, { area: "인문·사회", credits: 3 }); // 18학점
  assert.equal(findRequirement(evaluateGraduation(state), "coreLiberal").completed, true);
});

test("중핵교양 2025학번: 18학점이어도 한 영역이 비어 있으면 미완료", () => {
  const state = createInitialState(2025);
  state.coreLiberalCourses = Array.from({ length: 6 }, () => ({ area: "인문·사회", credits: 3 }));
  assert.equal(findRequirement(evaluateGraduation(state), "coreLiberal").completed, false);
});

test("중핵교양 2024학번: DESIGN 6학점(I-DESIGN, Career-DESIGN) + 4개 영역 3학점씩 = 총 18학점", () => {
  const state = createInitialState(2024);
  const fourAreas = ["인문·사회", "자연·과학", "휴먼·테크", "글로벌·외국어"];
  state.coreLiberalCourses = fourAreas.map((area) => ({ area, credits: 3 }));

  state.coreLiberalCourses.push({ area: "DESIGN", name: "I-DESIGN", credits: 3 }); // DESIGN 3학점뿐 → 미완료
  assert.equal(findRequirement(evaluateGraduation(state), "coreLiberal").completed, false);

  state.coreLiberalCourses.push({ area: "DESIGN", name: "Career-DESIGN", credits: 3 }); // DESIGN 6학점 → 18학점
  assert.equal(findRequirement(evaluateGraduation(state), "coreLiberal").completed, true);
});

test("기초교양 2021학번: 2022·2023학번과 같은 7과목 13학점이다", () => {
  for (const year of [2021, 2022, 2023]) {
    const basic = findRequirement(evaluateGraduation(createInitialState(year)), "basicLiberal").detail;
    assert.equal(basic.requiredCredits, 13, `${year}학번`);
    assert.ok(basic.missing.includes("키스톤디자인·인문창의"));
    assert.ok(basic.missing.includes("키스톤디자인·창의설계"));
  }
});

test("외국어 강의 이수 의무는 2024학번부터 있고, 2023학번 이전에는 요건이 없다", () => {
  assert.equal(findRequirement(evaluateGraduation(createInitialState(2023)), "foreignLanguage"), undefined);
  assert.ok(findRequirement(evaluateGraduation(createInitialState(2024)), "foreignLanguage"));
});

test("외국어 강의: 학과 6학점과 교양·전공기초 5학점을 모두 채워야 한다", () => {
  const state = createInitialState(2024);
  const foreign = () => findRequirement(evaluateGraduation(state), "foreignLanguage");
  state.coreLiberalCourses = [{ area: "글로벌·외국어", credits: 3 }];
  assert.equal(foreign().detail.liberalCredits, 3);
  assert.equal(foreign().completed, false);

  // 교양 5학점만 채우면 학과 6학점에 모자란다
  state.foreignLanguageCredits = 2;
  assert.equal(foreign().detail.liberalCompleted, true);
  assert.equal(foreign().completed, false);

  // 전공 외국어 강의는 학과 학점에만 더해진다
  state.foreignLanguageMajorCredits = 1;
  assert.equal(foreign().detail.earnedCredits, 6);
  assert.equal(foreign().detail.liberalCredits, 5);
  assert.equal(foreign().completed, true);

  // 학과 6학점을 채워도 교양이 5학점 미만이면 미이수
  state.foreignLanguageCredits = 0;
  state.foreignLanguageMajorCredits = 3;
  assert.equal(foreign().detail.earnedCredits, 6);
  assert.equal(foreign().completed, false);
});

test("외국어 강의: 면제·해외 이수는 교양 5학점만 채운 것으로 보고, 학과 6학점은 따로 채워야 한다", () => {
  const state = createInitialState(2025);
  const foreign = () => findRequirement(evaluateGraduation(state), "foreignLanguage");
  state.foreignLanguageExempt = true;
  assert.equal(foreign().detail.liberalCompleted, true);
  assert.equal(foreign().completed, false);

  state.foreignLanguageMajorCredits = 6;
  assert.equal(foreign().completed, true);
});

test("외국어 강의 2025·2026학번: 6학점 이상, 중핵 글로벌·외국어 학점이 포함된다", () => {
  for (const year of [2025, 2026]) {
    const state = createInitialState(year);
    state.coreLiberalCourses = [{ area: "글로벌·외국어", credits: 3 }];
    state.foreignLanguageCredits = 3;
    assert.equal(findRequirement(evaluateGraduation(state), "foreignLanguage").completed, true, `${year}학번: 3 + 3 = 6학점`);
  }
});

test("외국어 강의: 학번별 과목 선택 목록의 글로벌·외국어 과목과 \"(영어)\" 과목은 모두 학점에 더해진다", () => {
  // 2030: 기준이 없는 새 학번은 가장 최근 기준을 쓴다
  for (const year of [2024, 2025, 2026, 2030]) {
    const areas = findRequirement(evaluateGraduation(createInitialState(year)), "coreLiberal").detail.areas;

    for (const { name: area } of areas) {
      const foreignCourses = getCoreCourseNames(year, area).filter((name) => area === "글로벌·외국어" || isEnglishCourse(name));

      for (const name of foreignCourses) {
        const state = createInitialState(year);
        state.coreLiberalCourses = [{ area, name, credits: 3 }];
        const foreign = findRequirement(evaluateGraduation(state), "foreignLanguage");
        assert.equal(foreign.detail.earnedCredits, 3, `${year}학번 ${area} ${name}`);
      }
    }
  }
});

test("외국어 강의: 면제(편입생·외국인 등)로 체크하면 이수로 본다", () => {
  const state = createInitialState(2025);
  state.foreignLanguageExempt = true;
  state.foreignLanguageMajorCredits = 6; // 면제는 교양부분만이라 학과 학점은 따로 채운다
  assert.equal(findRequirement(evaluateGraduation(state), "foreignLanguage").completed, true);
});

test("기준이 등록되지 않은 새 학번(2030)은 가장 최근 기준(2026)으로 판정한다", () => {
  const state = createInitialState(2030);
  const coreRule = findRequirement(evaluateGraduation(state), "coreLiberal").detail;
  const basicRule = findRequirement(evaluateGraduation(state), "basicLiberal").detail;

  assert.equal(coreRule.requiredCredits, 18);
  assert.equal(basicRule.requiredCredits, 11);
});

test("전공기초: 필수 과목 + 사회과학 3학점 + 사회과학 외 3학점이 모두 있어야 한다", () => {
  const state = stateWithChecked(["06775"]);
  state.majorBasicFreeCredits = { social: 3, nonSocial: 0 };
  assert.equal(findRequirement(evaluateGraduation(state), "majorBasic").completed, false);

  state.majorBasicFreeCredits.nonSocial = 3;
  assert.equal(findRequirement(evaluateGraduation(state), "majorBasic").completed, true);
});

test("복수전공은 전공기초에서 복수전공 전공기초 과목 이수 체크도 필요하다", () => {
  const state = stateWithChecked(["06775"], 2023, "double-vocational");
  state.majorBasicFreeCredits = { social: 3, nonSocial: 3 };
  assert.equal(findRequirement(evaluateGraduation(state), "majorBasic").completed, false);

  state.secondMajorBasicDone = true;
  assert.equal(findRequirement(evaluateGraduation(state), "majorBasic").completed, true);
});

// ---------- 교직 ----------

test("교직: 소양 6 + 이론 12 + 실습 2과목 + 횟수 요건을 채우면 완료", () => {
  const state = stateWithChecked(TEACHING_COURSES);
  state.counts = { aptitude: 2, cpr: 2, genderEducation: 4, drugTest: 1 };

  const teaching = findRequirement(evaluateGraduation(state), "teaching");
  assert.equal(teaching.completed, true);
  assert.equal(teaching.detail.totalCredits, 6 + 13 + 4);
});

test("교직: 마약류 검사는 마지막 학기에 받으므로 0회여도 이수로 판정한다", () => {
  const state = stateWithChecked(TEACHING_COURSES);
  state.counts = { aptitude: 2, cpr: 2, genderEducation: 4, drugTest: 0 };

  const teaching = findRequirement(evaluateGraduation(state), "teaching");
  assert.equal(teaching.completed, true);
  assert.equal(teaching.detail.counts.items.find((item) => item.id === "drugTest").completed, false);
});

test("교직: 횟수 요건이 부족하면 미완료", () => {
  const state = stateWithChecked(TEACHING_COURSES);
  state.counts = { aptitude: 1, cpr: 2, genderEducation: 4, drugTest: 1 };
  assert.equal(findRequirement(evaluateGraduation(state), "teaching").completed, false);
});

test("교직실무 두 과목을 모두 체크하면 하나만 인정하고 충돌로 알려준다", () => {
  const state = stateWithChecked(["04718", "07160"]);
  const teaching = findRequirement(evaluateGraduation(state), "teaching").detail;

  assert.equal(teaching.literacyCredits, 2, "먼저 체크된 교직실무(2학점)만 인정");
  assert.deepEqual(teaching.conflicts, ["교직실무(특수교육) (1학점)"]);
});

test("학교현장실습(제2전공)은 복수전공이 아닌 유형에서는 체크해도 인정하지 않는다", () => {
  const state = stateWithChecked(["04714", "04735", "05699"], 2023, "first-major");
  const teaching = findRequirement(evaluateGraduation(state), "teaching").detail;

  assert.equal(teaching.practiceCourseCount, 2, "제2전공 학교현장실습은 제외하고 2과목만 센다");
});

test("기초교양·중핵교양: '요건을 모두 만족하였습니다'를 체크하면 이수로 본다", () => {
  const state = createInitialState(2025);
  assert.equal(findRequirement(evaluateGraduation(state), "basicLiberal").completed, false);
  assert.equal(findRequirement(evaluateGraduation(state), "coreLiberal").completed, false);

  state.basicLiberalAllConfirmed = true;
  state.coreLiberalAllConfirmed = true;
  const result = evaluateGraduation(state);
  assert.equal(findRequirement(result, "basicLiberal").completed, true);
  assert.equal(findRequirement(result, "coreLiberal").completed, true);
});

test("복수전공은 교육실습이 3과목 6학점 필요하다", () => {
  const state = stateWithChecked(TEACHING_COURSES, 2023, "double-vocational");
  state.counts = { aptitude: 2, cpr: 2, genderEducation: 4, drugTest: 1 };
  assert.equal(findRequirement(evaluateGraduation(state), "teaching").completed, false);

  state.checkedCourses["05699"] = true; // 학교현장실습(제2전공)
  assert.equal(findRequirement(evaluateGraduation(state), "teaching").completed, true);
});

test("외국어 강의 이수: DESIGN 영어 강의 \"(영어)\"는 외국어 강의 학점에 포함되고, DESIGN 영역 학점으로도 인정된다", () => {
  const state = createInitialState(2024); // 외국어 강의 6학점 (글로벌·외국어 영역 포함)
  const foreign = (s) => findRequirement(evaluateGraduation(s), "foreignLanguage");

  // 일반 DESIGN 과목은 외국어 강의로 세지 않는다
  state.coreLiberalCourses = [{ area: "DESIGN", name: "I-DESIGN", credits: 3 }];
  assert.equal(foreign(state).detail.earnedCredits, 0);

  // 영어 강의는 3학점씩 포함된다
  state.coreLiberalCourses = [
    { area: "DESIGN", name: "I-DESIGN(영어)", credits: 3 },
    { area: "DESIGN", name: "Career-DESIGN(영어)", credits: 3 },
  ];
  assert.equal(foreign(state).detail.englishCourseCredits, 6);
  assert.equal(foreign(state).detail.earnedCredits, 6);
  assert.equal(foreign(state).completed, true); // 6학점 기준 충족

  // DESIGN 영역 6학점으로도 인정된다
  assert.equal(findRequirement(evaluateGraduation(state), "coreLiberal").detail.areas.find((area) => area.name === "DESIGN").earned, 6);

  // 글로벌·외국어 영역 과목과 겹쳐 세지 않는다 (영어 강의 이름이 붙어도 한 번만)
  state.coreLiberalCourses = [{ area: "글로벌·외국어", name: "Global Cultural Literacy(영어)", credits: 3 }];
  assert.equal(foreign(state).detail.earnedCredits, 3);

  // 외국어 강의 의무가 없는 학번(2023)에는 요건 자체가 없다
  const old = createInitialState(2023);
  old.coreLiberalCourses = [{ area: "인문·사회", name: "X(영어)", credits: 3 }];
  assert.equal(findRequirement(evaluateGraduation(old), "foreignLanguage"), undefined);
});

test("외국어 강의: '요건을 모두 만족하였습니다'를 체크하면 학점과 상관없이 이수로 본다", () => {
  const state = createInitialState(2024, "minor");
  const requirement = () => findRequirement(evaluateGraduation(state), "foreignLanguage");
  assert.equal(requirement().completed, false);

  state.foreignLanguageAllConfirmed = true;
  assert.equal(requirement().completed, true);
  assert.equal(requirement().detail.allConfirmed, true);
});
