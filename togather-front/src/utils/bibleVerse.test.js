import { describe, it, expect } from "vite-plus/test";
import { lookupVerseText, pickRandomVerse } from "./bibleVerse";

describe("lookupVerseText", () => {
  it("단일 구절 참조를 본문으로 변환한다", () => {
    expect(lookupVerseText("로마서 9:15")).toEqual(expect.any(String));
  });

  it("범위 참조(-17)는 구절을 이어붙인다", () => {
    const text = lookupVerseText("골로새서 3:15-17");
    expect(typeof text).toBe("string");
    expect(text.length).toBeGreaterThan(0);
  });

  it("BOOK_ABBREV에 없는 책 이름이면 null을 반환한다", () => {
    expect(lookupVerseText("없는책 1:1")).toBeNull();
  });

  it("파싱 불가능한 문자열이면 null을 반환한다", () => {
    expect(lookupVerseText("")).toBeNull();
    expect(lookupVerseText(undefined)).toBeNull();
  });
});

describe("pickRandomVerse", () => {
  it("단일 구절이면 고를 것 없이 그 절 그대로 돌려준다", () => {
    expect(pickRandomVerse("로마서 9:15")).toBe("로마서 9:15");
  });

  it("범위 참조면 그 범위 안의 절 하나(책 장:절)를 돌려준다", () => {
    const ref = pickRandomVerse("골로새서 3:15-17");
    expect(ref).toMatch(/^골로새서 3:1[567]$/);
  });

  it("BOOK_ABBREV에 없는 책 이름이면 null을 반환한다", () => {
    expect(pickRandomVerse("없는책 1:1")).toBeNull();
  });

  it("파싱 불가능한 문자열이면 null을 반환한다", () => {
    expect(pickRandomVerse("")).toBeNull();
    expect(pickRandomVerse(undefined)).toBeNull();
  });
});
