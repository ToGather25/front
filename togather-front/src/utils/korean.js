/** 마지막 글자 받침 유무로 "이/가" 조사를 고른다 (예: "직분" → 이, "부서" → 가). */
export function josaI(word) {
  const code = word?.charCodeAt(word.length - 1) - 0xac00;
  const hasBatchim = code >= 0 && code <= 11171 && code % 28 !== 0;
  return hasBatchim ? "이" : "가";
}

/** 마지막 글자 받침 유무로 "로/으로" 조사를 고른다 — 받침 없거나 ㄹ받침이면 "로". */
export function josaRo(word) {
  const code = word?.charCodeAt(word.length - 1) - 0xac00;
  if (!(code >= 0 && code <= 11171)) return "로";
  const batchim = code % 28;
  return batchim === 0 || batchim === 8 ? "로" : "으로";
}

// 아라비아 숫자를 한국어로 읽었을 때 마지막 음절의 받침 — 1=일(ㄹ) 2=이 3=삼(ㅁ) 4=사
// 5=오 6=육(ㄱ) 7=칠(ㄹ) 8=팔(ㄹ) 9=구, 0은 "~십"으로 읽혀 항상 ㅂ받침이다.
const NUMBER_ONES_NEEDS_EURO = new Set([0, 3, 6]);

/** "3번째로 이동"처럼 숫자 바로 뒤에 "로/으로"가 붙을 때 — 숫자를 읽은 마지막 음절
 * 기준으로 고른다(3→삼, 6→육, 10/20→~십 모두 받침이 있어 "으로"가 맞다). */
export function numberJosaRo(n) {
  return NUMBER_ONES_NEEDS_EURO.has(Math.abs(n) % 10) ? "으로" : "로";
}
