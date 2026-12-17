import { useState } from "react";
import { useChurch } from "@/contexts/ChurchContext";
import { useToast } from "@/contexts/ToastContext";
import { useFetch } from "@/hooks/useFetch";
import { getNotices, createNotice, updateNotice, deleteNotice } from "@/services/noticeService";
import PrevNextPagination from "@/components/common/PrevNextPagination";
import NumberedPagination from "@/components/common/NumberedPagination";
import IcoSearch from "@/assets/web-icon/search-grey.svg";
import BubbleLoader from "@/components/common/BubbleLoader";
import { useFormDirty } from "@/hooks/useFormDirty";
import { useModalLeaveGuard } from "@/hooks/useLeaveGuard";
import ModalBackButton from "@/components/admin/common/ModalBackButton";

const TABS = ["전체", "공지", "행사", "소식"];

const TAG_STYLES = {
  공지: { background: "rgba(61,85,136,.12)", color: "#2b3c61" },
  행사: { background: "rgba(255,150,27,.14)", color: "#cc6600" },
  소식: { background: "rgba(32,152,243,.14)", color: "#1a7bc0" },
};

const PAGE_SIZE = 10;
const FILTER_FETCH_LIMIT = 1000;

function NoticeModal({ notice, onClose, onSave }) {
  const isEdit = !!notice;
  const [form, setForm] = useState(
    notice ?? { type: "공지", title: "", body: "", author: "", featured: false },
  );
  const [saving, setSaving] = useState(false);
  const pushToast = useToast();
  const { isDirty } = useFormDirty([form]);
  const { requestClose, leaveGuardModal } = useModalLeaveGuard(isDirty, onClose);

  async function handleSubmit() {
    setSaving(true);
    try {
      await onSave(form);
      onClose();
    } catch {
      pushToast("저장에 실패했습니다. 잠시 후 다시 시도해 주세요.", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: "rgba(0,0,0,.45)" }}
    >
      <div className="bg-white w-full h-full md:h-auto rounded-none md:rounded-2xl p-8 md:w-[var(--size-560)] md:max-h-[85vh] overflow-y-auto shadow-2xl">
        {leaveGuardModal}
        <div className="flex items-center gap-1 mb-6">
          <ModalBackButton onClick={requestClose} />
          <h3 className="flex-1 text-sub-tit-5 md:text-sub-tit-4 font-bold text-grey-11 text-center md:text-left">
            {isEdit ? "공지 수정" : "공지 등록"}
          </h3>
        </div>
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-body-5 font-semibold text-grey-7 mb-1.5">카테고리</label>
              {isEdit ? (
                <p className="w-full border border-grey-2 bg-grey-1 rounded-xl px-4 py-2.5 text-body-5 md:text-body-4 text-grey-6">
                  {form.type}
                </p>
              ) : (
                <select
                  className="w-full border border-grey-3 rounded-xl pl-4 pr-8 py-2.5 text-body-5 md:text-body-4 focus:outline-none focus:border-primary bg-white"
                  value={form.type}
                  onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))}
                >
                  {["공지", "행사", "소식"].map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              )}
            </div>
            <div>
              <label className="block text-body-5 font-semibold text-grey-7 mb-1.5">작성자</label>
              {isEdit ? (
                <p className="w-full border border-grey-2 bg-grey-1 rounded-xl px-4 py-2.5 text-body-5 md:text-body-4 text-grey-6">
                  {form.author}
                </p>
              ) : (
                <input
                  className="w-full border border-grey-3 rounded-xl px-4 py-2.5 text-body-5 md:text-body-4 focus:outline-none focus:border-primary"
                  value={form.author}
                  onChange={(e) => setForm((p) => ({ ...p, author: e.target.value }))}
                  placeholder="작성자"
                />
              )}
            </div>
          </div>
          <div>
            <label className="block text-body-5 font-semibold text-grey-7 mb-1.5">제목</label>
            <input
              className="w-full border border-grey-3 rounded-xl px-4 py-2.5 text-body-5 md:text-body-4 focus:outline-none focus:border-primary"
              value={form.title}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="공지 제목"
            />
          </div>
          <div>
            <label className="block text-body-5 font-semibold text-grey-7 mb-1.5">내용</label>
            <textarea
              rows={5}
              className="w-full border border-grey-3 rounded-xl px-4 py-3 text-body-5 md:text-body-4 focus:outline-none focus:border-primary resize-none"
              value={form.body}
              onChange={(e) => setForm((p) => ({ ...p, body: e.target.value }))}
              placeholder="공지 내용을 입력하세요"
            />
          </div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.featured}
              onChange={(e) => setForm((p) => ({ ...p, featured: e.target.checked }))}
              className="w-4 h-4 accent-primary"
            />
            <span className="text-body-5 md:text-body-4 text-grey-8">상단 고정</span>
          </label>
        </div>
        <div className="flex gap-3 justify-end mt-6">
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
            {saving ? "저장 중..." : isEdit ? "저장" : "등록"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function NoticesManage() {
  const { church } = useChurch();
  const pushToast = useToast();
  const [tab, setTab] = useState("전체");
  const [search, setSearch] = useState("");
  const [serverPage, setServerPage] = useState(1);
  const [clientPage, setClientPage] = useState(1);
  const [modal, setModal] = useState(null); // null | "new" | { notice }

  const isFiltered = tab !== "전체" || search !== "";
  const {
    data: responseData = { data: [] },
    loading,
    refetch,
  } = useFetch(
    () =>
      isFiltered
        ? getNotices(church.id, { limit: FILTER_FETCH_LIMIT })
        : getNotices(church.id, { page: serverPage, limit: PAGE_SIZE }),
    [church.id, isFiltered, serverPage],
    { data: [] },
  );
  const notices = responseData.data;

  const filtered = isFiltered
    ? notices
        .filter((n) => tab === "전체" || n.type === tab)
        .filter((n) => n.title.includes(search))
    : notices;
  const displayPage = isFiltered ? clientPage : serverPage;
  const paged = isFiltered
    ? filtered.slice((clientPage - 1) * PAGE_SIZE, clientPage * PAGE_SIZE)
    : filtered;
  const hasNext = !isFiltered && notices.length === PAGE_SIZE;

  function handleTabChange(t) {
    setTab(t);
    setServerPage(1);
    setClientPage(1);
  }

  function handleSearchChange(value) {
    setSearch(value);
    setServerPage(1);
    setClientPage(1);
  }

  async function handleSave(form) {
    if (form.id) {
      await updateNotice(church.id, form.id, form);
    } else {
      await createNotice(church.id, form);
    }
    await refetch();
  }

  async function handleDelete(id) {
    if (!confirm("삭제하시겠습니까?")) return;
    try {
      await deleteNotice(church.id, id);
      await refetch();
    } catch {
      pushToast("삭제에 실패했습니다. 잠시 후 다시 시도해 주세요.", "error");
    }
  }

  return (
    <div>
      {modal && (
        <NoticeModal
          notice={modal === "new" ? null : modal}
          onClose={() => setModal(null)}
          onSave={handleSave}
        />
      )}

      <div className="flex items-center justify-between mb-6">
        <h1 className="text-sub-tit-4 md:text-headline-5 font-bold text-grey-11">공지사항 관리</h1>
        <button
          onClick={() => setModal("new")}
          className="px-5 py-2.5 rounded-xl bg-primary text-white text-body-5 md:text-body-4 font-semibold hover:bg-blue-8 transition-colors flex items-center gap-2"
        >
          공지 등록
        </button>
      </div>

      {/* Filter row */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-4">
        <div className="flex gap-2 overflow-x-auto">
          {TABS.map((t) => (
            <button
              key={t}
              onClick={() => handleTabChange(t)}
              className={`shrink-0 whitespace-nowrap px-4 py-2 rounded-full text-body-5 font-medium transition-colors ${t === tab ? "bg-primary text-white" : "bg-white border border-grey-3 text-grey-7 hover:border-primary hover:text-primary"}`}
            >
              {t}
            </button>
          ))}
        </div>
        <div className="sm:ml-auto relative">
          <input
            className="border border-grey-3 rounded-xl pl-9 pr-4 py-2 text-body-5 md:text-body-4 text-grey-9 focus:outline-none focus:border-primary w-full sm:w-64"
            placeholder="제목 검색"
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
          />
          <img
            src={IcoSearch}
            className="absolute left-3 top-1/2 -translate-y-1/2 w-[var(--size-14)] h-[var(--size-14)]"
            alt=""
          />
        </div>
      </div>

      {loading && paged.length === 0 ? (
        <div className="flex justify-center py-16">
          <BubbleLoader size="sm" />
        </div>
      ) : paged.length === 0 ? (
        <div className="bg-white rounded-2xl border border-grey-2 py-16 text-center text-grey-5 text-body-5 md:text-body-3">
          공지사항이 없습니다.
        </div>
      ) : (
        <>
          {/* 모바일: 카드 목록 */}
          <div className="md:hidden flex flex-col gap-2.5" data-testid="notices-mobile-cards">
            {paged.map((n) => (
              <div key={n.id} className="bg-white rounded-xl border border-grey-2 p-4">
                <div className="flex items-center gap-2 mb-1.5">
                  <span
                    className="shrink-0 text-body-6 font-bold px-1.5 py-0.5 rounded"
                    style={TAG_STYLES[n.type] ?? TAG_STYLES["공지"]}
                  >
                    {n.type}
                  </span>
                  <span className="flex-1 min-w-0 truncate text-body-5 font-semibold text-grey-10">
                    {n.title}
                  </span>
                  {n.featured && (
                    <span className="shrink-0 text-body-6 font-semibold text-primary">고정</span>
                  )}
                </div>
                <div className="text-body-6 text-grey-5 mb-3">
                  {n.author} · {n.date?.replace(/-/g, ".")}
                </div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setModal(n)}
                    className="flex-1 px-3 py-1.5 rounded-lg border border-grey-3 text-body-5 text-grey-7 hover:border-primary hover:text-primary transition-colors"
                  >
                    수정
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(n.id)}
                    className="flex-1 px-3 py-1.5 rounded-lg border border-grey-3 text-body-5 text-grey-7 hover:border-red-400 hover:text-red-500 transition-colors"
                  >
                    삭제
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* 데스크톱: 표 */}
          <div
            className="hidden md:block bg-white rounded-2xl border border-grey-2 overflow-hidden"
            data-testid="notices-desktop-table"
          >
            <div
              className="grid whitespace-nowrap text-body-5 font-semibold text-grey-7 bg-grey-1 border-b border-grey-2 px-6 py-3"
              style={{ gridTemplateColumns: "var(--grid-admin-notices-desktop)" }}
            >
              <span className="text-center">No</span>
              <span className="text-center">구분</span>
              <span className="pl-2">제목</span>
              <span className="text-center">작성자</span>
              <span className="text-center">작성일</span>
              <span className="text-center">고정</span>
              <span className="text-center">관리</span>
            </div>
            {paged.map((n, i) => (
              <div
                key={n.id}
                className={`grid items-center px-6 py-3.5 hover:bg-grey-1 transition-colors ${i < paged.length - 1 ? "border-b border-grey-2" : ""}`}
                style={{ gridTemplateColumns: "var(--grid-admin-notices-desktop)" }}
              >
                <span className="text-body-5 text-grey-5 text-center">
                  {(displayPage - 1) * PAGE_SIZE + i + 1}
                </span>
                <span className="min-w-0 flex justify-center">
                  <span
                    className="truncate max-w-full text-body-5 font-bold px-2 py-0.5 rounded"
                    style={TAG_STYLES[n.type] ?? TAG_STYLES["공지"]}
                  >
                    {n.type}
                  </span>
                </span>
                <span className="min-w-0 pl-2 text-body-4 text-grey-9 truncate flex items-center gap-1.5 pr-4">
                  {n.featured && (
                    <svg
                      width="10"
                      height="10"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="text-primary shrink-0"
                    >
                      <line x1="6" y1="8.5" x2="6" y2="11" />
                      <path d="M2.5 8.5h7v-.88a1 1 0 00-.56-.9l-.89-.44A1 1 0 018 5.38V3h.5a1 1 0 000-2H3.5a1 1 0 000 2H4v2.38a1 1 0 01-.56.9l-.89.44a1 1 0 00-.55.9Z" />
                    </svg>
                  )}
                  {n.title}
                </span>
                <span className="min-w-0 text-body-5 text-grey-6 text-center truncate">
                  {n.author}
                </span>
                <span className="min-w-0 text-body-5 text-grey-6 text-center truncate">
                  {n.date?.replace(/-/g, ".")}
                </span>
                <span className="text-center">
                  {n.featured ? (
                    <span className="text-body-5 font-semibold text-primary">고정</span>
                  ) : (
                    <span className="text-body-5 text-grey-4">-</span>
                  )}
                </span>
                <div className="flex gap-1.5 justify-center">
                  <button
                    onClick={() => setModal(n)}
                    className="px-2.5 py-1 rounded-lg border border-grey-3 text-body-5 text-grey-7 hover:border-primary hover:text-primary transition-colors"
                  >
                    수정
                  </button>
                  <button
                    onClick={() => handleDelete(n.id)}
                    className="px-2.5 py-1 rounded-lg border border-grey-3 text-grey-7 hover:border-red-400 hover:text-red-500 transition-colors"
                  >
                    삭제
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {isFiltered ? (
        <NumberedPagination
          total={filtered.length}
          perPage={PAGE_SIZE}
          current={clientPage}
          onChange={setClientPage}
        />
      ) : (
        <PrevNextPagination page={serverPage} hasNext={hasNext} onChange={setServerPage} />
      )}
    </div>
  );
}
