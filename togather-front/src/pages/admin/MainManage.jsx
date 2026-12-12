import { useState, useEffect } from "react";
import { useChurch } from "@/contexts/ChurchContext";
import { useFetch } from "@/hooks/useFetch";
import { getWorshipSchedule, updateWorshipSchedule } from "@/services/worshipScheduleService";
import { getChurchProfile, updateChurchProfile } from "@/services/churchProfileService";
import BubbleLoader from "@/components/common/BubbleLoader";
import ImageUploadField from "@/components/admin/ImageUploadField";
import TimePicker from "@/components/admin/TimePicker";
import { formatTimeKorean } from "@/utils/date";
import { useToast } from "@/contexts/ToastContext";
import { useFormDirty } from "@/hooks/useFormDirty";
import { useLeaveGuard } from "@/hooks/useLeaveGuard";

const inputCls =
  "w-full border border-grey-3 rounded-xl px-4 py-3 text-body-5 md:text-body-3 text-grey-10 focus:outline-none focus:border-primary transition-colors";
const rowInputCls =
  "border border-grey-3 rounded-xl px-4 py-2.5 text-body-5 md:text-body-4 text-grey-10 focus:outline-none focus:border-primary";
const labelCls = "block text-body-5 font-semibold text-grey-7 mb-1.5";

function Card({ title, children, description }) {
  return (
    <div className="bg-white rounded-2xl border border-grey-2 p-6">
      <h2 className="text-sub-tit-5 font-bold text-grey-10 mb-1">{title}</h2>
      {description && <p className="text-body-5 text-grey-5 mb-4">{description}</p>}
      <div className={description ? "" : "mt-5"}>{children}</div>
    </div>
  );
}

// ── 요일·시간 선택 → 백엔드로 보내는 기존 time 문자열로 조립 ─────────────
// 백엔드 스키마(name/time/location)는 그대로 둔다 — time 안에 들어갈 문자열을
// 자유 입력 대신 요일 체크박스 + 시간 선택 패널(TimePicker)로 조립해서 만들 뿐이다.
const DAY_SHORT = ["주일", "월", "화", "수", "목", "금", "토"];
const DAY_FULL = ["주일", "월요일", "화요일", "수요일", "목요일", "금요일", "토요일"];

function formatDaysKorean(days) {
  if (days.length === 0) return "";
  if (days.length === 7) return "매일";
  if (days.length === 1) return DAY_FULL[days[0]];
  return "매주 " + [...days].sort((a, b) => a - b).map((d) => DAY_SHORT[d]).join("·");
}

function composeSchedule(days, hhmm) {
  return [formatDaysKorean(days), formatTimeKorean(hhmm)].filter(Boolean).join(" ");
}

/** formatTimeKorean의 역변환 — "오전 9시"/"오후 2시 30분" → "09:00"/"14:30". 형식이
 * 안 맞으면 null(자유 입력 등 파싱 불가). */
function parseTimeToHHMM(str) {
  const m = str.trim().match(/^(오전|오후)\s*(\d{1,2})시(?:\s*(\d{1,2})분)?$/);
  if (!m) return null;
  const [, period, hStr, mStr] = m;
  let h = Number(hStr) % 12;
  if (period === "오후") h += 12;
  const mm = mStr ? Number(mStr) : 0;
  if (h > 23 || mm > 59) return null;
  return `${String(h).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}

/** composeSchedule의 역변환 — 기존 저장값을 요일 체크박스+시간 선택 UI의 초기 상태로
 * 되돌린다. 요일 표기만 있고 시간이 없는 값(예: "주일", "매주 월·화")도 "시간
 * 미정"으로 인식한다 — 그래야 그 상태로 다시 열어도 선택된 요일이 그대로 보이고,
 * 다른 요일을 추가로 고를 때 기존 요일/시간이 사라지지 않는다. 전혀 인식 안 되는
 * 자유 입력 형식이면 matched:false를 돌려줘 "직접 입력" 모드로 보여준다. */
function parseSchedule(time) {
  if (!time) return { matched: true, days: [], hhmm: "" };
  if (time === "매일") return { matched: true, days: [0, 1, 2, 3, 4, 5, 6], hhmm: "" };
  if (time.startsWith("매일 ")) {
    const hhmm = parseTimeToHHMM(time.slice(3));
    return hhmm === null
      ? { matched: false }
      : { matched: true, days: [0, 1, 2, 3, 4, 5, 6], hhmm };
  }
  if (time.startsWith("매주 ")) {
    const rest = time.slice(3);
    const spaceIdx = rest.indexOf(" ");
    const dayPart = spaceIdx === -1 ? rest : rest.slice(0, spaceIdx);
    const timePart = spaceIdx === -1 ? "" : rest.slice(spaceIdx + 1);
    const days = dayPart.split("·").map((d) => DAY_SHORT.indexOf(d));
    if (days.length === 0 || days.some((d) => d === -1)) return { matched: false };
    if (timePart === "") return { matched: true, days, hhmm: "" };
    const hhmm = parseTimeToHHMM(timePart);
    return hhmm === null ? { matched: false } : { matched: true, days, hhmm };
  }
  for (let i = 0; i < DAY_FULL.length; i++) {
    const full = DAY_FULL[i];
    if (time === full) return { matched: true, days: [i], hhmm: "" };
    if (time.startsWith(`${full} `)) {
      const hhmm = parseTimeToHHMM(time.slice(full.length + 1));
      return hhmm === null ? { matched: false } : { matched: true, days: [i], hhmm };
    }
  }
  return { matched: false };
}

/** 예배 시간표 한 줄 — 백엔드 필드는 name/time/location이다(화면 라벨은 "장소").
 * 요일+시간 선택을 기본으로 보여주고, "직접 입력"을 누르면 자유 텍스트로 전환한다.
 * 기존 값이 이 화면이 만드는 형식과 일치하면 요일/시간 선택 UI에 그대로 복원해서
 * 보여주고(안 그러면 건드리는 순간 기존 요일/시간이 사라진다), 전혀 다른 형식의
 * 자유 입력 값이면 처음부터 "직접 입력" 모드로 보여준다. */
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
      <div className="grid gap-3" style={{ gridTemplateColumns: "1fr 1fr auto" }}>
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
          style={{ gridRow: mode === "picker" ? "span 2" : "auto" }}
          className="w-9 h-9 flex items-center justify-center rounded-lg text-grey-5 hover:bg-grey-2 hover:text-red-500 transition-colors"
        >
          <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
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
              <div className="flex items-center gap-2">
                <TimePicker
                  value={timeOfDay}
                  onChange={handleTimeOfDayChange}
                  ariaLabel={`${addLabel} ${index + 1} 시간`}
                />
                <button
                  type="button"
                  onClick={() => setMode("free")}
                  className="ml-auto text-body-5 text-grey-5 underline shrink-0"
                >
                  텍스트 입력
                </button>
              </div>
            </div>
          </>
        ) : (
          <div style={{ gridColumn: "span 2" }}>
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
        onClick={() => onChange([...rows, { _id: crypto.randomUUID(), name: "", time: "", location: "" }])}
        className="mt-1 flex items-center gap-2 text-body-5 md:text-body-4 text-primary font-medium hover:underline w-fit"
      >
        <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
          <line x1="12" y1="5" x2="12" y2="19" />
          <line x1="5" y1="12" x2="19" y2="12" />
        </svg>
        {addLabel} 추가
      </button>
    </div>
  );
}

export default function MainManage() {
  const { church } = useChurch();
  const pushToast = useToast();

  const {
    data: initialSchedule,
    loading: scheduleLoading,
    error: scheduleError,
    refetch: refetchSchedule,
  } = useFetch(getWorshipSchedule, [church.id], null);
  const { data: initialProfile } = useFetch(() => getChurchProfile(church.id), [church.id], null);

  const [regular, setRegular] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [banner, setBanner] = useState({ representativeImageUrl: "", instagramUrl: "" });
  const [appIconUrl, setAppIconUrl] = useState("");
  const [offering, setOffering] = useState({
    bankName: "",
    accountNumber: "",
    accountHolder: "",
    note: "",
  });
  const [saving, setSaving] = useState(false);
  const { isDirty, markLoaded, markSaved } = useFormDirty([
    regular,
    departments,
    banner,
    appIconUrl,
    offering,
  ]);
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

  useEffect(() => {
    if (initialProfile) {
      markLoaded();
      setBanner({
        representativeImageUrl: initialProfile.representativeImageUrl ?? "",
        instagramUrl: initialProfile.instagramUrl ?? "",
      });
      setAppIconUrl(initialProfile.appIconUrl ?? "");
      setOffering({
        bankName: initialProfile.offeringBankName ?? "",
        accountNumber: initialProfile.offeringAccountNumber ?? "",
        accountHolder: initialProfile.offeringAccountHolder ?? "",
        note: initialProfile.offeringNote ?? "",
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialProfile]);

  async function handleSave() {
    setSaving(true);
    try {
      // 예배 시간표는 통째 교체 — 빈 행은 보내지 않는다. _id는 화면 전용이라 제외한다.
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
      // 프로필도 통째 교체 — 교회 프로필 편집 화면이 이 한 곳뿐이므로 모든 필드를 여기서 싣는다.
      await updateChurchProfile(church.id, {
        representativeImageUrl: banner.representativeImageUrl || null,
        instagramUrl: banner.instagramUrl || null,
        offeringBankName: offering.bankName || null,
        offeringAccountNumber: offering.accountNumber || null,
        offeringAccountHolder: offering.accountHolder || null,
        offeringNote: offering.note || null,
        appIconUrl: appIconUrl || null,
      });
      markSaved();
      pushToast("저장되었습니다");
    } catch (err) {
      console.error("[MainManage] 저장 실패:", err);
      pushToast("저장에 실패했습니다. 잠시 후 다시 시도해 주세요.", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="pb-20">
      {leaveGuardModal}
      <div className="mb-6">
        <h1 className="text-sub-tit-4 md:text-headline-5 font-bold text-grey-11">메인 페이지 관리</h1>
      </div>

      <div className="grid gap-5">
        <Card title="홈 배너" description="홈 화면 히어로 영역의 대표 이미지와 슬로건입니다.">
          <ImageUploadField
            id="banner-image"
            label="배너 이미지"
            value={banner.representativeImageUrl}
            onChange={(url) => setBanner((p) => ({ ...p, representativeImageUrl: url }))}
            hint="* 비워두면 기본 배너 이미지가 표시됩니다"
            aspect={21 / 9}
          />
        </Card>

        <Card title="앱 아이콘" description="홈 화면에 설치했을 때 보이는 아이콘입니다. 정사각형 이미지를 권장하며, 비워두면 기본 아이콘이 표시됩니다.">
          <ImageUploadField
            id="app-icon"
            value={appIconUrl}
            onChange={setAppIconUrl}
            aspect={1}
            maxWidthClass="max-w-[15rem]"
          />
        </Card>

        <Card title="헌금 안내" description="주보의 헌금 안내 영역에 표시됩니다. 비워두면 해당 영역이 숨겨집니다.">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className={labelCls} htmlFor="offering-bank">
                은행명
              </label>
              <input
                id="offering-bank"
                className={inputCls}
                value={offering.bankName}
                onChange={(e) => setOffering((p) => ({ ...p, bankName: e.target.value }))}
                placeholder="예) OO은행"
              />
            </div>
            <div>
              <label className={labelCls} htmlFor="offering-account">
                계좌번호
              </label>
              <input
                id="offering-account"
                className={inputCls}
                value={offering.accountNumber}
                onChange={(e) => setOffering((p) => ({ ...p, accountNumber: e.target.value }))}
                placeholder="예) 000-000000-00-000"
              />
            </div>
            <div>
              <label className={labelCls} htmlFor="offering-holder">
                예금주
              </label>
              <input
                id="offering-holder"
                className={inputCls}
                value={offering.accountHolder}
                onChange={(e) => setOffering((p) => ({ ...p, accountHolder: e.target.value }))}
                placeholder="예) OO교회"
              />
            </div>
          </div>
          <div className="mt-4">
            <label className={labelCls} htmlFor="offering-note">
              안내 문구
            </label>
            <textarea
              id="offering-note"
              className={inputCls}
              rows={3}
              value={offering.note}
              onChange={(e) => setOffering((p) => ({ ...p, note: e.target.value }))}
              placeholder="예) 헌금은 예배 전후에 안내함을 이용해 주세요."
            />
          </div>
        </Card>

        <Card
          title="예배 시간표"
          description="여기서 저장한 내용이 홈 화면과 예배 안내 페이지에 그대로 표시됩니다."
        >
          {scheduleLoading ? (
            <div className="flex justify-center py-8">
          <BubbleLoader size="sm" />
        </div>
          ) : scheduleError ? (
            <div className="flex items-center gap-2">
              <p className="text-body-5 md:text-body-4 text-grey-5">예배 시간표를 불러오지 못했습니다.</p>
              <button onClick={refetchSchedule} className="text-body-5 text-primary underline">
                다시 시도
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-7">
              <div>
                <h3 className="text-body-5 md:text-body-4 font-semibold text-grey-9 mb-3">정기 예배</h3>
                <ScheduleRows rows={regular} onChange={setRegular} addLabel="정기 예배" />
              </div>
              <div>
                <h3 className="text-body-5 md:text-body-4 font-semibold text-grey-9 mb-3">부서별 예배</h3>
                <ScheduleRows rows={departments} onChange={setDepartments} addLabel="부서별 예배" />
              </div>
            </div>
          )}
        </Card>

        <Card title="푸터" description="화면 하단 푸터에 노출되는 SNS 링크입니다.">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelCls} htmlFor="banner-instagram">
                인스타그램 URL
              </label>
              <input
                id="banner-instagram"
                className={inputCls}
                value={banner.instagramUrl}
                onChange={(e) => setBanner((p) => ({ ...p, instagramUrl: e.target.value }))}
                placeholder="https://www.instagram.com/..."
              />
            </div>
            <div>
              <label className={labelCls}>유튜브 채널</label>
              <p className="text-body-5 md:text-body-3 text-grey-10 py-3">{church.social?.youtube || "-"}</p>
              <p className="text-body-5 text-grey-5">* 수정은 사이트 기본 설정에서 합니다.</p>
            </div>
          </div>
        </Card>
      </div>

      {/* 액션 바 — 콘텐츠에 섞이지 않도록 화면 하단에 폭 전체를 차지하는 띠로 고정
          (교회소개 관리의 SectionEditorLayout과 동일한 패턴) */}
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
