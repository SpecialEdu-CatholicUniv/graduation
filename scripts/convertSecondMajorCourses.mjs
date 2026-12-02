// ============================================================
// 기본이수과목 엑셀 → JSON 변환 스크립트
//
// 사용법:  node scripts/convertSecondMajorCourses.mjs
//   - 필요: jszip  (설치: npm install --no-save jszip  — package.json에는 넣지 않는다)
//   - 입력: excel/제2전공_기본이수과목_2026.xlsx  (학교에서 받은 원본 그대로)
//   - 출력: src/rules/secondMajorCourses.js  (JS 모듈. 직접 고치지 말고 이 스크립트로 다시 만든다)
//   - 특수교육과(특수교육·직업교육) 행은 제외한다. 이 앱은 제1전공이 특수교육이라서
//     "제2전공으로 고를 수 있는 다른 학과"만 필요하기 때문이다.
//
// 매년 새 엑셀을 받으면 excel 폴더의 파일만 바꾸고 다시 실행하면 된다.
// 사이트는 이 스크립트가 만든 JSON만 읽기 때문에, 배포된 사이트에서는
// 엑셀을 직접 다루지 않는다.
//
// 엑셀 파일(.xlsx)은 사실 XML 파일 여러 개를 묶은 zip 파일이다.
// 글자색(빨강=폐지, 초록=변경)까지 읽어야 해서, 셀 값만 주는 일반 라이브러리 대신
// jszip으로 압축을 풀고 필요한 XML만 직접 읽는다.
// ============================================================

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import JSZip from "jszip";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// 명령줄에서 다른 경로를 줄 수도 있다: node scripts/convert-basic-courses.mjs 입력.xlsx 출력.json
const inputPath = process.argv[2] ?? path.join(projectRoot, "excel", "제2전공_기본이수과목_2026.xlsx");
const outputPath = process.argv[3] ?? path.join(projectRoot, "src", "rules", "secondMajorCourses.js");

// 읽을 시트 이름. 나머지 시트(2013학번 이후 등)는 2021학번 이후 학생에게는 쓰이지 않는다.
const SHEET_NAME = "연도별 목록";

// 연도 머리글이 있는 행 번호 (엑셀 기준 4행)
const HEADER_ROW = 4;

// 이 연도 이후만 JSON에 담는다. 사이트는 2021학번부터 다루므로 그 이전 연도는 파일 크기만 키운다.
// 옛 연도가 필요해지면 숫자를 낮추면 된다.
const FIRST_YEAR_TO_KEEP = 2021;

// 엑셀에서 쓰인 글자색. 원본 안내문: "변경: 초록색 / 폐지: 빨간색"
const RED_COLORS = ["FFFF0000"];
const GREEN_COLORS = ["FF00B050", "FF339933", "FF008000"];

// ===== 1. XML을 읽기 위한 작은 도구들 =====

/**
 * XML 특수문자(&amp; 등)를 원래 글자로 바꾼다.
 */
function decodeXml(text) {
  return text
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, code) => String.fromCharCode(parseInt(code, 16)))
    .replace(/&amp;/g, "&");
}

/**
 * XML 조각 안의 모든 <t>글자</t>를 이어 붙여 하나의 문자열로 만든다.
 * 한 셀 안에서 글꼴이 바뀌면 글자가 여러 <t>로 쪼개져 있기 때문이다.
 */
function joinTextNodes(xml) {
  const parts = [...xml.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((match) => match[1]);
  return decodeXml(parts.join(""));
}

/**
 * XML 조각 안에서 쓰인 rgb 글자색을 모두 찾아 배열로 돌려준다.
 */
function findRgbColors(xml) {
  return [...xml.matchAll(/<color[^>]*rgb="([0-9A-Fa-f]{8})"/g)].map((match) => match[1].toUpperCase());
}

/**
 * "AB12" 같은 셀 주소를 { column: 28, row: 12 } 로 바꾼다. (A=1, B=2 ...)
 */
function parseCellAddress(address) {
  const [, letters, digits] = address.match(/^([A-Z]+)(\d+)$/);

  let column = 0;
  for (const letter of letters) {
    column = column * 26 + (letter.charCodeAt(0) - 64);
  }

  return { column, row: Number(digits) };
}

// ===== 2. 엑셀 시트를 "셀 표"로 읽기 =====

/**
 * 엑셀 파일에서 한 시트를 읽어 셀 표를 만든다.
 * - 반환: getCell(row, column) 함수. 각 셀은 { text, colors } 이며 없으면 null.
 *   colors에는 그 셀 글자에 쓰인 rgb 색이 들어 있다.
 * - 병합된 셀은 왼쪽 위 칸의 값을 병합 범위 전체에 채워 넣는다.
 *   (예: A121:A145 병합 → 122~145행에서도 "특수교육과"가 읽힌다)
 */
async function readSheet(filePath, sheetName) {
  const zip = await JSZip.loadAsync(fs.readFileSync(filePath));
  const readXml = async (name) => (zip.file(name) ? zip.file(name).async("string") : "");

  // --- 2-1. 시트 이름으로 실제 XML 파일 경로 찾기 ---
  const workbookXml = await readXml("xl/workbook.xml");
  const relationsXml = await readXml("xl/_rels/workbook.xml.rels");

  const sheetTag = [...workbookXml.matchAll(/<sheet\s[^>]*>/g)]
    .map((match) => match[0])
    .find((tag) => decodeXml(tag.match(/name="([^"]*)"/)[1]) === sheetName);

  if (!sheetTag) {
    throw new Error(`엑셀에서 "${sheetName}" 시트를 찾지 못했습니다.`);
  }

  const relationId = sheetTag.match(/r:id="([^"]*)"/)[1];
  const relationTag = relationsXml.match(new RegExp(`<Relationship[^>]*Id="${relationId}"[^>]*>`))[0];
  const sheetTarget = relationTag.match(/Target="([^"]*)"/)[1].replace(/^\/?(xl\/)?/, "");
  const sheetXml = await readXml(`xl/${sheetTarget}`);

  // --- 2-2. 공유 문자열 읽기 ---
  // 엑셀은 같은 글자를 한 번만 저장하고 셀에는 번호만 적어 둔다.
  // 글자 일부만 빨간색일 수도 있어서, 문자열마다 쓰인 색도 함께 기억한다.
  const sharedStringsXml = await readXml("xl/sharedStrings.xml");
  const sharedStrings = [...sharedStringsXml.matchAll(/<si>([\s\S]*?)<\/si>/g)].map((match) => ({
    text: joinTextNodes(match[1]),
    colors: findRgbColors(match[1]),
  }));

  // --- 2-3. 셀 서식 번호 → 글자색 표 만들기 ---
  const stylesXml = await readXml("xl/styles.xml");
  const fontsSection = stylesXml.match(/<fonts[^>]*>([\s\S]*?)<\/fonts>/)?.[1] ?? "";
  const fontColors = [...fontsSection.matchAll(/<font>([\s\S]*?)<\/font>|<font\/>/g)].map(
    (match) => findRgbColors(match[1] ?? "")[0] ?? null,
  );

  const cellFormatsSection = stylesXml.match(/<cellXfs[^>]*>([\s\S]*?)<\/cellXfs>/)?.[1] ?? "";
  const styleColors = [...cellFormatsSection.matchAll(/<xf\s[^>]*?(\/>|>)/g)].map((match) => {
    const fontId = Number(match[0].match(/fontId="(\d+)"/)?.[1] ?? 0);
    return fontColors[fontId] ?? null;
  });

  // --- 2-4. 셀 하나하나 읽기 ---
  const cells = new Map(); // key: "행:열"

  for (const match of sheetXml.matchAll(/<c\s([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
    const attributes = match[1];
    const body = match[2] ?? "";

    const address = attributes.match(/r="([A-Z]+\d+)"/)[1];
    const type = attributes.match(/t="([^"]*)"/)?.[1];
    const styleIndex = Number(attributes.match(/s="(\d+)"/)?.[1] ?? 0);
    const rawValue = body.match(/<v>([\s\S]*?)<\/v>/)?.[1];

    let text = null;
    let colors = [];

    if (type === "s" && rawValue !== undefined) {
      // 공유 문자열 번호
      const shared = sharedStrings[Number(rawValue)];
      text = shared.text;
      colors = shared.colors;
    } else if (type === "inlineStr") {
      text = joinTextNodes(body);
      colors = findRgbColors(body);
    } else if (rawValue !== undefined) {
      // 숫자 등은 그대로 글자로 저장
      text = decodeXml(rawValue);
    }

    if (text === null) {
      continue;
    }

    // 셀 서식의 글자색도 더한다 (셀 전체가 빨간색인 경우)
    const styleColor = styleColors[styleIndex];
    if (styleColor) {
      colors = [...colors, styleColor];
    }

    const { row, column } = parseCellAddress(address);
    cells.set(`${row}:${column}`, { text, colors });
  }

  // --- 2-5. 병합 셀 채우기 ---
  const mergeRanges = [...sheetXml.matchAll(/<mergeCell ref="([A-Z]+\d+):([A-Z]+\d+)"/g)].map((match) => ({
    start: parseCellAddress(match[1]),
    end: parseCellAddress(match[2]),
  }));

  for (const { start, end } of mergeRanges) {
    const topLeft = cells.get(`${start.row}:${start.column}`);
    if (!topLeft) {
      continue;
    }

    for (let row = start.row; row <= end.row; row++) {
      for (let column = start.column; column <= end.column; column++) {
        cells.set(`${row}:${column}`, topLeft);
      }
    }
  }

  const maxRow = Math.max(...[...cells.keys()].map((key) => Number(key.split(":")[0])));

  return {
    getCell: (row, column) => cells.get(`${row}:${column}`) ?? null,
    mergeRanges,
    maxRow,
  };
}

// ===== 3. 과목 셀 글자 해석하기 =====

/**
 * 과목명 앞에 붙은 표시("폐지-", "대체지정-")를 떼어 내고 과목 하나의 정보를 만든다.
 * 예: "폐지-분자동물발생학" → { name: "분자동물발생학", abolished: true }
 */
function parseOptionName(rawName) {
  let name = rawName.trim();
  let abolished = false;
  let replacement = false;

  if (/^폐지\s*-/.test(name)) {
    abolished = true;
    name = name.replace(/^폐지\s*-\s*/, "");
  }

  if (/^대체지정\s*-/.test(name)) {
    replacement = true;
    name = name.replace(/^대체지정\s*-\s*/, "");
  }

  return { name, code: null, abolished, replacement };
}

/**
 * 과목 셀 하나의 글자를 해석해 "이수해야 할 항목" 목록으로 바꾼다.
 *
 * 엑셀 셀에는 아래처럼 여러 형태가 섞여 있다.
 *   "사회학개론"                                  → 항목 1개, 과목 1개
 *   "정치학개론/\n정치사회학 중 택1"               → 항목 1개, 2과목 중 1개 선택
 *   "한국어학개론/한국어문법/한국어사 중 택2"        → 항목 1개, 3과목 중 2개 선택
 *   "한국사학입문(필수),\n한국사기초사료읽기/사료로보는한국사 중 택1"
 *                                                 → 쉼표로 나뉜 항목 2개
 *   "폐지-직업교육교과교육론\n(2024-2학기 수강자부터 ...)" → 폐지 항목 + 메모
 *   "대체지정-동물발생학   폐지-동물발생생물학및실험/폐지-분자동물발생학 중 택1"
 *                                                 → 대체 과목 1개 + 폐지된 옛 과목들
 *
 * - nameCell: 과목명 셀 { text, colors }
 * - codeCell: 학수번호 셀 (2018년 이후만 있음, 없으면 null)
 * - 반환: 항목 배열. 빈 칸이면 빈 배열.
 */
function parseCourseCell(nameCell, codeCell) {
  const rawText = (nameCell?.text ?? "").replace(/\r/g, "").trim();

  // 빈 칸(공백만 있는 칸 포함)은 과목이 없는 것으로 본다
  if (rawText === "") {
    return [];
  }

  const notes = [];

  // --- 3-1. 화살표(->)로 시작하는 줄은 안내 메모로 뺀다 ---
  const courseLines = [];
  for (const line of rawText.split("\n").map((line) => line.trim())) {
    if (line.startsWith("->")) {
      notes.push(line.replace(/^->\s*/, ""));
    } else {
      courseLines.push(line);
    }
  }

  // 줄바꿈으로 나뉜 과목명을 한 줄로 합친다. ("A/\nB" → "A/B")
  let text = courseLines.join(" ").replace(/\/\s+/g, "/").replace(/\s+/g, " ").trim();

  // --- 3-2. 괄호 안 내용은 메모로 뺀다. 예: "(필수)", "(신규)", "(단, 작곡전공은 ...)" ---
  // 괄호 안에 "/"나 ","가 들어 있을 수 있어서, 과목을 나누기 전에 괄호를 {{0}}, {{1}} 같은
  // 자리표시로 바꿔 두었다가, 나중에 해당 부분의 메모로 돌려준다.
  const parenthesisNotes = [];
  text = text.replace(/\s*\(([^)]*)\)/g, (_, inside) => {
    parenthesisNotes.push(inside.trim());
    return `{{${parenthesisNotes.length - 1}}}`;
  });

  // "대체지정-새과목   폐지-옛과목" 처럼 공백으로만 이어진 경우, 사이에 "/"를 넣어 과목을 나눈다
  text = text.replace(/\s+(?=폐지\s*-)/g, "/");

  /**
   * 글자 조각에서 자리표시를 지우고, 그 자리에 있던 괄호 메모를 돌려준다.
   */
  const takeNotes = (part) => {
    const foundNotes = [...part.matchAll(/\{\{(\d+)\}\}/g)].map((match) => parenthesisNotes[Number(match[1])]);
    return { cleanText: part.replace(/\{\{\d+\}\}/g, "").trim(), foundNotes };
  };

  // --- 3-3. 셀 전체 표시 ---
  // 글자색은 셀 전체에 하나만 칠해진 경우가 많지만, 일부 글자만 빨간 경우도 있다.
  // 그래서 글자 안에 "폐지-" 표시가 있으면 글자 표시를 믿고, 없을 때만 빨간색을 폐지로 본다.
  const isRed = nameCell.colors.some((color) => RED_COLORS.includes(color));
  const isGreen = nameCell.colors.some((color) => GREEN_COLORS.includes(color));
  const hasTextMarker = /폐지\s*-/.test(text);
  const redMeansAbolished = isRed && !hasTextMarker;

  // --- 3-4. 쉼표로 나뉜 부분마다 항목 하나씩 만든다 ---
  const items = [];

  for (const segment of text.split(",").map((part) => part.trim()).filter((part) => part !== "")) {
    // 이 부분에 있던 괄호 메모를 먼저 떼어 낸다 + 화살표 메모(셀 전체 메모)도 함께 붙인다
    const { cleanText, foundNotes } = takeNotes(segment);
    const segmentNotes = [...foundNotes, ...notes];

    let optionText = cleanText;
    let pickCount = 1;
    let takeAll = false;

    // "A/B/C 중 택N"
    const choiceMatch = optionText.match(/^(.*?)\s*중\s*택\s*(\d+)$/);
    if (choiceMatch) {
      optionText = choiceMatch[1];
      pickCount = Number(choiceMatch[2]);
    }

    // "A/B 모두 이수"
    if (/\s*모두\s*이수$/.test(optionText)) {
      optionText = optionText.replace(/\s*모두\s*이수$/, "");
      takeAll = true;
    }

    const options = optionText
      .split("/")
      .map((name) => name.trim())
      .filter((name) => name !== "")
      .map(parseOptionName);

    // 과목명 바로 뒤 괄호에 "대체지정"이 있으면 그 과목도 대체 과목으로 표시
    if (foundNotes.includes("대체지정") && options.length > 0) {
      options[0].replacement = true;
    }

    if (takeAll) {
      pickCount = options.length;
    }

    items.push({ options, pickCount, notes: segmentNotes });
  }

  // --- 3-5. 학수번호를 과목에 짝지어 준다 ---
  // 학수번호 셀에는 다섯 자리 숫자가 줄바꿈으로 나열돼 있다.
  // 1) 번호 개수 = 전체 과목 수 → 순서대로 짝짓기
  // 2) 번호 개수 = 폐지 안 된 과목 수 → 살아 있는 과목에만 순서대로 짝짓기
  // 3) 그 외 → 어느 번호가 어느 과목인지 확실하지 않으므로 짝짓지 않는다 (codes에만 남김)
  const codes = (codeCell?.text ?? "").match(/\d{5}/g) ?? [];
  const allOptions = items.flatMap((item) => item.options);
  const activeOptions = allOptions.filter((option) => !option.abolished);

  if (codes.length === allOptions.length) {
    allOptions.forEach((option, index) => (option.code = codes[index]));
  } else if (codes.length === activeOptions.length) {
    activeOptions.forEach((option, index) => (option.code = codes[index]));
  }

  // --- 3-6. 항목별 폐지 여부 정리 ---
  // 빨간 글자(글자 표시 없음)이거나, 메모가 "...폐지"로 끝나거나, 항목 안 과목이 모두 폐지됐으면 폐지 항목
  return items.map((item) => {
    const noteSaysAbolished = item.notes.some((note) => /폐지$/.test(note));
    const allOptionsAbolished = item.options.every((option) => option.abolished);

    return {
      options: item.options,
      pickCount: item.pickCount,
      codes,
      abolished: redMeansAbolished || noteSaysAbolished || allOptionsAbolished,
      changed: isGreen,
      notes: item.notes,
    };
  });
}

// ===== 4. 시트 전체를 표시과목별·연도별로 정리하기 =====

/**
 * "연도별 목록" 시트를 읽어 최종 JSON 구조를 만든다.
 */
async function convert() {
  const sheet = await readSheet(inputPath, SHEET_NAME);
  const text = (row, column) => (sheet.getCell(row, column)?.text ?? "").trim();

  // --- 4-1. 머리글(4행)에서 연도 열 찾기 ---
  // "2026년 교직이수 선발" 머리글이 두 칸(F4:G4)에 병합돼 있으면 [학수번호, 과목명] 두 열,
  // 한 칸뿐이면(2017년 이전) 과목명 한 열만 있다.
  const yearColumns = [];

  for (let column = 1; column <= 60; column++) {
    const header = text(HEADER_ROW, column);
    const yearMatch = header.match(/(\d{4})년/);
    if (!yearMatch) {
      continue;
    }

    // 병합 범위의 두 번째 칸이면 이미 처리했으므로 건너뛴다
    const previousHeader = column > 1 ? text(HEADER_ROW, column - 1) : "";
    if (previousHeader === header) {
      continue;
    }

    const nextHeader = text(HEADER_ROW, column + 1);
    const hasCodeColumn = nextHeader === header;

    if (Number(yearMatch[1]) < FIRST_YEAR_TO_KEEP) {
      continue;
    }

    yearColumns.push({
      year: Number(yearMatch[1]),
      codeColumn: hasCodeColumn ? column : null,
      nameColumn: hasCodeColumn ? column + 1 : column,
    });
  }

  if (yearColumns.length === 0) {
    throw new Error(`${HEADER_ROW}행에서 "0000년" 형태의 연도 머리글을 찾지 못했습니다.`);
  }

  // --- 4-2. 행을 내려가며 표시과목 묶음 만들기 ---
  // A~D열: 학과, 자격종별, 표시과목, 기준학점 / E열: 연번
  // 연번이 1인 행에서 새 묶음이 시작된다.
  const subjects = [];
  let currentSubject = null;

  for (let row = HEADER_ROW + 1; row <= sheet.maxRow; row++) {
    const serialNumber = text(row, 5);
    if (!/^\d+$/.test(serialNumber)) {
      continue;
    }

    if (serialNumber === "1") {
      const departmentText = text(row, 1);
      const certificate = text(row, 2).replace(/\s+/g, " ");
      const subjectText = text(row, 3);
      const creditText = text(row, 4);

      // 학과 칸의 괄호 메모 예: "일어일본문화학과\n(폐지,2023년도\n선발부터미선발)"
      const department = departmentText.split(/\r?\n/)[0].trim();
      const departmentNote = (departmentText.match(/\(([\s\S]*)\)/)?.[1] ?? "").replace(/\s+/g, "");

      // 표시과목이 "-"인 경우: 특수교육과는 "특수교육", 나머지(전문상담·영양·유치원)는 자격 이름을 쓴다
      let subjectName = subjectText;
      if (subjectText === "-" || subjectText === "") {
        subjectName = department === "특수교육과" ? "특수교육" : certificate;
      }

      currentSubject = {
        id: subjectName,
        subjectName,
        department,
        departmentNote,
        certificate,
        // 일반 중등학교 표시과목만 부전공·복수전공 대상이 될 수 있다
        isSecondarySubject: certificate.includes("중등학교") && subjectText !== "-",
        requiredCredits: /^\d+$/.test(creditText) ? Number(creditText) : null,
        rows: [],
      };
      subjects.push(currentSubject);
    }

    currentSubject.rows.push({ serialNumber: Number(serialNumber), row });
  }

  // --- 4-3. 묶음마다 연도별 과목 목록 만들기 ---
  const result = {
    source: path.basename(inputPath),
    sheet: SHEET_NAME,
    years: yearColumns.map((column) => column.year).sort((a, b) => b - a),
    subjects: {},
  };

  for (const subject of subjects) {
    // 특수교육과 자체(특수교육·직업교육)는 제2전공 후보가 아니므로 건너뛴다
    if (subject.department === "특수교육과") {
      continue;
    }

    const byYear = {};

    for (const { year, codeColumn, nameColumn } of yearColumns) {
      const items = [];
      let curriculumAbolished = false;

      for (const { serialNumber, row } of subject.rows) {
        const nameCell = sheet.getCell(row, nameColumn);
        const codeCell = codeColumn ? sheet.getCell(row, codeColumn) : null;

        // "교직과정폐지"는 과목이 아니라 그 해 교직과정 자체가 없다는 뜻
        if ((nameCell?.text ?? "").includes("교직과정폐지") || (codeCell?.text ?? "").includes("교직과정폐지")) {
          curriculumAbolished = true;
          continue;
        }

        for (const item of parseCourseCell(nameCell, codeCell)) {
          items.push({ serialNumber, ...item });
        }
      }

      if (curriculumAbolished) {
        byYear[year] = { status: "abolished", items: [] };
      } else if (items.length > 0) {
        byYear[year] = { status: "active", items };
      }
    }

    // 남긴 연도에 아무 자료도 없는 표시과목(예: 2019년에 폐지된 프랑스어)은 넣지 않는다
    if (Object.keys(byYear).length === 0) {
      continue;
    }

    const { rows, ...subjectInfo } = subject;
    result.subjects[subject.id] = { ...subjectInfo, byYear };
  }

  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  const header =
    "// 자동 생성 파일 — 직접 고치지 마세요. (scripts/convertSecondMajorCourses.mjs 가 엑셀에서 만듭니다)\n" +
    "// 제2전공 기본이수과목: 학과(표시과목)별 · 선발연도별 이수 항목\n";
  fs.writeFileSync(outputPath, `${header}export const secondMajorCourseData = ${JSON.stringify(result)};\n`, "utf8");

  // --- 4-4. 결과 요약 출력 (변환이 제대로 됐는지 눈으로 확인하는 용도) ---
  console.log(`변환 완료: ${path.relative(projectRoot, outputPath)}`);
  console.log(`연도: ${result.years.join(", ")}`);
  for (const subject of Object.values(result.subjects)) {
    const latestYear = result.years.find((year) => subject.byYear[year]);
    const latest = subject.byYear[latestYear];
    const summary = latest.status === "abolished" ? "교직과정 폐지" : `${latest.items.length}개 항목`;
    console.log(`  - ${subject.subjectName} (${subject.department}): ${latestYear}년 ${summary}`);
  }
}

convert().catch((error) => {
  console.error("변환 실패:", error.message);
  process.exit(1);
});
