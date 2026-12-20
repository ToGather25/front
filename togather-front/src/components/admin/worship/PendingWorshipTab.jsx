import { useState, useEffect, useCallback } from "react";
import { useChurch } from "@/contexts/ChurchContext";
import { getWorshipSchedule } from "@/services/worshipScheduleService";
import { searchSermonsAdmin } from "@/services/sermonService";
import { getJuboIssues } from "@/services/juboService";
import {
  getWorshipSkips,
  createWorshipSkip,
  deleteWorshipSkip,
} from "@/services/worshipSkipService";
import { formatShortDateWithWeekday } from "@/utils/date";
import {
  buildPendingRows,
  addDays,
  dateKeyOf,
  PAST_WEEKS,
  FUTURE_WEEKS,
} from "@/utils/pendingWorship";
import { useToast } from "@/contexts/ToastContext";
import BubbleLoader from "@/components/common/BubbleLoader";

const PAST_COLLAPSE_SIZE = 5;

const GROUPS = [
  { isPast: true, hasJubo: true, label: "지난 예배 · 주보 있음" },
  { isPast: true, hasJubo: false, label: "지난 예배 · 주보 없음" },
  { isPast: false, hasJubo: true, label: "예정 예배 · 주보 있음" },
  { isPast: false, hasJubo: false, label: "예정 예배 · 주보 없음" },
];

function RowCard({ row, onRegister, onSkip }) {
  return (
    <div className="flex items-center justify-between gap-3 border border-grey-2 rounded-xl p-3">
      <button
        type="button"
        onClick={() => onRegister(row)}
        className="min-w-0 flex-1 text-left flex items-center gap-3"
      >
        <span className="shrink-0 text-body-5 md:text-body-4 font-semibold text-grey-9">
          {formatShortDateWithWeekday(row.date)}
        </span>
        <span className="min-w-0 truncate text-body-6 md:text-body-5 font-medium text-primary bg-blue-1 px-2 py-0.5 rounded">
          {row.worshipType}
        </span>
        {row.hasJubo && (
          <span className="shrink-0 text-body-6 md:text-body-5 text-grey-5">주보 있음</span>
        )}
      </button>
      <button
        type="button"
        onClick={() => onSkip(row)}
        className="shrink-0 text-body-6 md:text-body-5 text-grey-5 underline hover:text-red-500"
      >
        휴회
      </button>
    </div>
  );
}

export default function PendingWorshipTab({ onRegister }) {
  const { church } = useChurch();
  const pushToast = useToast();
  const [state, setState] = useState({ loading: true, error: false, data: null });
  const [skips, setSkips] = useState([]);
  const [showPastAll, setShowPastAll] = useState(false);
  const [showSkipped, setShowSkipped] = useState(false);

  const windowRange = useCallback(() => {
    const today = new Date();
    return {
      dateFrom: dateKeyOf(addDays(today, -7 * PAST_WEEKS)),
      dateTo: dateKeyOf(addDays(today, 7 * FUTURE_WEEKS)),
    };
  }, []);

  const load = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: false }));
    try {
      const { dateFrom, dateTo } = windowRange();
      const [schedule, { sermons }, juboIssues, skipList] = await Promise.all([
        getWorshipSchedule(),
        searchSermonsAdmin(church.id, { dateFrom, dateTo, size: 500 }),
        getJuboIssues(church.id),
        getWorshipSkips(church.id, { dateFrom, dateTo }),
      ]);
      setSkips(skipList);
      setState({ loading: false, error: false, data: { schedule, sermons, juboIssues } });
    } catch (err) {
      console.error("[PendingWorshipTab] 조회 실패:", err);
      setState({ loading: false, error: true, data: null });
    }
  }, [church.id, windowRange]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleSkip(row) {
    try {
      const created = await createWorshipSkip(church.id, {
        worshipType: row.worshipType,
        date: row.date,
      });
      setSkips((prev) => [...prev, created]);
    } catch (err) {
      console.error("[PendingWorshipTab] 휴회 처리 실패:", err);
      pushToast("휴회 처리에 실패했습니다. 잠시 후 다시 시도해 주세요.", "error");
    }
  }

  async function handleUnskip(id) {
    try {
      await deleteWorshipSkip(church.id, id);
      setSkips((prev) => prev.filter((s) => s.id !== id));
    } catch (err) {
      console.error("[PendingWorshipTab] 휴회 취소 실패:", err);
      pushToast("휴회 취소에 실패했습니다. 잠시 후 다시 시도해 주세요.", "error");
    }
  }

  if (state.loading) {
    return (
      <div className="flex justify-center py-16">
        <BubbleLoader size="sm" />
      </div>
    );
  }
  if (state.error) {
    return (
      <div className="py-16 flex flex-col items-center gap-3 text-grey-5 text-body-5 md:text-body-3">
        <p>등록 예정 예배를 불러오지 못했습니다.</p>
        <button onClick={load} className="text-body-5 text-primary underline">
          다시 시도
        </button>
      </div>
    );
  }

  const rows = buildPendingRows({ ...state.data, skips });
  const byGroup = (isPast, hasJubo) =>
    rows
      .filter((r) => r.isPast === isPast && r.hasJubo === hasJubo)
      .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));

  const pastHasJubo = byGroup(true, true);
  const pastNoJubo = byGroup(true, false);
  const pastTotal = pastHasJubo.length + pastNoJubo.length;
  // 지난 예배는 "주보 있음" 그룹을 먼저 채우고, 남는 자리를 "주보 없음" 그룹으로 채운다.
  const pastVisible = showPastAll ? pastTotal : Math.min(PAST_COLLAPSE_SIZE, pastTotal);
  const groupRowsOf = (g) => {
    if (g.isPast && g.hasJubo) return pastHasJubo.slice(0, pastVisible);
    if (g.isPast && !g.hasJubo)
      return pastNoJubo.slice(0, Math.max(0, pastVisible - pastHasJubo.length));
    return byGroup(g.isPast, g.hasJubo);
  };

  return (
    <div className="flex flex-col gap-6">
      {rows.length === 0 && skips.length === 0 && (
        <div className="py-16 text-center text-grey-5 text-body-5 md:text-body-3">
          등록 예정 예배가 없습니다.
        </div>
      )}
      {GROUPS.map((g) => {
        const groupRows = groupRowsOf(g);
        return groupRows.length === 0 ? null : (
          <div key={g.label}>
            <h3 className="text-body-5 md:text-body-4 font-semibold text-grey-9 mb-2">
              {g.label} ({groupRows.length})
            </h3>
            <div className="flex flex-col gap-2">
              {groupRows.map((row) => (
                <RowCard
                  key={`${row.date}|${row.worshipType}`}
                  row={row}
                  onRegister={onRegister}
                  onSkip={handleSkip}
                />
              ))}
            </div>
          </div>
        );
      })}
      {pastTotal > PAST_COLLAPSE_SIZE && (
        <button
          type="button"
          onClick={() => setShowPastAll((v) => !v)}
          className="text-body-5 items-center text-primary underline w-fit mx-auto"
        >
          {showPastAll
            ? "지난 예배 접기"
            : `지난 예배 더보기 (${pastTotal - PAST_COLLAPSE_SIZE}건 더)`}
        </button>
      )}

      <div className="border-t border-grey-2 pt-4">
        <button
          type="button"
          onClick={() => setShowSkipped((v) => !v)}
          className="text-body-5 text-grey-6 underline"
        >
          휴회 중 {skips.length}건 {showSkipped ? "접기" : "보기"}
        </button>
        {showSkipped && (
          <div className="flex flex-col gap-2 mt-3">
            {skips.length === 0 ? (
              <p className="text-body-5 text-grey-5">휴회 처리된 예배가 없습니다.</p>
            ) : (
              skips.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between gap-3 border border-grey-2 rounded-xl p-3"
                >
                  <span className="text-body-5 text-grey-7">
                    {formatShortDateWithWeekday(s.date)} · {s.worshipType}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleUnskip(s.id)}
                    className="text-body-5 text-primary underline"
                  >
                    휴회 취소
                  </button>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
