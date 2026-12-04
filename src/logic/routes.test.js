import { test } from "node:test";
import assert from "node:assert/strict";
import { historyStack, nextHistoryStep, parseHash, resolveRoute, routeOfRequirement } from "./routes.js";

const started = { hasReadIntro: true, isStarted: true, menuRoutes: ["total-credits", "remaining"] };

test("링크로 새로 접속하면 어떤 주소든 첫 화면", () => {
  assert.equal(resolveRoute("checklist", { ...started, hasReadIntro: false }), "home");
});

test("입력이 없으면 설정 화면, 있으면 설정 대신 현황", () => {
  assert.equal(resolveRoute("checklist", { ...started, isStarted: false }), "settings");
  assert.equal(resolveRoute("settings", started), "checklist");
  assert.equal(resolveRoute("없는주소", started), "checklist");
  assert.equal(resolveRoute("total-credits", started), "total-credits");
});

test("표시과목 요건의 경로는 메뉴 이름을 따른다", () => {
  assert.equal(routeOfRequirement("subjectArea", true), "vocational-education");
  assert.equal(routeOfRequirement("subjectArea", false), "second-major");
});

test("주소의 # 부분 읽기", () => {
  assert.equal(parseHash(""), "home");
  assert.equal(parseHash("#/checklist"), "checklist");
});

test("방문 기록 모양: 창마다 한 칸", () => {
  assert.deepEqual(historyStack("teaching", 1), ["home", "checklist", "teaching", "modal"]);
});

test("방문 기록 맞추기: 쌓기, 돌아가기, 바꿔 쓰기", () => {
  assert.equal(nextHistoryStep(["home"], ["home"]), null);
  assert.deepEqual(nextHistoryStep(["home"], ["home", "checklist", "teaching"]), { push: ["home", "checklist"] });
  assert.deepEqual(nextHistoryStep(["home", "checklist", "modal"], ["home", "checklist"]), { go: -1 });
  assert.deepEqual(nextHistoryStep(["home", "settings"], ["home", "checklist"]), { replace: ["home", "checklist"] });
  assert.deepEqual(nextHistoryStep(["home", "checklist", "teaching", "modal"], ["home", "settings"]), { go: -2 });
});
