import { describe, it, expect } from "vite-plus/test";
import {
  buildEventCategories,
  buildVisibleCategories,
  WORSHIP_CATEGORY,
  CHURCH_WIDE_CATEGORY,
} from "./events.config";

describe("buildEventCategories", () => {
  it("예배/교회 행사 고정 분류 뒤에 공동체 이름들을 이어 붙인다", () => {
    const communities = [
      { id: 1, name: "청년부" },
      { id: 2, name: "선교회" },
    ];
    expect(buildEventCategories(communities)).toEqual([
      WORSHIP_CATEGORY,
      CHURCH_WIDE_CATEGORY,
      "청년부",
      "선교회",
    ]);
  });

  it("공동체가 하나도 없어도 고정 분류 2개는 그대로 남는다", () => {
    expect(buildEventCategories([])).toEqual([WORSHIP_CATEGORY, CHURCH_WIDE_CATEGORY]);
  });
});

describe("buildVisibleCategories", () => {
  it("비로그인/교적부 연결 안됨이면 예배/교회 행사만 보인다", () => {
    expect(buildVisibleCategories()).toEqual([WORSHIP_CATEGORY, CHURCH_WIDE_CATEGORY]);
    expect(buildVisibleCategories({})).toEqual([WORSHIP_CATEGORY, CHURCH_WIDE_CATEGORY]);
  });

  it("로그인해서 부서/구역이 있으면 내 부서·구역이 추가된다", () => {
    expect(buildVisibleCategories({ department: "청년부", region: "3구역" })).toEqual([
      WORSHIP_CATEGORY,
      CHURCH_WIDE_CATEGORY,
      "청년부",
      "3구역",
    ]);
  });

  it("부서/구역 이름이 같으면 중복 없이 한 번만 들어간다", () => {
    expect(buildVisibleCategories({ department: "청년부", region: "청년부" })).toEqual([
      WORSHIP_CATEGORY,
      CHURCH_WIDE_CATEGORY,
      "청년부",
    ]);
  });
});
