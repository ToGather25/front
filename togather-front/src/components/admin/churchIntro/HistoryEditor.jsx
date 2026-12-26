import { useState, useEffect, useRef } from "react";
import { useChurch } from "@/contexts/ChurchContext";
import { useToast } from "@/contexts/ToastContext";
import { updateChurchIntroSection, patchChurchIntroSection } from "@/services/churchIntroService";
import History from "@/components/church/History";
import { HistoryTab } from "@/pages/Church/MobileChurch";
import ResponsivePreview from "@/components/admin/ResponsivePreview";
import SectionEditorLayout from "@/components/admin/SectionEditorLayout";
import CharCountTextarea from "@/components/admin/CharCountTextarea";
import ImageUploadField from "@/components/admin/ImageUploadField";
import DatePicker, { DatePickerPopover } from "@/components/ui/DatePicker";
import { useFormDirty } from "@/hooks/useFormDirty";

const inputCls =
  "w-full border border-grey-3 rounded-xl px-3.5 py-2.5 text-body-4 text-grey-10 focus:outline-none focus:border-primary transition-colors";
const labelCls = "block text-body-5 font-semibold text-grey-7 mb-1.5";
const EVENT_CONTENT_MAX = 50;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function Card({ title, children }) {
  return (
    <div className="bg-white rounded-2xl border border-grey-2 p-6">
      <h2 className="text-body-3 font-bold text-grey-10 mb-5">{title}</h2>
      {children}
    </div>
  );
}

function emptyBox() {
  return { era: "", image: "", events: [{ date: "", content: "" }] };
}

/** 연혁 한 줄의 날짜 — 텍스트 입력은 항상 가능하고(기존 "2026.01.01" 같은 자유 형식도
 * 그대로 유지), 옆 달력 아이콘을 누르면 테마 적용된 커스텀 캘린더가 열려 고르는 대로
 * 텍스트 입력란에 채워진다. 두 방식이 모드 전환 없이 같은 입력란에서 동시에 된다. */
function HistoryEventRow({ event, onUpdate, onRemove }) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const pickerWrapRef = useRef(null);
  const contentLen = event.content.length;
  const isoFromDots = event.date.replaceAll(".", "-");
  const selectedIso = ISO_DATE_RE.test(isoFromDots) ? isoFromDots : undefined;

  useEffect(() => {
    if (!pickerOpen) return;
    function onClickOutside(e) {
      if (pickerWrapRef.current && !pickerWrapRef.current.contains(e.target)) setPickerOpen(false);
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, [pickerOpen]);

  function handlePickDate(iso) {
    onUpdate("date", iso.replaceAll("-", "."));
    setPickerOpen(false);
  }

  return (
    <div className="relative border border-grey-2 rounded-xl p-3 pt-8 lg:p-4 lg:pt-9">
      <button
        type="button"
        onClick={onRemove}
        aria-label="연혁 항목 삭제"
        className="absolute top-2.5 right-2.5 w-7 h-7 flex items-center justify-center rounded-lg text-grey-5 hover:bg-grey-1 hover:text-red-500 transition-colors"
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
      <div className="flex flex-col lg:flex-row lg:items-start gap-2">
        <div className="w-full lg:w-40 shrink-0 relative" ref={pickerWrapRef}>
          <input
            type="text"
            className={`${inputCls} pr-9`}
            aria-label="연혁 날짜"
            placeholder="예) 2026.01.01"
            value={event.date}
            onChange={(e) => onUpdate("date", e.target.value)}
          />
          <button
            type="button"
            onClick={() => setPickerOpen((o) => !o)}
            aria-label="날짜 선택"
            aria-expanded={pickerOpen}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-grey-5 hover:text-primary transition-colors"
          >
            <svg
              width="16"
              height="16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              viewBox="0 0 24 24"
            >
              <rect x="3" y="4" width="18" height="18" rx="2" />
              <path d="M3 9h18M8 2v4M16 2v4" />
            </svg>
          </button>
          {pickerOpen && <DatePickerPopover selected={selectedIso} onSelect={handlePickDate} />}
        </div>
        <div className="flex-1 min-w-0">
          <input
            className={inputCls}
            aria-label="연혁 내용"
            placeholder="내용"
            maxLength={EVENT_CONTENT_MAX}
            value={event.content}
            onChange={(e) => onUpdate("content", e.target.value)}
          />
          <p
            className={`mt-1 text-caption ${contentLen >= EVENT_CONTENT_MAX ? "text-red-500" : "text-grey-5"}`}
          >
            {contentLen}/{EVENT_CONTENT_MAX}자
          </p>
        </div>
      </div>
    </div>
  );
}

/** 연혁 박스 하나 — 공개 화면(History.jsx)의 타임라인 한 칸(대표 이미지 + 시대 구분 +
 * 그 아래 여러 연혁 항목)과 그대로 대응한다. 박스 자체를 위/아래로 옮길 수 있고, 삭제하면
 * 그 안의 항목도 함께 사라진다. */
function HistoryBoxEditor({ box, index, isFirst, isLast, onUpdate, onMove, onRemove }) {
  function updateEvent(eventIndex, field, value) {
    onUpdate({
      ...box,
      events: box.events.map((ev, i) => (i === eventIndex ? { ...ev, [field]: value } : ev)),
    });
  }
  function addEvent() {
    onUpdate({ ...box, events: [...box.events, { date: "", content: "" }] });
  }
  function removeEvent(eventIndex) {
    onUpdate({ ...box, events: box.events.filter((_, i) => i !== eventIndex) });
  }

  return (
    <div className="border border-grey-2 rounded-xl p-4">
      <div className="flex items-center justify-between gap-3 mb-4">
        <input
          className={`${inputCls} max-w-[var(--size-160)]`}
          aria-label={`연혁 박스 ${index + 1} 시대 구분`}
          placeholder="시대 구분 (예: 2020~)"
          value={box.era}
          onChange={(e) => onUpdate({ ...box, era: e.target.value })}
        />
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onMove(-1)}
            disabled={isFirst}
            aria-label="박스 위로 이동"
            className="w-8 h-8 flex items-center justify-center rounded-lg text-grey-5 hover:bg-grey-1 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            ↑
          </button>
          <button
            type="button"
            onClick={() => onMove(1)}
            disabled={isLast}
            aria-label="박스 아래로 이동"
            className="w-8 h-8 flex items-center justify-center rounded-lg text-grey-5 hover:bg-grey-1 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            ↓
          </button>
          <button
            type="button"
            onClick={onRemove}
            className="text-caption text-grey-5 hover:text-red-500 px-2"
          >
            박스 삭제
          </button>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-4">
        <div className="w-full md:w-48 shrink-0">
          <ImageUploadField
            id={`history-box-image-${index}`}
            label="대표 이미지"
            value={box.image}
            onChange={(url) => onUpdate({ ...box, image: url })}
            aspect={4 / 3}
          />
        </div>
        <div className="flex-1 min-w-0 flex flex-col gap-3">
          {box.events.map((ev, i) => (
            <HistoryEventRow
              key={i}
              event={ev}
              onUpdate={(field, value) => updateEvent(i, field, value)}
              onRemove={() => removeEvent(i)}
            />
          ))}
          <button
            type="button"
            onClick={addEvent}
            className="flex items-center gap-2 text-body-5 text-primary font-medium hover:underline w-fit"
          >
            + 연혁 항목 추가
          </button>
        </div>
      </div>
    </div>
  );
}

export default function HistoryEditor() {
  const { church } = useChurch();
  const pushToast = useToast();
  const [description, setDescription] = useState("");
  const [foundedYear, setFoundedYear] = useState("");
  const [foundedDate, setFoundedDate] = useState("");
  const [boxes, setBoxes] = useState([]);
  const [saving, setSaving] = useState(false);
  const { isDirty, markLoaded, markSaved } = useFormDirty([
    description,
    foundedYear,
    foundedDate,
    boxes,
  ]);

  useEffect(() => {
    const h = church.history;
    if (!h) return;
    markLoaded();
    setDescription(h.description ?? "");
    setFoundedYear(h.foundedYear ?? "");
    setFoundedDate(h.foundedDate ?? "");
    setBoxes(
      (h.items ?? []).map((item) => ({
        era: item.era ?? "",
        image: item.image ?? "",
        events: item.events?.length ? item.events : [{ date: "", content: "" }],
      })),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [church.history]);

  // 설립일을 입력하면 설립년도도 그 연도로 맞춘다 — 둘이 어긋나면 PUT 저장 시 백엔드가 400을 낸다.
  function handleFoundedDateChange(value) {
    setFoundedDate(value);
    if (value) setFoundedYear(String(new Date(value).getFullYear()));
  }

  function updateBox(index, nextBox) {
    setBoxes((prev) => prev.map((b, i) => (i === index ? nextBox : b)));
  }
  function moveBox(index, dir) {
    setBoxes((prev) => {
      const j = index + dir;
      if (j < 0 || j >= prev.length) return prev;
      const next = [...prev];
      [next[index], next[j]] = [next[j], next[index]];
      return next;
    });
  }
  function removeBox(index) {
    setBoxes((prev) => prev.filter((_, i) => i !== index));
  }
  function addBox() {
    setBoxes((prev) => [...prev, emptyBox()]);
  }

  // 빈 항목/빈 박스는 저장 전에 걸러낸다 — era도 내용도 전부 비어 있으면 통째로 뺀다.
  const cleanItems = boxes
    .map((box) => ({
      era: box.era,
      image: box.image || null,
      events: box.events.filter((ev) => ev.date.trim() || ev.content.trim()),
    }))
    .filter((box) => box.era.trim() || box.image || box.events.length > 0);

  async function handleSave() {
    setSaving(true);
    try {
      // 연혁 날짜는 PATCH로 보존/삭제하고, 나머지 연혁 콘텐츠는 기존처럼 PUT 전체교체로 저장한다.
      // PUT 바디에 foundedDate를 넣지 않으면 백엔드가 방금 PATCH로 저장한 날짜를 보존한다.
      await patchChurchIntroSection("HISTORY", { foundedDate: foundedDate || null });
      await updateChurchIntroSection("HISTORY", {
        description,
        foundedYear: foundedYear ? Number(foundedYear) : null,
        items: cleanItems,
      });
      markSaved();
      pushToast("저장되었습니다");
    } catch (err) {
      console.error("[HistoryEditor] 저장 실패:", err);
      pushToast("저장에 실패했습니다. 다시 시도해 주세요.", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <SectionEditorLayout
      title="교회 연혁"
      description="교회소개 > 교회 연혁 탭에 노출됩니다."
      overrides={{
        history: { description, foundedYear: Number(foundedYear) || null, items: cleanItems },
      }}
      preview={<ResponsivePreview mobile={HistoryTab} desktop={History} />}
      isDirty={isDirty}
      actions={
        <>
          <button
            onClick={handleSave}
            disabled={saving}
            className="shrink-0 whitespace-nowrap px-3 md:px-5 py-2 md:py-2.5 rounded-xl bg-primary text-white text-body-5 md:text-body-4 font-semibold disabled:opacity-50 transition-colors"
          >
            {saving ? "저장 중..." : "저장"}
          </button>
        </>
      }
    >
      <Card title="설립년도 및 소개 문구">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="lg:max-w-[var(--size-220)]">
              <label className={labelCls} htmlFor="history-founded-date">
                설립일 (선택)
              </label>
              <DatePicker
                id="history-founded-date"
                value={foundedDate}
                onChange={(e) => handleFoundedDateChange(e.target.value)}
              />
            </div>
            <div className="lg:max-w-[var(--size-200)]">
              <label className={labelCls}>설립년도</label>
              <input
                className={inputCls}
                value={foundedYear}
                onChange={(e) => setFoundedYear(e.target.value)}
                placeholder="예) 1985"
                inputMode="numeric"
                disabled={!!foundedDate}
              />
            </div>
          </div>
          <CharCountTextarea
            id="history-description"
            label="연혁 소개 문구 (한두 문단)"
            value={description}
            onChange={setDescription}
            min={300}
            max={600}
            rows={6}
          />
        </div>
      </Card>

      <Card title="연혁 박스">
        <p className="text-body-5 text-grey-5 mb-3">
          박스 하나가 타임라인 한 칸(대표 이미지, 시대 구분, 항목)이 됩니다.
          <br/> 위/아래 버튼으로 노출 순서를 바꿀 수 있습니다.
        </p>
        <div className="flex flex-col gap-4">
          {boxes.map((box, i) => (
            <HistoryBoxEditor
              key={i}
              box={box}
              index={i}
              isFirst={i === 0}
              isLast={i === boxes.length - 1}
              onUpdate={(next) => updateBox(i, next)}
              onMove={(dir) => moveBox(i, dir)}
              onRemove={() => removeBox(i)}
            />
          ))}
          <button
            type="button"
            onClick={addBox}
            className="flex items-center gap-2 text-body-4 text-primary font-medium hover:underline w-fit"
          >
            + 연혁 박스 추가
          </button>
        </div>
      </Card>
    </SectionEditorLayout>
  );
}
