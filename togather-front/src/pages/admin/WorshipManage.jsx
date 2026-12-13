import { useState, useEffect } from "react";
import { useChurch } from "@/contexts/ChurchContext";
import {
  searchSermonsAdmin,
  searchYoutubeUploads,
  createSermon,
  updateSermon,
  deleteSermon,
  linkSermonJubo,
  scheduleBroadcast,
  startBroadcast,
  endBroadcast,
} from "@/services/sermonService";
import BubbleLoader from "@/components/common/BubbleLoader";
import WorshipTypesEditor from "@/components/admin/worship/WorshipTypesEditor";
import PendingWorshipTab from "@/components/admin/worship/PendingWorshipTab";
import RegisterMethodModal from "@/components/admin/worship/RegisterMethodModal";
import JuboImportModal from "@/components/admin/worship/JuboImportModal";
import PreacherSearchPanel from "@/components/admin/worship/PreacherSearchPanel";
import ScriptureRangePicker from "@/components/admin/worship/ScriptureRangePicker";
import JuboLinkModal from "@/components/admin/worship/JuboLinkModal";
import { useFormDirty } from "@/hooks/useFormDirty";
import { useModalLeaveGuard } from "@/hooks/useLeaveGuard";
import { useToast } from "@/contexts/ToastContext";

// 관리자 목록은 페이지네이션 UI 없이 전체를 한 번에 보여준다 — 교회 한 곳의
// 설교 수가 이 상한을 넘으면 다시 짚어볼 필요가 있다(갤러리 사이클과 동일한
// 임시방편, 정식 페이지네이션은 별도 과제로 남겨둔다).
const ADMIN_LIST_SIZE = 200;

const BROADCAST_LABEL = { BEFORE: "예약됨", LIVE: "방송 중", ENDED: "종료됨" };

const ADMIN_TABS = ["예배 목록", "등록 예정", "예배 종류 설정"];

const inputCls =
  "w-full border border-grey-3 rounded-xl pl-4 pr-8 py-2.5 text-body-5 md:text-body-4 focus:outline-none focus:border-primary";
const labelCls = "block text-body-5 font-semibold text-grey-7 mb-1.5";

function emptyForm(defaultWorshipType) {
  return {
    sermonDate: "",
    worshipType: defaultWorshipType,
    title: "",
    preacher: "",
    scripture: "",
    youtubeVideoId: "",
  };
}

function toFormState(sermon, defaultWorshipType) {
  if (!sermon) return emptyForm(defaultWorshipType);
  return { ...emptyForm(defaultWorshipType), ...sermon };
}

/** 설교 등록 모달 안에서 접었다 펼 수 있는 유튜브 검색 패널 — search.list(100 unit)는 쓰지 않고
 * 백엔드가 캐시해둔 채널 업로드 목록을 제목/설명 키워드·날짜 범위로 걸러온 결과만 보여준다.
 * 설교자·성경구절은 영상 제목/설명에 그 텍스트가 실제로 있을 때만 keyword로 찾힌다. */
function YoutubeImportPanel({ churchId, onSelect }) {
  const pushToast = useToast();
  const [open, setOpen] = useState(false);
  const [keyword, setKeyword] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [results, setResults] = useState(null);
  const [searching, setSearching] = useState(false);

  async function handleSearch() {
    setSearching(true);
    try {
      const found = await searchYoutubeUploads(churchId, { keyword, dateFrom, dateTo });
      setResults(found);
      if (found.length === 0) pushToast("검색 결과가 없습니다.", "info");
    } catch {
      pushToast("유튜브 영상을 불러오지 못했습니다.", "error");
    } finally {
      setSearching(false);
    }
  }

  return (
    <div className="border border-grey-3 rounded-xl p-3">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="text-body-5 font-semibold text-primary"
      >
        {open ? "유튜브 검색 닫기" : "유튜브에서 불러오기"}
      </button>
      {open && (
        <div className="mt-3 flex flex-col gap-2">
          <input
            className={inputCls}
            placeholder="제목·설교자·성경구절 키워드 (영상 제목/설명에 포함된 텍스트만 검색됨)"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="date"
              className={inputCls}
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
            />
            <input
              type="date"
              className={inputCls}
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
            />
          </div>
          <button
            type="button"
            onClick={handleSearch}
            disabled={searching}
            className="px-4 py-2 rounded-lg bg-primary text-white text-body-5 font-semibold hover:bg-blue-8 transition-colors disabled:opacity-50"
          >
            {searching ? "검색 중..." : "검색"}
          </button>
          {results && results.length > 0 && (
            <div className="max-h-48 overflow-y-auto flex flex-col gap-1.5">
              {results.map((v) => (
                <button
                  key={v.videoId}
                  type="button"
                  onClick={() => {
                    onSelect(v);
                    setOpen(false);
                  }}
                  className="flex items-center gap-2 p-2 rounded-lg border border-grey-2 hover:border-primary text-left transition-colors"
                >
                  {v.thumbnailUrl && (
                    <img
                      src={v.thumbnailUrl}
                      alt=""
                      className="w-16 h-9 object-cover rounded shrink-0"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-body-5 font-medium text-grey-10 truncate">{v.title}</p>
                    <p className="text-caption text-grey-5">{v.date}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function SermonModal({ initial, prefill, onClose, onSave, saving, serviceTypes, churchId }) {
  const isEdit = !!initial;
  const [form, setForm] = useState(() => ({
    ...toFormState(initial, serviceTypes[0]),
    ...prefill,
  }));
  const { isDirty } = useFormDirty([form]);
  const { requestClose, leaveGuardModal } = useModalLeaveGuard(isDirty, onClose);

  const set = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  function handleYoutubeSelect(video) {
    setForm((prev) => ({
      ...prev,
      title: video.title ?? prev.title,
      sermonDate: video.date ?? prev.sermonDate,
      youtubeVideoId: video.videoId,
    }));
  }

  const handleSubmit = () => {
    if (!form.title.trim() || !form.sermonDate) return;
    onSave(form);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: "rgba(0,0,0,.45)" }}
    >
      <div className="bg-white rounded-2xl p-8 w-[var(--size-600)] max-h-[80vh] overflow-y-auto shadow-2xl">
        {leaveGuardModal}
        <h3 className="text-sub-tit-5 md:text-sub-tit-4 font-bold text-grey-11 mb-6">
          {isEdit ? "설교 수정" : "설교 등록"}
        </h3>
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>날짜</label>
              <input
                type="date"
                className={inputCls}
                value={form.sermonDate}
                onChange={set("sermonDate")}
              />
            </div>
            <div>
              <label className={labelCls}>예배 구분</label>
              <select
                className={`${inputCls} bg-white`}
                value={form.worshipType}
                onChange={set("worshipType")}
              >
                {serviceTypes.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className={labelCls}>설교 제목</label>
            <input
              className={inputCls}
              placeholder="설교 제목 입력"
              value={form.title}
              onChange={set("title")}
            />
          </div>
          <PreacherSearchPanel
            churchId={churchId}
            value={form.preacher}
            onChange={(v) => setForm((prev) => ({ ...prev, preacher: v }))}
          />
          <ScriptureRangePicker
            value={form.scripture}
            onChange={(v) => setForm((prev) => ({ ...prev, scripture: v }))}
          />
          <YoutubeImportPanel churchId={churchId} onSelect={handleYoutubeSelect} />
          <div>
            <label className={labelCls}>유튜브 영상 ID</label>
            <input
              className={inputCls}
              placeholder="watch?v= 뒤의 코드"
              value={form.youtubeVideoId}
              onChange={set("youtubeVideoId")}
            />
          </div>
        </div>
        <div className="flex gap-3 justify-end mt-7">
          <button
            onClick={requestClose}
            disabled={saving}
            className="px-6 py-2.5 rounded-xl border border-grey-3 text-body-5 md:text-body-4 text-grey-7 hover:bg-grey-1 transition-colors disabled:opacity-50"
          >
            취소
          </button>
          <button
            onClick={handleSubmit}
            disabled={saving}
            className="px-6 py-2.5 rounded-xl bg-primary text-white text-body-5 md:text-body-4 font-semibold hover:bg-blue-8 transition-colors disabled:opacity-50"
          >
            {saving ? (isEdit ? "수정 중..." : "등록 중...") : isEdit ? "수정" : "등록"}
          </button>
        </div>
      </div>
    </div>
  );
}

function BroadcastPanel({ broadcast, onClose, onSchedule, onStart, onEnd, scheduling }) {
  const [url, setUrl] = useState("");
  const [scheduledAt, setScheduledAt] = useState("");

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: "rgba(0,0,0,.45)" }}
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl p-8 w-[var(--size-420)] max-h-[85vh] overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="text-sub-tit-5 md:text-sub-tit-4 font-bold text-grey-11 mb-6">방송 관리</h3>
        {!broadcast ? (
          <div className="flex flex-col gap-4">
            <div>
              <label className={labelCls}>유튜브 라이브 URL</label>
              <input
                className={inputCls}
                placeholder="https://youtube.com/live/..."
                value={url}
                onChange={(e) => setUrl(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="broadcast-scheduled-at" className={labelCls}>
                예정 시각
              </label>
              <input
                id="broadcast-scheduled-at"
                type="datetime-local"
                className={inputCls}
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
              />
            </div>
            <button
              onClick={() => onSchedule({ youtubeLiveUrl: url, scheduledStartAt: scheduledAt })}
              disabled={!url || !scheduledAt || scheduling}
              className="mt-2 px-6 py-2.5 rounded-xl bg-primary text-white text-body-5 md:text-body-4 font-semibold hover:bg-blue-8 disabled:bg-blue-3 transition-colors"
            >
              {scheduling ? "예약 중..." : "예약"}
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <span className="inline-flex w-fit px-3 py-1 rounded-full text-body-5 md:text-body-4 font-semibold bg-blue-1 text-primary">
              {BROADCAST_LABEL[broadcast.status]}
            </span>
            {broadcast.status === "BEFORE" && (
              <button
                onClick={onStart}
                disabled={scheduling}
                className="px-6 py-2.5 rounded-xl bg-primary text-white text-body-5 md:text-body-4 font-semibold hover:bg-blue-8 transition-colors disabled:opacity-50"
              >
                {scheduling ? "시작 중..." : "방송 시작"}
              </button>
            )}
            {broadcast.status === "LIVE" && (
              <button
                onClick={onEnd}
                disabled={scheduling}
                className="px-6 py-2.5 rounded-xl bg-red-500 text-white text-body-5 md:text-body-4 font-semibold hover:bg-red-600 transition-colors disabled:opacity-50"
              >
                {scheduling ? "종료 중..." : "방송 종료"}
              </button>
            )}
            <p className="text-body-5 text-grey-5">
              이 방송 상태는 이 브라우저 세션에서만 추적됩니다. 새로고침하거나 이 설교를 삭제하면
              화면에서 사라지지만, 이미 시작한 방송은 서버에서 계속 진행되며 다시 종료할 수
              없습니다. 방송을 종료한 뒤 페이지를 벗어나 주세요.
            </p>
          </div>
        )}
        <button
          onClick={onClose}
          className="mt-6 w-full py-2.5 rounded-xl border border-grey-3 text-body-5 md:text-body-4 text-grey-7 hover:bg-grey-1 transition-colors"
        >
          닫기
        </button>
      </div>
    </div>
  );
}

export default function WorshipManage() {
  const { church } = useChurch();
  const pushToast = useToast();
  const [adminTab, setAdminTab] = useState("예배 목록");
  const serviceTypes = church?.serviceTypes || [];
  const filterTypes = ["전체", ...serviceTypes];
  const [filter, setFilter] = useState("전체");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sermons, setSermons] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editingSermon, setEditingSermon] = useState(null);
  const [broadcasts, setBroadcasts] = useState({});
  const [broadcastSermonId, setBroadcastSermonId] = useState(null);
  const [juboLinkFor, setJuboLinkFor] = useState(null); // 주보 선택 팝업 대상 설교(row)
  const [registerPrefill, setRegisterPrefill] = useState(null); // 등록 예정 탭에서 넘어온 날짜/구분
  const [showMethodModal, setShowMethodModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [importPrefill, setImportPrefill] = useState(null);
  const [importing, setImporting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [scheduling, setScheduling] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(false);
    searchSermonsAdmin(church.id, {
      dateFrom: dateFrom || undefined,
      dateTo: dateTo || undefined,
      size: ADMIN_LIST_SIZE,
    })
      .then(({ sermons: list }) => {
        if (cancelled) return;
        setSermons(list);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        console.error("[WorshipManage] 설교 목록 조회 실패:", err);
        setLoadError(true);
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [church.id, dateFrom, dateTo]);

  async function handleJuboSelect(candidate) {
    try {
      const updated = await linkSermonJubo(church.id, juboLinkFor.id, candidate.id);
      setSermons((prev) => prev.map((s) => (s.id === juboLinkFor.id ? updated : s)));
    } catch {
      pushToast("주보 연결에 실패했습니다. 잠시 후 다시 시도해 주세요.", "error");
    } finally {
      setJuboLinkFor(null);
    }
  }

  function handlePendingRegister(row) {
    if (row.hasJubo) {
      setImportPrefill({ date: row.date, worshipType: row.worshipType });
      setShowImportModal(true);
    } else {
      setEditingSermon(null);
      setRegisterPrefill({ sermonDate: row.date, worshipType: row.worshipType });
      setShowModal(true);
    }
  }

  async function handleImport(form) {
    if (
      sermons.some((s) => s.sermonDate === form.sermonDate && s.worshipType === form.worshipType)
    ) {
      pushToast("이미 등록된 예배입니다.", "error");
      return;
    }
    setImporting(true);
    try {
      const created = await createSermon(church.id, {
        sermonDate: form.sermonDate,
        worshipType: form.worshipType,
        title: form.title,
        preacher: form.preacher,
        scripture: form.scripture,
        youtubeVideoId: form.youtubeVideoId,
      });
      const linked = await linkSermonJubo(church.id, created.id, form.juboId);
      setSermons((prev) => [linked, ...prev]);
      setShowImportModal(false);
      setImportPrefill(null);
    } catch {
      pushToast("설교 등록에 실패했습니다. 잠시 후 다시 시도해 주세요.", "error");
    } finally {
      setImporting(false);
    }
  }

  const filtered = filter === "전체" ? sermons : sermons.filter((s) => s.worshipType === filter);

  async function handleSave(form) {
    if (
      !editingSermon &&
      sermons.some((s) => s.sermonDate === form.sermonDate && s.worshipType === form.worshipType)
    ) {
      pushToast("이미 등록된 예배입니다.", "error");
      return;
    }
    setSaving(true);
    try {
      if (editingSermon) {
        const updated = await updateSermon(church.id, editingSermon.id, form);
        setSermons((prev) => prev.map((s) => (s.id === editingSermon.id ? updated : s)));
      } else {
        const created = await createSermon(church.id, form);
        setSermons((prev) => [created, ...prev]);
      }
      setShowModal(false);
      setEditingSermon(null);
      setRegisterPrefill(null);
    } catch {
      pushToast("설교 저장에 실패했습니다. 잠시 후 다시 시도해 주세요.", "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    const hasBroadcast = !!broadcasts[id];
    const message = hasBroadcast
      ? "이 설교에 예약/진행 중인 방송이 있습니다. 삭제해도 서버의 방송은 계속 남아있을 수 있습니다. 그래도 삭제하시겠습니까?"
      : "삭제하시겠습니까?";
    if (!confirm(message)) return;
    try {
      await deleteSermon(church.id, id);
      setSermons((prev) => prev.filter((s) => s.id !== id));
    } catch {
      pushToast("설교 삭제에 실패했습니다. 잠시 후 다시 시도해 주세요.", "error");
    }
  }

  async function handleSchedule({ youtubeLiveUrl, scheduledStartAt }) {
    setScheduling(true);
    try {
      const result = await scheduleBroadcast(church.id, {
        sermonId: broadcastSermonId,
        youtubeLiveUrl,
        scheduledStartAt,
      });
      setBroadcasts((prev) => ({ ...prev, [broadcastSermonId]: result }));
    } catch {
      pushToast("방송 예약에 실패했습니다. 잠시 후 다시 시도해 주세요.", "error");
    } finally {
      setScheduling(false);
    }
  }

  async function handleStart() {
    setScheduling(true);
    try {
      const bc = broadcasts[broadcastSermonId];
      const result = await startBroadcast(church.id, bc.id);
      setBroadcasts((prev) => ({ ...prev, [broadcastSermonId]: result }));
    } catch {
      pushToast("방송 시작에 실패했습니다. 잠시 후 다시 시도해 주세요.", "error");
    } finally {
      setScheduling(false);
    }
  }

  async function handleEnd() {
    setScheduling(true);
    try {
      const bc = broadcasts[broadcastSermonId];
      const result = await endBroadcast(church.id, bc.id);
      setBroadcasts((prev) => ({ ...prev, [broadcastSermonId]: result }));
    } catch {
      pushToast("방송 종료에 실패했습니다. 잠시 후 다시 시도해 주세요.", "error");
    } finally {
      setScheduling(false);
    }
  }

  return (
    <div>
      {showModal && (
        <SermonModal
          initial={editingSermon}
          prefill={registerPrefill}
          onClose={() => {
            setShowModal(false);
            setEditingSermon(null);
            setRegisterPrefill(null);
          }}
          onSave={handleSave}
          saving={saving}
          serviceTypes={serviceTypes}
          churchId={church.id}
        />
      )}
      {showMethodModal && (
        <RegisterMethodModal
          onClose={() => setShowMethodModal(false)}
          onPickManual={() => {
            setShowMethodModal(false);
            setEditingSermon(null);
            setRegisterPrefill(null);
            setShowModal(true);
          }}
          onPickImport={() => {
            setShowMethodModal(false);
            setImportPrefill(null);
            setShowImportModal(true);
          }}
        />
      )}
      {showImportModal && (
        <JuboImportModal
          churchId={church.id}
          sermons={sermons}
          serviceTypes={serviceTypes}
          prefill={importPrefill}
          importing={importing}
          onImport={handleImport}
          onClose={() => {
            setShowImportModal(false);
            setImportPrefill(null);
          }}
        />
      )}
      {broadcastSermonId && (
        <BroadcastPanel
          broadcast={broadcasts[broadcastSermonId] ?? null}
          onClose={() => setBroadcastSermonId(null)}
          onSchedule={handleSchedule}
          onStart={handleStart}
          onEnd={handleEnd}
          scheduling={scheduling}
        />
      )}
      {juboLinkFor && (
        <JuboLinkModal
          churchId={church.id}
          worshipType={juboLinkFor.worshipType}
          nearDate={juboLinkFor.sermonDate}
          onSelect={handleJuboSelect}
          onClose={() => setJuboLinkFor(null)}
        />
      )}

      <div className="flex items-center justify-between mb-6">
        <h1 className="text-sub-tit-4 md:text-headline-5 font-bold text-grey-11">
          예배 및 설교 관리
        </h1>
        {adminTab === "예배 목록" && (
          <button
            onClick={() => setShowMethodModal(true)}
            className="px-5 py-2.5 rounded-xl bg-primary text-white text-body-5 md:text-body-4 font-semibold hover:bg-blue-8 transition-colors flex items-center gap-2"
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
            설교 등록
          </button>
        )}
      </div>

      <div className="flex overflow-x-auto gap-1 mb-6 border-b border-grey-2">
        {ADMIN_TABS.map((t) => (
          <button
            key={t}
            onClick={() => setAdminTab(t)}
            className={`px-4 py-3 text-body-5 md:text-body-4 whitespace-nowrap border-b-2 transition-colors font-medium ${
              t === adminTab
                ? "border-primary text-primary font-semibold"
                : "border-transparent text-grey-6 hover:text-grey-9"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {adminTab === "등록 예정" && (
        <div className="bg-white rounded-2xl border border-grey-2 p-6">
          <PendingWorshipTab onRegister={handlePendingRegister} />
        </div>
      )}

      {adminTab === "예배 종류 설정" && <WorshipTypesEditor />}

      {adminTab === "예배 목록" && (
        <>
          <div className="flex gap-4">
            {/* Filter */}
            <div className="flex items-center gap-2 mb-4">
              <label htmlFor="worship-filter-type" className="sr-only">
                예배 종류 필터
              </label>
              <select
                id="worship-filter-type"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className="border border-grey-3 rounded-xl px-3 py-2 text-body-5 text-grey-10 bg-white focus:outline-none focus:border-primary"
              >
                {filterTypes.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            {/* 기간 검색 */}
            <div className="flex items-center gap-2 mb-4">
              <input
                type="date"
                aria-label="검색 시작일"
                className="border border-grey-3 rounded-xl px-3 py-2 text-body-5 text-grey-10 bg-white focus:outline-none focus:border-primary"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
              />
              <span className="text-grey-5">~</span>
              <input
                type="date"
                aria-label="검색 종료일"
                className="border border-grey-3 rounded-xl px-3 py-2 text-body-5 text-grey-10 bg-white focus:outline-none focus:border-primary"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
              />
              {(dateFrom || dateTo) && (
                <button
                  type="button"
                  onClick={() => {
                    setDateFrom("");
                    setDateTo("");
                  }}
                  className="text-body-5 text-grey-5 underline"
                >
                  초기화
                </button>
              )}
            </div>
          </div>

          {/* Table — 가로 스크롤 대신 모바일 전용 더 좁은 컬럼 폭(--cols)으로 한 화면에 다 들어가게 압축 */}
          <div className="bg-white rounded-2xl border border-grey-2 overflow-hidden">
            <div
              className="grid whitespace-nowrap text-body-6 md:text-body-5 font-semibold text-grey-7 bg-grey-1 border-b border-grey-2 px-2 md:px-6 py-2 md:py-3 [grid-template-columns:var(--cols-mobile)] md:[grid-template-columns:var(--cols-desktop)]"
              style={{
                "--cols-mobile": "var(--grid-admin-worship-mobile)",
                "--cols-desktop": "var(--grid-admin-worship-desktop)",
              }}
            >
              <span>날짜</span>
              <span>구분</span>
              <span>설교 제목</span>
              <span>설교자</span>
              <span>본문</span>
              <span className="text-center">주보</span>
              <span className="text-center">관리</span>
            </div>
            {loading ? (
              <div className="flex justify-center py-16">
                <BubbleLoader size="sm" />
              </div>
            ) : loadError ? (
              <div className="py-16 flex flex-col items-center gap-3 text-grey-5 text-body-5 md:text-body-3">
                <p>설교 목록을 불러오지 못했습니다.</p>
              </div>
            ) : filtered.length === 0 ? (
              <div className="py-16 text-center text-grey-5 text-body-5 md:text-body-3">
                등록된 설교가 없습니다.
              </div>
            ) : (
              filtered.map((s, i) => (
                <div
                  key={s.id}
                  className={`grid items-center px-2 md:px-6 py-2.5 md:py-4 hover:bg-grey-1 transition-colors [grid-template-columns:var(--cols-mobile)] md:[grid-template-columns:var(--cols-desktop)] ${i < filtered.length - 1 ? "border-b border-grey-2" : ""}`}
                  style={{
                    "--cols-mobile": "var(--grid-admin-worship-mobile)",
                    "--cols-desktop": "var(--grid-admin-worship-desktop)",
                  }}
                >
                  <span className="text-body-6 md:text-body-5 text-grey-6 truncate">
                    {s.sermonDate}
                  </span>
                  <span className="min-w-0 w-fit max-w-full truncate text-body-6 md:text-body-5 font-medium text-primary bg-blue-1 px-1 md:px-2 py-0.5 rounded">
                    {s.worshipType}
                  </span>
                  <span className="min-w-0 text-body-6 md:text-body-4 font-medium text-grey-10 truncate pr-1 md:pr-4">
                    {s.title}
                  </span>
                  <span className="min-w-0 text-body-6 md:text-body-5 text-grey-7 truncate">
                    {s.preacher}
                  </span>
                  <span className="min-w-0 text-body-6 md:text-body-5 text-grey-6 truncate">
                    {s.scripture}
                  </span>
                  <div className="flex justify-center">
                    <button
                      type="button"
                      onClick={() => setJuboLinkFor(s)}
                      className={`text-body-6 md:text-body-5 font-medium underline decoration-dotted transition-colors ${
                        s.juboId ? "text-primary" : "text-grey-5 hover:text-primary"
                      }`}
                    >
                      {s.juboId ? "연결됨" : "미연결"}
                    </button>
                  </div>
                  <div className="flex gap-0.5 md:gap-1.5 justify-center">
                    <button
                      onClick={() => {
                        setEditingSermon(s);
                        setShowModal(true);
                      }}
                      aria-label="수정"
                      className="shrink-0 w-6 h-6 md:w-auto md:h-auto flex items-center justify-center md:px-2.5 md:py-1 rounded-md md:rounded-lg border border-grey-3 text-grey-7 hover:border-primary hover:text-primary transition-colors"
                    >
                      <svg
                        width="12"
                        height="12"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        className="md:hidden"
                      >
                        <path d="M12 20h9" />
                        <path d="M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4Z" />
                      </svg>
                      <span className="hidden md:inline text-body-5">수정</span>
                    </button>
                    <button
                      onClick={() => handleDelete(s.id)}
                      aria-label="삭제"
                      className="shrink-0 w-6 h-6 md:w-auto md:h-auto flex items-center justify-center md:px-2.5 md:py-1 rounded-md md:rounded-lg border border-grey-3 text-grey-7 hover:border-red-400 hover:text-red-500 transition-colors"
                    >
                      <svg
                        width="12"
                        height="12"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        className="md:hidden"
                      >
                        <path d="M3 6h18" />
                        <path d="M8 6V4a1 1 0 011-1h6a1 1 0 011 1v2m2 0-1 14a1 1 0 01-1 1H7a1 1 0 01-1-1L5 6" />
                      </svg>
                      <span className="hidden md:inline text-body-5">삭제</span>
                    </button>
                    <button
                      onClick={() => setBroadcastSermonId(s.id)}
                      aria-label="방송"
                      className="shrink-0 w-6 h-6 md:w-auto md:h-auto flex items-center justify-center md:px-2.5 md:py-1 rounded-md md:rounded-lg border border-grey-3 text-grey-7 hover:border-primary hover:text-primary transition-colors"
                    >
                      <svg
                        width="12"
                        height="12"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        className="md:hidden"
                      >
                        <path d="M12 18.5a2 2 0 100-4 2 2 0 000 4Z" />
                        <path d="M8.5 13a5 5 0 017 0M5.5 10a9 9 0 0113 0" />
                      </svg>
                      <span className="hidden md:inline text-body-5">방송</span>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </>
      )}
    </div>
  );
}
