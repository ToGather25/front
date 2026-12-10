import { describe, it, expect } from "vite-plus/test";
import { buildEventCategories, WORSHIP_CATEGORY, MY_COMMUNITY_CATEGORY } from "./events.config";

describe("buildEventCategories", () => {
  it("예배/내 공동체 고정 분류 뒤에 공동체 이름들을 이어 붙인다", () => {
    const communities = [{ id: 1, name: "청년부" }, { id: 2, name: "선교회" }];
    expect(buildEventCategories(communities)).toEqual([
      WORSHIP_CATEGORY,
      MY_COMMUNITY_CATEGORY,
      "청년부",
      "선교회",
    ]);
  });

  it("공동체가 하나도 없어도 고정 분류 2개는 그대로 남는다", () => {
    expect(buildEventCategories([])).toEqual([WORSHIP_CATEGORY, MY_COMMUNITY_CATEGORY]);
  });
});
