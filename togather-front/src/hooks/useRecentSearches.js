import { useCallback, useState } from "react";

const RECENT_KEY = "togather_recent_searches";

function readRecent() {
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]");
  } catch {
    return [];
  }
}

/** 최근 검색어 — 프론트 로컬(localStorage)에만 저장, 개별/전체 삭제 가능. */
export function useRecentSearches() {
  const [recent, setRecent] = useState(readRecent);

  const addRecent = useCallback((label, to) => {
    const next = [{ label, to }, ...readRecent().filter((r) => r.label !== label)].slice(0, 8);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    setRecent(next);
  }, []);

  const removeRecent = useCallback((label) => {
    const next = readRecent().filter((r) => r.label !== label);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    setRecent(next);
  }, []);

  const clearRecent = useCallback(() => {
    localStorage.removeItem(RECENT_KEY);
    setRecent([]);
  }, []);

  return { recent, addRecent, removeRecent, clearRecent };
}
