import { useState, useEffect, useCallback } from "react";
import {
  getSavedVerses,
  saveVerse,
  deleteSavedVerse,
  getBibleStatus,
  setBibleGoal,
  getBibleRanking,
} from "@/services/bibleService";

/**
 * 성경 읽기/쓰기 화면의 "랭킹"·"내 구절"·"내 현황" 탭이 공유하는 데이터를 모은다 —
 * 데스크톱(BibleRead/BibleWrite)과 모바일(MobileBible)이 전부 이 훅 하나로 통일한다.
 * 저장 구절(/bible/saved-verses)은 읽기/쓰기 공통이고(모드 구분 없음), 현황·랭킹은
 * mode별로 따로 조회한다.
 *
 * @param {"READ"|"WRITE"} mode
 * @param {boolean} enabled - 로그인 전에는 호출하지 않는다.
 */
export function useBibleLibrary(mode, enabled) {
  const [savedVerses, setSavedVerses] = useState([]);
  const [status, setStatus] = useState(null);
  const [ranking, setRanking] = useState(null);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    getSavedVerses()
      .then((list) => {
        if (!cancelled) setSavedVerses(list);
      })
      .catch((err) => console.error("[useBibleLibrary] 저장 구절 조회 실패:", err));
    getBibleStatus(mode)
      .then((s) => {
        if (!cancelled) setStatus(s);
      })
      .catch((err) => console.error("[useBibleLibrary] 현황 조회 실패:", err));
    getBibleRanking(mode)
      .then((r) => {
        if (!cancelled) setRanking(r);
      })
      .catch((err) => console.error("[useBibleLibrary] 랭킹 조회 실패:", err));
    return () => {
      cancelled = true;
    };
  }, [mode, enabled]);

  const addSavedVerse = useCallback(async (payload) => {
    const created = await saveVerse(payload);
    setSavedVerses((prev) => [...prev, created]);
    return created;
  }, []);

  const removeSavedVerse = useCallback(async (id) => {
    await deleteSavedVerse(id);
    setSavedVerses((prev) => prev.filter((v) => v.id !== id));
  }, []);

  const saveGoal = useCallback(
    async (books) => {
      const next = await setBibleGoal(mode, books);
      setStatus(next);
      return next;
    },
    [mode],
  );

  return { savedVerses, status, ranking, addSavedVerse, removeSavedVerse, saveGoal };
}
