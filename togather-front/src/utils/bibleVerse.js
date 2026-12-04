import { BOOK_ABBREV } from "@/config/bible.config";
import bibleData from "@/data/bible.json";

/** "골로새서 3:15-17" 또는 "출애굽기 20장 7절"(주보에서 쓰는 표기) 둘 다 분해해 본문을
 * 찾는다. 범위(-17 / ~17절)가 없으면 한 절만. */
export function lookupVerseText(scripture) {
  const m = scripture?.match(/^(\S+)\s*(\d+)[:장]\s*(\d+)(?:[-~](\d+))?\s*절?/);
  if (!m) return null;
  const [, book, chapterStr, startStr, endStr] = m;
  const abbrev = BOOK_ABBREV[book];
  if (!abbrev) return null;
  const chapter = Number(chapterStr);
  const start = Number(startStr);
  const end = endStr ? Number(endStr) : start;
  const verses = [];
  for (let v = start; v <= end; v++) {
    const text = bibleData[`${abbrev}${chapter}:${v}`];
    if (text) verses.push(text.trim());
  }
  return verses.length ? verses.join(" ") : null;
}

/** "출애굽기 20장 7절" 같은 문구에서 성경 읽기 화면으로 이동할 book/chapter를 뽑아낸다 — 알려진
 * 책 이름이 아니면(오타, 책 이름 없음 등) null을 반환해 링크를 걸지 않는다. */
export function parseScriptureRef(text) {
  const m = text?.match(/^(\S+)\s*(\d+)\s*장/);
  if (!m || !BOOK_ABBREV[m[1]]) return null;
  return { book: m[1], chapter: Number(m[2]) };
}
