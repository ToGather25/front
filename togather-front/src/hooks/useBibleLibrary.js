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
 * 저장 구절(/bible/saved-verses)·현황·랭킹 전부 읽기/쓰기 각자 하트 버튼이 있는 만큼
 * mode별로 따로 저장·조회한다(같은 위치라도 읽기에서 저장한 것과 쓰기에서 저장한 것은 별개).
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
    getSavedVerses(mode)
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

  const addSavedVerse = useCallback(
    async (payload) => {
      const created = await saveVerse({ ...payload, mode });
      setSavedVerses((prev) => [...prev, created]);
      return created;
    },
    [mode],
  );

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

  // 읽기/쓰기 화면이 진도를 저장한 직후 호출해 "내 현황"(전체·이번달 진행률,
  // 활동일)을 최신으로 맞춘다 — 마운트 시 1회 조회만으로는 반영되지 않는다.
  const refreshStatus = useCallback(() => {
    if (!enabled) return;
    getBibleStatus(mode)
      .then(setStatus)
      .catch((err) => console.error("[useBibleLibrary] 현황 갱신 실패:", err));
  }, [mode, enabled]);

  return { savedVerses, status, ranking, addSavedVerse, removeSavedVerse, saveGoal, refreshStatus };
}
