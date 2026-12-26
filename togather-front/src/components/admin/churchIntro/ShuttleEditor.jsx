import { useState, useEffect, useRef } from "react";
import { useChurch } from "@/contexts/ChurchContext";
import { useToast } from "@/contexts/ToastContext";
import { updateChurchIntroSection } from "@/services/churchIntroService";
import TransportGuide from "@/components/church/TransportGuide";
import { TransportTab } from "@/pages/Church/MobileChurch";
import ResponsivePreview from "@/components/admin/ResponsivePreview";
import SectionEditorLayout from "@/components/admin/SectionEditorLayout";
import KakaoAddressSearchModal from "@/components/admin/KakaoAddressSearchModal";
import TimePicker from "@/components/admin/TimePicker";
import { filterBlankRows } from "@/components/admin/repeatableRows";
import { useFormDirty } from "@/hooks/useFormDirty";

const inputCls =
  "w-full border border-grey-3 rounded-xl px-3.5 py-2.5 text-body-4 text-grey-10 focus:outline-none focus:border-primary transition-colors";
const labelCls = "block text-body-5 font-semibold text-grey-7 mb-1.5";
const WAYPOINT_FIELDS = [
  { key: "label", placeholder: "경유지(위치명)" },
  { key: "time", placeholder: "출발/도착 시각" },
];
const defaultRoute = () => ({ name: "", color: "#3B5280", waypoints: [] });
const emptyWaypoint = () => ({ label: "", time: "", lat: null, lng: null });

function Card({ title, children, right }) {
  return (
    <div className="bg-white rounded-2xl border border-grey-2 p-6">
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-body-3 font-bold text-grey-10">{title}</h2>
        {right}
      </div>
      {children}
    </div>
  );
}

/** 경유지 한 줄 — 위치명을 누르면 카카오맵 주소 검색 팝업이 열려 주소로 좌표를 채우고,
 * 위/아래 버튼으로 노출 순서(=지도 위 노선 순서)를 바꿀 수 있다. */
function WaypointRow({ wp, index, total, onUpdate, onMove, onRemove, onPickAddress }) {
  return (
    <div className="flex flex-col lg:flex-row lg:items-center gap-2">
      <button
        type="button"
        onClick={onPickAddress}
        className={`w-full lg:flex-1 lg:min-w-0 text-left border rounded-xl px-3.5 py-2.5 text-body-4 truncate transition-colors hover:border-primary ${
          wp.label ? "border-grey-3 text-grey-10" : "border-dashed border-grey-3 text-grey-5"
        }`}
      >
        {wp.label || "주소 검색"}
      </button>
      <div className="flex items-center gap-2 shrink-0">
        <TimePicker
          value={wp.time}
          onChange={(time) => onUpdate({ time })}
          ariaLabel="경유지 시각"
          widthClassName="w-full lg:w-64"
        />
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onMove(-1)}
            disabled={index === 0}
            aria-label="경유지 위로 이동"
            className="w-8 h-8 flex items-center justify-center rounded-lg text-grey-5 hover:bg-grey-1 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            ↑
          </button>
          <button
            type="button"
            onClick={() => onMove(1)}
            disabled={index === total - 1}
            aria-label="경유지 아래로 이동"
            className="w-8 h-8 flex items-center justify-center rounded-lg text-grey-5 hover:bg-grey-1 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            ↓
          </button>
          <button
            type="button"
            onClick={onRemove}
            aria-label="경유지 삭제"
            className="w-8 h-8 flex items-center justify-center rounded-lg text-grey-5 hover:bg-grey-1 hover:text-red-500 transition-colors"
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
        </div>
      </div>
    </div>
  );
}

export default function ShuttleEditor() {
  const { church } = useChurch();
  const pushToast = useToast();
  const [routes, setRoutes] = useState([]);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [picker, setPicker] = useState(null); // { routeIdx, wpIdx } | null
  const { isDirty, markLoaded, markSaved } = useFormDirty([routes, notes]);

  // "+추가" 버튼을 눌렀을 때만 스크롤한다 — 길이가 늘어났는지로 판단하면(이전 방식)
  // 데이터 로드로 routes/waypoints가 빈 배열에서 채워질 때(탭을 열 때마다 0→N으로
  // 바뀜)도 "추가됐다"로 오판해서, 탭을 바꿀 때마다 맨 아래로 스크롤되는 버그가 있었다.
  const shouldScrollRouteRef = useRef(false);
  const lastRouteCardRef = useRef(null);
  useEffect(() => {
    if (shouldScrollRouteRef.current) {
      shouldScrollRouteRef.current = false;
      lastRouteCardRef.current?.scrollIntoView?.({ behavior: "smooth", block: "center" });
    }
  }, [routes.length]);

  const shouldScrollWaypointRef = useRef({}); // { [routeIdx]: true }
  const lastWaypointRefs = useRef({});
  useEffect(() => {
    routes.forEach((r, i) => {
      if (shouldScrollWaypointRef.current[i]) {
        shouldScrollWaypointRef.current[i] = false;
        lastWaypointRefs.current[i]?.scrollIntoView?.({ behavior: "smooth", block: "center" });
      }
    });
  }, [routes]);

  useEffect(() => {
    const t = church.transportGuide;
    if (!t) return;
    markLoaded();
    setRoutes(
      (t.routes ?? []).map((r) => ({
        name: r.name ?? "",
        color: r.color ?? "#3B5280",
        waypoints: (r.waypoints ?? []).map(({ label, time, lat, lng }) => ({
          label: label ?? "",
          time: time ?? "",
          lat: lat ?? null,
          lng: lng ?? null,
        })),
      })),
    );
    setNotes((t.notes ?? []).join("\n"));
  }, [church.transportGuide]);

  const cleanRoutes = routes
    .filter((r) => r.name.trim())
    .map((r) => ({ ...r, waypoints: filterBlankRows(r.waypoints, WAYPOINT_FIELDS) }));
  const cleanNotes = notes
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);

  function updateRoute(i, patch) {
    setRoutes((prev) => prev.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));
  }
  function updateWaypoint(routeIdx, wpIdx, patch) {
    setRoutes((prev) =>
      prev.map((r, ri) =>
        ri !== routeIdx
          ? r
          : {
              ...r,
              waypoints: r.waypoints.map((w, wi) => (wi === wpIdx ? { ...w, ...patch } : w)),
            },
      ),
    );
  }
  function moveWaypoint(routeIdx, wpIdx, dir) {
    setRoutes((prev) =>
      prev.map((r, ri) => {
        if (ri !== routeIdx) return r;
        const j = wpIdx + dir;
        if (j < 0 || j >= r.waypoints.length) return r;
        const next = [...r.waypoints];
        [next[wpIdx], next[j]] = [next[j], next[wpIdx]];
        return { ...r, waypoints: next };
      }),
    );
  }
  function removeWaypoint(routeIdx, wpIdx) {
    setRoutes((prev) =>
      prev.map((r, ri) =>
        ri !== routeIdx ? r : { ...r, waypoints: r.waypoints.filter((_, wi) => wi !== wpIdx) },
      ),
    );
  }
  function addWaypoint(routeIdx) {
    shouldScrollWaypointRef.current[routeIdx] = true;
    setRoutes((prev) =>
      prev.map((r, ri) =>
        ri !== routeIdx ? r : { ...r, waypoints: [...r.waypoints, emptyWaypoint()] },
      ),
    );
  }

  function addRoute() {
    shouldScrollRouteRef.current = true;
    setRoutes((prev) => [...prev, defaultRoute()]);
  }

  async function handleSave() {
    setSaving(true);
    try {
      await updateChurchIntroSection("SHUTTLE", { routes: cleanRoutes, notes: cleanNotes });
      markSaved();
      pushToast("저장되었습니다");
    } catch (err) {
      console.error("[ShuttleEditor] 저장 실패:", err);
      pushToast("저장에 실패했습니다. 다시 시도해 주세요.", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <SectionEditorLayout
      title="차량 운행 안내"
      description="교회소개 > 차량운행 안내 탭에 노출됩니다. 노선이 없으면 교회소개 탭에서 비워두셔도 됩니다."
      overrides={{ transportGuide: { routes: cleanRoutes, notes: cleanNotes } }}
      preview={<ResponsivePreview mobile={TransportTab} desktop={TransportGuide} />}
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
      {routes.map((route, i) => (
        <div key={i} ref={i === routes.length - 1 ? lastRouteCardRef : undefined}>
        <Card
          title={`노선 ${i + 1}`}
          right={
            <button
              type="button"
              onClick={() => setRoutes((prev) => prev.filter((_, idx) => idx !== i))}
              className="text-body-5 text-grey-5 hover:text-red-500"
            >
              삭제
            </button>
          }
        >
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto] gap-4 mb-5">
            <div>
              <label className={labelCls}>노선 이름</label>
              <input
                className={inputCls}
                value={route.name}
                onChange={(e) => updateRoute(i, { name: e.target.value })}
                placeholder="노선 명칭을 입력하세요"
              />
            </div>
            <div>
              <label className={labelCls}>표시 색상</label>
              <input
                type="color"
                value={route.color}
                onChange={(e) => updateRoute(i, { color: e.target.value })}
                className="w-14 h-11 rounded-xl border border-grey-3 cursor-pointer p-0 [&::-webkit-color-swatch-wrapper]:p-0 [&::-webkit-color-swatch]:border-none [&::-webkit-color-swatch]:rounded-[10px] [&::-moz-color-swatch]:border-none [&::-moz-color-swatch]:rounded-[10px]"
              />
            </div>
          </div>
          <label className={labelCls}>경유지</label>
          <div className="flex flex-col gap-2 mb-2">
            {route.waypoints.map((wp, wi) => (
              <div
                key={wi}
                ref={
                  wi === route.waypoints.length - 1
                    ? (el) => {
                        lastWaypointRefs.current[i] = el;
                      }
                    : undefined
                }
              >
                <WaypointRow
                  wp={wp}
                  index={wi}
                  total={route.waypoints.length}
                  onUpdate={(patch) => updateWaypoint(i, wi, patch)}
                  onMove={(dir) => moveWaypoint(i, wi, dir)}
                  onRemove={() => removeWaypoint(i, wi)}
                  onPickAddress={() => setPicker({ routeIdx: i, wpIdx: wi })}
                />
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => addWaypoint(i)}
            className="flex items-center gap-2 text-body-5 text-primary font-medium hover:underline w-fit"
          >
            + 경유지 추가
          </button>
        </Card>
        </div>
      ))}

      <button
        type="button"
        onClick={addRoute}
        className="flex items-center justify-center gap-2 py-3 rounded-xl border border-dashed border-grey-3 text-body-4 text-grey-6 hover:border-primary hover:text-primary transition-colors"
      >
        + 노선 추가
      </button>

      <Card title="차량 운행 관련 공지사항 (선택)">
        <textarea
          rows={3}
          className={inputCls}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="한 줄에 하나씩 입력해 주세요."
        />
      </Card>

      {picker && (
        <KakaoAddressSearchModal
          title="경유지 주소 검색"
          onCancel={() => setPicker(null)}
          onConfirm={({ label, lat, lng }) => {
            updateWaypoint(picker.routeIdx, picker.wpIdx, { label, lat, lng });
            setPicker(null);
          }}
        />
      )}
    </SectionEditorLayout>
  );
}
