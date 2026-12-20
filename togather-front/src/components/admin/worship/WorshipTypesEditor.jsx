import { useState, useEffect } from "react";
import { useChurch } from "@/contexts/ChurchContext";
import { useFetch } from "@/hooks/useFetch";
import { getWorshipSchedule, updateWorshipSchedule } from "@/services/worshipScheduleService";
import BubbleLoader from "@/components/common/BubbleLoader";
import TimePicker from "@/components/admin/TimePicker";
import { useToast } from "@/contexts/ToastContext";
import { useFormDirty } from "@/hooks/useFormDirty";
import { useLeaveGuard } from "@/hooks/useLeaveGuard";
import { DAY_SHORT, composeSchedule, parseSchedule } from "@/utils/worshipScheduleFormat";

const rowInputCls =
  "border border-grey-3 rounded-xl px-4 py-2.5 text-body-5 md:text-body-4 text-grey-10 focus:outline-none focus:border-primary";
const labelCls = "block text-body-5 font-semibold text-grey-7 mb-1.5";

/** 예배 종류 한 줄 — 백엔드 필드는 name/time/location이다(화면 라벨은 "장소").
 * 요일+시간 선택을 기본으로 보여주고, "텍스트 입력"을 누르면 자유 텍스트로 전환한다.
 * 기존 값이 이 화면이 만드는 형식과 일치하면 요일/시간 선택 UI에 그대로 복원해서
 * 보여주고(안 그러면 건드리는 순간 기존 요일/시간이 사라진다), 전혀 다른 형식의
 * 자유 입력 값이면 처음부터 "텍스트 입력" 모드로 보여준다. */
function ScheduleRow({ row, index, addLabel, onUpdate, onRemove }) {
  const [mode, setMode] = useState(() => (parseSchedule(row.time).matched ? "picker" : "free"));
  const [days, setDays] = useState(() => parseSchedule(row.time).days ?? []);
  const [timeOfDay, setTimeOfDay] = useState(() => parseSchedule(row.time).hhmm ?? "");

  function toggleDay(d) {
    const next = days.includes(d) ? days.filter((x) => x !== d) : [...days, d];
    setDays(next);
    onUpdate("time", composeSchedule(next, timeOfDay));
  }

  function toggleEveryDay() {
    const next = days.length === 7 ? [] : [0, 1, 2, 3, 4, 5, 6];
    setDays(next);
    onUpdate("time", composeSchedule(next, timeOfDay));
  }

  function handleTimeOfDayChange(v) {
    setTimeOfDay(v);
    onUpdate("time", composeSchedule(days, v));
  }

  function switchToPicker() {
    setDays([]);
    setTimeOfDay("");
    onUpdate("time", "");
    setMode("picker");
  }

  return (
    <div className="border border-grey-2 rounded-xl p-3">
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_1fr_auto] gap-3">
        <div>
          <label className={labelCls}>예배명</label>
          <input
            className={`${rowInputCls} w-full`}
            value={row.name}
            onChange={(e) => onUpdate("name", e.target.value)}
            placeholder="예배명"
            aria-label={`${addLabel} ${index + 1} 예배명`}
          />
        </div>
        <div>
          <label className={labelCls}>장소</label>
          <input
            className={`${rowInputCls} w-full`}
            value={row.location}
            onChange={(e) => onUpdate("location", e.target.value)}
            placeholder="장소"
            aria-label={`${addLabel} ${index + 1} 장소`}
          />
        </div>
        <button
          onClick={onRemove}
          aria-label={`${addLabel} ${index + 1} 삭제`}
          className={`w-9 h-9 flex items-center justify-center rounded-lg text-grey-5 hover:bg-grey-2 hover:text-red-500 transition-colors order-last justify-self-end lg:order-none lg:justify-self-auto ${mode === "picker" ? "lg:row-span-2" : ""}`}
        >
          <svg
            width="16"
            height="16"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            viewBox="0 0 24 24"
          >
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>

        {mode === "picker" ? (
          <>
            <div>
              <label className={labelCls}>요일</label>
              <div className="flex flex-wrap gap-2">
                {DAY_SHORT.map((label, d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => toggleDay(d)}
                    aria-pressed={days.includes(d)}
                    className={`px-3 py-1.5 rounded-full text-body-5 font-semibold border transition-colors ${
                      days.includes(d)
                        ? "bg-primary text-white border-primary"
                        : "border-grey-3 text-grey-7 hover:border-primary hover:text-primary"
                    }`}
                  >
                    {label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={toggleEveryDay}
                  aria-pressed={days.length === 7}
                  className={`px-3 py-1.5 rounded-full text-body-5 font-semibold border transition-colors ${
                    days.length === 7
                      ? "bg-primary text-white border-primary"
                      : "border-grey-3 text-grey-7 hover:border-primary hover:text-primary"
                  }`}
                >
                  매일
                </button>
              </div>
            </div>
            <div>
              <label className={labelCls}>시간</label>
              <div className="flex flex-col lg:flex-row lg:items-center gap-2">
                <TimePicker
                  value={timeOfDay}
                  onChange={handleTimeOfDayChange}
                  ariaLabel={`${addLabel} ${index + 1} 시간`}
                  widthClassName="w-full lg:w-48"
                />
                <button
                  type="button"
                  onClick={() => setMode("free")}
                  className="self-start lg:self-auto lg:ml-auto text-body-5 text-grey-5 underline shrink-0"
                >
                  텍스트 입력
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="lg:col-span-2">
            <label className={labelCls}>요일 및 시간</label>
            <div className="flex items-center gap-2">
              <input
                className={`${rowInputCls} flex-1`}
                value={row.time}
                onChange={(e) => onUpdate("time", e.target.value)}
                placeholder="예: * 부서 별 상이"
                aria-label={`${addLabel} ${index + 1} 시간`}
              />
              <button
                type="button"
                onClick={switchToPicker}
                className="text-body-5 text-grey-5 underline shrink-0"
              >
                버튼 입력
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function ScheduleRows({ rows, onChange, addLabel }) {
  const update = (i, field, val) =>
    onChange(rows.map((r, idx) => (idx === i ? { ...r, [field]: val } : r)));

  return (
    <div className="flex flex-col gap-3">
      {rows.map((w, i) => (
        <ScheduleRow
          key={w._id}
          row={w}
          index={i}
          addLabel={addLabel}
          onUpdate={(field, val) => update(i, field, val)}
          onRemove={() => onChange(rows.filter((_, idx) => idx !== i))}
        />
      ))}
      <button
        onClick={() =>
          onChange([...rows, { _id: crypto.randomUUID(), name: "", time: "", location: "" }])
        }
        className="mt-1 flex items-center gap-2 text-body-5 md:text-body-4 text-primary font-medium hover:underline w-fit"
      >
        <svg
          width="16"
          height="16"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          viewBox="0 0 24 24"
        >
          <line x1="12" y1="5" x2="12" y2="19" />
          <line x1="5" y1="12" x2="19" y2="12" />
        </svg>
        {addLabel} 추가
      </button>
    </div>
  );
}

export default function WorshipTypesEditor() {
  const { church } = useChurch();
  const pushToast = useToast();
  const {
    data: initialSchedule,
    loading: scheduleLoading,
    error: scheduleError,
    refetch: refetchSchedule,
  } = useFetch(getWorshipSchedule, [church.id], null);

  const [regular, setRegular] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [saving, setSaving] = useState(false);
  const { isDirty, markLoaded, markSaved } = useFormDirty([regular, departments]);
  const leaveGuardModal = useLeaveGuard(isDirty);

  useEffect(() => {
    if (initialSchedule) {
      markLoaded();
      // 각 줄에 화면 전용 _id를 붙인다 — 리스트에서 줄을 지워도 다른 줄의 요일/시간
      // 선택 UI 상태가 엉뚱한 줄로 섞이지 않게 React key로 쓴다. 저장 시 제거한다.
      const withId = (r) => ({ ...r, _id: crypto.randomUUID() });
      setRegular((initialSchedule.regular ?? []).map(withId));
      setDepartments((initialSchedule.departments ?? []).map(withId));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialSchedule]);

  async function handleSave() {
    setSaving(true);
    try {
      // 빈 행은 보내지 않는다. _id는 화면 전용이라 제외한다.
      const notBlank = (r) => r.name.trim() || r.time.trim() || r.location.trim();
      const stripId = (r) => {
        const rest = { ...r };
        delete rest._id;
        return rest;
      };
      await updateWorshipSchedule({
        regular: regular.filter(notBlank).map(stripId),
        departments: departments.filter(notBlank).map(stripId),
      });
      markSaved();
      pushToast("저장되었습니다");
    } catch (err) {
      console.error("[WorshipTypesEditor] 저장 실패:", err);
      pushToast("저장에 실패했습니다. 잠시 후 다시 시도해 주세요.", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="pb-20">
      {leaveGuardModal}
      <div className="bg-white rounded-2xl border border-grey-2 p-6">
        <h2 className="text-sub-tit-5 font-bold text-grey-10 mb-1">예배 종류 설정</h2>
        <p className="text-body-5 text-grey-5 mb-4">
          여기서 저장한 내용이 홈 화면과 예배 안내 페이지, 등록 예정 예배 목록에 그대로 반영됩니다.
        </p>
        {scheduleLoading ? (
          <div className="flex justify-center py-8">
            <BubbleLoader size="sm" />
          </div>
        ) : scheduleError ? (
          <div className="flex items-center gap-2">
            <p className="text-body-5 md:text-body-4 text-grey-5">
              예배 종류를 불러오지 못했습니다.
            </p>
            <button onClick={refetchSchedule} className="text-body-5 text-primary underline">
              다시 시도
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-7">
            <div>
              <h3 className="text-body-5 md:text-body-4 font-semibold text-grey-9 mb-3">
                정기 예배
              </h3>
              <ScheduleRows rows={regular} onChange={setRegular} addLabel="정기 예배" />
            </div>
            <div>
              <h3 className="text-body-5 md:text-body-4 font-semibold text-grey-9 mb-3">
                부서별 예배
              </h3>
              <ScheduleRows rows={departments} onChange={setDepartments} addLabel="부서별 예배" />
            </div>
          </div>
        )}
      </div>

      <div className="fixed bottom-0 left-0 md:left-[var(--size-220)] right-0 z-40 bg-white border-t border-grey-2 shadow-[var(--shadow-sticky-top-sm)] px-4 md:px-8 py-3 flex items-center justify-end gap-2 flex-wrap">
        <button
          onClick={handleSave}
          disabled={saving || scheduleLoading}
          className="shrink-0 whitespace-nowrap px-3 md:px-5 py-2 md:py-2.5 rounded-xl bg-primary text-white text-body-5 md:text-body-4 font-semibold disabled:opacity-50 transition-colors"
        >
          {saving ? "저장 중..." : "변경사항 저장"}
        </button>
      </div>
    </div>
  );
}
