import { useState, useEffect } from "react";
import { useChurch } from "@/contexts/ChurchContext";
import { useToast } from "@/contexts/ToastContext";
import { updateChurchIntroSection } from "@/services/churchIntroService";
import Direction from "@/components/church/Direction";
import { DirectionTab } from "@/pages/Church/MobileChurch";
import ResponsivePreview from "@/components/admin/ResponsivePreview";
import SectionEditorLayout from "@/components/admin/SectionEditorLayout";
import RepeatableFieldRows from "@/components/admin/RepeatableFieldRows";
import KakaoAddressSearchModal from "@/components/admin/KakaoAddressSearchModal";
import { filterBlankRows } from "@/components/admin/repeatableRows";
import { toTransitLegs } from "@/utils/transitLegs";
import { useFormDirty } from "@/hooks/useFormDirty";

const inputCls =
  "w-full border border-grey-3 rounded-xl px-3.5 py-2.5 text-body-4 text-grey-10 focus:outline-none focus:border-primary transition-colors";
const labelCls = "block text-body-5 font-semibold text-grey-7 mb-1.5";

const DETAIL_FIELDS = [
  { key: "label", placeholder: "항목 (예: 주차 요금)" },
  { key: "value", placeholder: "내용" },
];
const emptyLeg = () => ({ label: "", lat: null, lng: null });
// 기본 3구간(지하철/버스/하차)으로 시작하지만 고정은 아니다 — 교회마다 대중교통 경로
// 구성이 다를 수 있어(버스만 있거나 환승이 여러 번이거나) 구간을 자유롭게 추가·삭제한다.
const emptyTransit = () => ({ legs: [emptyLeg(), emptyLeg(), emptyLeg()] });

/** 예전 고정 3칸(subway/bus/dropoff) 데이터도 그대로 불러와 구간 목록으로 보여준다 —
 * 공개 화면(toTransitLegs)과 같은 규칙으로 구성하고, 입력창용으로 빈 값을 채워 넣는다. */
function toLegsRow(t) {
  const legs = toTransitLegs(t).map((leg) => ({
    label: leg.label ?? "",
    lat: leg.lat ?? null,
    lng: leg.lng ?? null,
  }));
  return { legs: legs.length > 0 ? legs : [emptyLeg()] };
}
const defaultLot = () => ({
  name: "",
  details: [
    { label: "주차 요금", value: "" },
    { label: "이용 가능 시간", value: "" },
    { label: "안내", value: "" },
  ],
});

function Card({ title, children }) {
  return (
    <div className="bg-white rounded-2xl border border-grey-2 p-6">
      <h2 className="text-body-3 font-bold text-grey-10 mb-5">{title}</h2>
      {children}
    </div>
  );
}

function PinSearchIcon({ className }) {
  return (
    <svg
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
      />
      <circle cx="12" cy="10.5" r="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ChevronIcon() {
  return (
    <svg
      className="w-4 h-4 text-grey-4 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
    </svg>
  );
}

/** 구간 하나 — 자유 텍스트로 직접 입력해도 되고, 오른쪽 핀 아이콘을 누르면 카카오맵
 * 주소 검색 팝업이 열려 주소/좌표를 채운다(차량운행 경유지와 같은 패턴). */
function LegInput({ value, onChange, onPickAddress, ariaLabel }) {
  return (
    <div className="relative flex-1 min-w-[var(--size-140)]">
      <input
        className={`${inputCls} pr-9`}
        value={value}
        placeholder="지하철역/버스 번호/하차 지점 등"
        onChange={(e) => onChange(e.target.value)}
        aria-label={ariaLabel}
      />
      <button
        type="button"
        onClick={onPickAddress}
        aria-label={`${ariaLabel} 주소 검색`}
        className="absolute right-2 top-1/2 -translate-y-1/2 text-grey-5 hover:text-primary transition-colors"
      >
        <PinSearchIcon className="w-4 h-4" />
      </button>
    </div>
  );
}

/** 대중교통 한 줄 — 구간(지하철/버스/하차 등)이 교회마다 다를 수 있어 고정 3칸이 아니라
 * 자유롭게 추가·삭제 가능한 구간 목록으로 구성한다. 구간 사이에는 공개 화면과 같은
 * ">" 아이콘을 넣어 이동 순서를 보여준다. */
function TransitRow({
  row,
  index,
  onUpdateLeg,
  onAddLeg,
  onRemoveLeg,
  onRemoveRow,
  onPickAddress,
}) {
  return (
    <div className="relative border border-grey-2 rounded-xl p-3 pt-9">
      <button
        type="button"
        onClick={onRemoveRow}
        aria-label={`대중교통 ${index + 1} 삭제`}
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
      <div className="flex flex-wrap items-center gap-2">
        {row.legs.map((leg, legIdx) => (
          <div key={legIdx} className="flex items-center gap-2">
            <div className="flex items-center gap-1">
              <LegInput
                value={leg.label}
                onChange={(label) => onUpdateLeg(legIdx, { label })}
                onPickAddress={() => onPickAddress(legIdx)}
                ariaLabel={`대중교통 ${index + 1} 구간 ${legIdx + 1}`}
              />
              {row.legs.length > 1 && (
                <button
                  type="button"
                  onClick={() => onRemoveLeg(legIdx)}
                  aria-label={`대중교통 ${index + 1} 구간 ${legIdx + 1} 삭제`}
                  className="shrink-0 w-7 h-7 flex items-center justify-center rounded-lg text-grey-4 hover:bg-grey-1 hover:text-red-500 transition-colors"
                >
                  ×
                </button>
              )}
            </div>
            {legIdx < row.legs.length - 1 && <ChevronIcon />}
          </div>
        ))}
        <button
          type="button"
          onClick={onAddLeg}
          aria-label={`대중교통 ${index + 1} 구간 추가`}
          className="shrink-0 w-9 h-9 flex items-center justify-center rounded-lg border border-dashed border-grey-3 text-grey-5 hover:border-primary hover:text-primary transition-colors"
        >
          +
        </button>
      </div>
    </div>
  );
}

export default function DirectionEditor() {
  const { church } = useChurch();
  const pushToast = useToast();
  const [transit, setTransit] = useState([]);
  const [lots, setLots] = useState([]);
  const [saving, setSaving] = useState(false);
  const [picker, setPicker] = useState(null); // { rowIndex, legIndex } | null
  const { isDirty, markLoaded, markSaved } = useFormDirty([transit, lots]);

  useEffect(() => {
    if (!church.publicTransit && !church.parking?.lots) return;
    markLoaded();
    if (church.publicTransit) {
      setTransit(church.publicTransit.map(toLegsRow));
    }
    if (church.parking?.lots) setLots(church.parking.lots);
  }, [church.publicTransit, church.parking]);

  // 구간 중 라벨이 빈 것은 저장 시 제외하고, 그 결과 구간이 하나도 안 남는 노선은
  // 노선 자체를 뺀다 — 입력 중 빈 칸을 남겨둬도 저장 결과가 지저분해지지 않는다.
  const cleanTransit = transit
    .map((row) => ({ legs: row.legs.filter((leg) => leg.label.trim()) }))
    .filter((row) => row.legs.length > 0);
  const cleanLots = lots
    .filter((lot) => lot.name.trim())
    .map((lot) => ({ ...lot, details: filterBlankRows(lot.details, DETAIL_FIELDS) }));

  function updateLeg(rowIndex, legIndex, patch) {
    setTransit((prev) =>
      prev.map((row, ri) =>
        ri !== rowIndex
          ? row
          : { legs: row.legs.map((leg, li) => (li === legIndex ? { ...leg, ...patch } : leg)) },
      ),
    );
  }
  function addLeg(rowIndex) {
    setTransit((prev) =>
      prev.map((row, ri) => (ri !== rowIndex ? row : { legs: [...row.legs, emptyLeg()] })),
    );
  }
  function removeLeg(rowIndex, legIndex) {
    setTransit((prev) =>
      prev.map((row, ri) =>
        ri !== rowIndex ? row : { legs: row.legs.filter((_, li) => li !== legIndex) },
      ),
    );
  }
  function removeTransit(i) {
    setTransit((prev) => prev.filter((_, idx) => idx !== i));
  }
  function addTransit() {
    setTransit((prev) => [...prev, emptyTransit()]);
  }

  function updateLot(i, patch) {
    setLots((prev) => prev.map((lot, idx) => (idx === i ? { ...lot, ...patch } : lot)));
  }

  async function handleSave() {
    setSaving(true);
    try {
      await Promise.all([
        updateChurchIntroSection("DIRECTIONS", cleanTransit),
        updateChurchIntroSection("PARKING", { lots: cleanLots }),
      ]);
      markSaved();
      pushToast("저장되었습니다");
    } catch (err) {
      console.error("[DirectionEditor] 저장 실패:", err);
      pushToast("저장에 실패했습니다. 다시 시도해 주세요.", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <SectionEditorLayout
      title="오시는 길"
      description="교회소개 > 오시는 길 탭에 노출됩니다. 주소·지도는 사이트 기본 설정 값을 그대로 씁니다."
      overrides={{ publicTransit: cleanTransit, parking: { lots: cleanLots } }}
      preview={<ResponsivePreview mobile={DirectionTab} desktop={Direction} />}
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
      <Card title="대중교통 안내">
        <p className="text-body-5 text-grey-5 mb-3">
          구간을 자유롭게 추가 및 삭제할 수 있습니다.
          <br/> 핀 아이콘을 누르면 주소를 검색해 좌표를 저장할 수 있습니다.
        </p>
        <div className="flex flex-col gap-3">
          {transit.map((row, i) => (
            <TransitRow
              key={i}
              row={row}
              index={i}
              onUpdateLeg={(legIndex, patch) => updateLeg(i, legIndex, patch)}
              onAddLeg={() => addLeg(i)}
              onRemoveLeg={(legIndex) => removeLeg(i, legIndex)}
              onRemoveRow={() => removeTransit(i)}
              onPickAddress={(legIndex) => setPicker({ rowIndex: i, legIndex })}
            />
          ))}
        </div>
        <button
          type="button"
          onClick={addTransit}
          className="mt-3 flex items-center gap-2 text-body-4 text-primary font-medium hover:underline w-fit"
        >
          + 대중교통 추가
        </button>
      </Card>

      {lots.map((lot, i) => (
        <Card key={i} title={`주차장 ${i + 1}`}>
          <div className="mb-4">
            <label className={labelCls}>주차장 이름</label>
            <input
              className={inputCls}
              value={lot.name}
              onChange={(e) => updateLot(i, { name: e.target.value })}
              placeholder="예) 교회 주차장"
            />
          </div>
          <RepeatableFieldRows
            rows={lot.details}
            onChange={(details) => updateLot(i, { details })}
            fields={DETAIL_FIELDS}
            addLabel="안내 항목"
            emptyRow={{ label: "", value: "" }}
          />
          <button
            type="button"
            onClick={() => setLots((prev) => prev.filter((_, idx) => idx !== i))}
            className="mt-3 text-body-5 text-grey-5 hover:text-red-500"
          >
            이 주차장 삭제
          </button>
        </Card>
      ))}

      <button
        type="button"
        onClick={() => setLots((prev) => [...prev, defaultLot()])}
        className="flex items-center justify-center gap-2 py-3 rounded-xl border border-dashed border-grey-3 text-body-4 text-grey-6 hover:border-primary hover:text-primary transition-colors"
      >
        + 주차장 추가
      </button>

      {picker !== null && (
        <KakaoAddressSearchModal
          title="구간 주소 검색"
          onCancel={() => setPicker(null)}
          onConfirm={({ label, lat, lng }) => {
            updateLeg(picker.rowIndex, picker.legIndex, { label, lat, lng });
            setPicker(null);
          }}
        />
      )}
    </SectionEditorLayout>
  );
}
