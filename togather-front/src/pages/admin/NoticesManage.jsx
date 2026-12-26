import { useState } from "react";
import { useChurch } from "@/contexts/ChurchContext";
import { useToast } from "@/contexts/ToastContext";
import { useFetch } from "@/hooks/useFetch";
import {
  getNotices,
  createNotice,
  updateNotice,
  deleteNotice,
} from "@/services/noticeService";
import NumberedPagination from "@/components/common/NumberedPagination";
import IcoSearch from "@/assets/web-icon/search-grey.svg";
import BubbleLoader from "@/components/common/BubbleLoader";

/** pin-02.svg를 <img>로 쓰면 고정 색(#ACB6CC)이라 CSS로 진하게/옅게 바꿀
 * 수 없다 — 같은 경로를 stroke="currentColor"로 inline SVG화해서 text-* 클래스로
 * 색을 직접 조절한다. */
function PinIcon({ className }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M5.58374 10.411L1.8125 14.1822M7.79553 4.42796L6.75494 5.46855C6.67005 5.55343 6.62761 5.59587 6.57926 5.6296C6.53634 5.65953 6.49004 5.68431 6.44133 5.70341C6.38645 5.72494 6.32759 5.73671 6.20988 5.76025L3.7669 6.24885C3.13204 6.37582 2.8146 6.43931 2.66609 6.60668C2.53672 6.75249 2.47764 6.94761 2.5044 7.1407C2.53513 7.36233 2.76404 7.59124 3.22185 8.04905L7.94567 12.7729C8.40348 13.2307 8.63239 13.4596 8.85402 13.4903C9.04711 13.5171 9.24224 13.458 9.38804 13.3286C9.55541 13.1801 9.6189 12.8627 9.74587 12.2278L10.2345 9.78484C10.258 9.66713 10.2698 9.60828 10.2913 9.55339C10.3104 9.50468 10.3352 9.45838 10.3651 9.41546C10.3988 9.36711 10.4413 9.32467 10.5262 9.23979L11.5668 8.19919C11.621 8.14492 11.6482 8.11779 11.678 8.0941C11.7045 8.07305 11.7326 8.05405 11.7619 8.03727C11.795 8.01837 11.8303 8.00325 11.9008 7.97302L13.5637 7.26035C14.0489 7.05243 14.2914 6.94848 14.4016 6.78049C14.498 6.63358 14.5324 6.45458 14.4975 6.2824C14.4576 6.0855 14.271 5.89889 13.8978 5.52568L10.469 2.09692C10.0958 1.7237 9.90922 1.53709 9.71232 1.49718C9.54014 1.46227 9.36114 1.49675 9.21424 1.5931C9.04625 1.70329 8.94229 1.94585 8.73437 2.43099L8.0217 4.09389C7.99147 4.16444 7.97635 4.19971 7.95746 4.23278C7.94067 4.26217 7.92167 4.29023 7.90062 4.31672C7.87693 4.34655 7.8498 4.37369 7.79553 4.42796Z"
        strokeLinecap="round"
        strokeLinejoin="round"
        stroke="currentColor"
      />
    </svg>
  );
}
import { useFormDirty } from "@/hooks/useFormDirty";
import { useModalLeaveGuard } from "@/hooks/useLeaveGuard";
import MobilePageHeader from "@/components/common/MobilePageHeader";
import MemberPicker from "@/components/admin/common/MemberPicker";
import MemberNameLink from "@/components/common/MemberNameLink";

const TABS = ["전체", "공지", "행사", "소식"];

const TAG_STYLES = {
  공지: { background: "rgba(61,85,136,.12)", color: "#2b3c61" },
  행사: { background: "rgba(255,150,27,.14)", color: "#cc6600" },
  소식: { background: "rgba(32,152,243,.14)", color: "#1a7bc0" },
};

const PAGE_SIZE = 10;
const FILTER_FETCH_LIMIT = 1000;

function NoticeModal({ notice, onClose, onSave }) {
  const { church } = useChurch();
  const isEdit = !!notice;
  const [form, setForm] = useState(
    notice ?? {
      type: "공지",
      title: "",
      body: "",
      author: "",
      featured: false,
    },
  );
  const [saving, setSaving] = useState(false);
  const pushToast = useToast();
  const { isDirty } = useFormDirty([form]);
  const { requestClose, leaveGuardModal } = useModalLeaveGuard(
    isDirty,
    onClose,
  );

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
      <div className="bg-white w-full h-full md:h-auto rounded-none md:rounded-2xl md:p-8 md:w-[var(--size-560)] md:max-h-[85vh] overflow-y-auto shadow-2xl">
        {leaveGuardModal}
        <MobilePageHeader
          title={isEdit ? "공지 수정" : "공지 등록"}
          onBack={requestClose}
          showMenuButton={false}
          className="md:hidden"
        />
        <h3 className="hidden md:block mb-6 text-sub-tit-4 font-bold text-grey-11">
          {isEdit ? "공지 수정" : "공지 등록"}
        </h3>
        <div className="px-5 pb-5 md:p-0">
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div>
                <label className="block text-body-5 font-semibold text-grey-7 mb-1.5">
                  카테고리
                </label>
                {isEdit ? (
                  <p className="w-full border border-grey-2 bg-grey-1 rounded-xl px-4 py-2.5 text-body-5 md:text-body-4 text-grey-6">
                    {form.type}
                  </p>
                ) : (
                  <select
                    className="w-full border border-grey-3 rounded-xl pl-4 pr-8 py-2.5 text-body-5 md:text-body-4 focus:outline-none focus:border-primary bg-white"
                    value={form.type}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, type: e.target.value }))
                    }
                  >
                    {["공지", "행사", "소식"].map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                )}
              </div>
              <div>
                <MemberPicker
                  churchId={church.id}
                  label="작성자"
                  value={form.author}
                  onChange={(name, memberId) =>
                    setForm((p) => ({
                      ...p,
                      author: name,
                      authorMemberId: memberId,
                    }))
                  }
                />
              </div>
            </div>
            <div>
              <label className="block text-body-5 font-semibold text-grey-7 mb-1.5">
                제목
              </label>
              <input
                className="w-full border border-grey-3 rounded-xl px-4 py-2.5 text-body-5 md:text-body-4 focus:outline-none focus:border-primary"
                value={form.title}
                onChange={(e) =>
                  setForm((p) => ({ ...p, title: e.target.value }))
                }
                placeholder="공지 제목"
              />
            </div>
            <div>
              <label className="block text-body-5 font-semibold text-grey-7 mb-1.5">
                내용
              </label>
              <textarea
                rows={5}
                className="w-full border border-grey-3 rounded-xl px-4 py-3 text-body-5 md:text-body-4 focus:outline-none focus:border-primary resize-none"
                value={form.body}
                onChange={(e) =>
                  setForm((p) => ({ ...p, body: e.target.value }))
                }
                placeholder="공지 내용을 입력하세요"
              />
            </div>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.featured}
                onChange={(e) =>
                  setForm((p) => ({ ...p, featured: e.target.checked }))
                }
                className="w-4 h-4 accent-primary"
              />
              <span className="text-body-5 md:text-body-4 text-grey-8">
                상단 고정
              </span>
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
    </div>
  );
}

export default function NoticesManage() {
  const { church } = useChurch();
  const pushToast = useToast();
  const [tab, setTab] = useState("전체");
  const [search, setSearch] = useState("");
  const [clientPage, setClientPage] = useState(1);
  const [modal, setModal] = useState(null); // null | "new" | { notice }

  const {
    data: responseData = { data: [] },
    loading,
    refetch,
  } = useFetch(
    () => getNotices(church.id, { limit: FILTER_FETCH_LIMIT }),
    [church.id],
    { data: [] },
  );
  const notices = responseData.data;

  const filtered = notices
    .filter((n) => tab === "전체" || n.type === tab)
    .filter((n) => n.title.includes(search));
  const paged = filtered.slice(
    (clientPage - 1) * PAGE_SIZE,
    clientPage * PAGE_SIZE,
  );

  function handleTabChange(t) {
    setTab(t);
    setClientPage(1);
  }

  function handleSearchChange(value) {
    setSearch(value);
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

      <div className="flex items-center justify-between mb-4 md:mb-6">
        <h1 className="text-sub-tit-4 md:text-headline-5 font-bold text-grey-11">
          공지사항 관리
        </h1>
        <button
          onClick={() => setModal("new")}
          className="px-3.5 py-2 md:px-5 md:py-2.5 rounded-xl bg-primary text-white text-body-5 md:text-body-4 font-semibold hover:bg-blue-8 transition-colors flex items-center gap-2"
        >
          공지 등록
        </button>
      </div>

      {/* Filter row */}
      <div className="flex flex-col lg:flex-row lg:items-center gap-3 mb-4">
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
        <div className="lg:ml-auto relative">
          <input
            className="border border-grey-3 bg-white rounded-xl pl-9 pr-4 py-2 text-body-5 md:text-body-4 text-grey-9 focus:outline-none focus:border-primary w-full lg:w-64"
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
          <div
            className="md:hidden flex flex-col gap-2.5"
            data-testid="notices-mobile-cards"
          >
            {paged.map((n) => (
              <div
                key={n.id}
                className="bg-white rounded-xl border border-grey-2 p-4"
              >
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
                    <span className="shrink-0 text-body-6 font-semibold text-primary">
                      고정됨
                    </span>
                  )}
                </div>
                <div className="text-body-6 text-grey-5 mb-3">
                  <MemberNameLink memberId={n.authorMemberId} name={n.author} />{" "}
                  · {n.date?.replace(/-/g, ".")}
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
              style={{
                gridTemplateColumns: "var(--grid-admin-notices-desktop)",
              }}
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
                style={{
                  gridTemplateColumns: "var(--grid-admin-notices-desktop)",
                }}
              >
                <span className="text-body-5 text-grey-5 text-center">
                  {(clientPage - 1) * PAGE_SIZE + i + 1}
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
                  {n.title}
                </span>
                <span className="min-w-0 text-body-5 text-grey-6 text-center truncate">
                  <MemberNameLink memberId={n.authorMemberId} name={n.author} />
                </span>
                <span className="min-w-0 text-body-5 text-grey-6 text-center truncate">
                  {n.date?.replace(/-/g, ".")}
                </span>
                <span className="text-center">
                  <span
                    role="img"
                    aria-label={n.featured ? "고정됨" : "고정 안 됨"}
                    className={`inline-flex items-center justify-center w-7 h-7 rounded-lg border ${
                      n.featured
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-grey-3 bg-white text-grey-4"
                    }`}
                  >
                    <PinIcon className="w-3.5 h-3.5" />
                  </span>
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
                    className="px-2.5 py-1 rounded-lg border border-grey-3 text-body-5 text-grey-7 hover:border-red-400 hover:text-red-500 transition-colors"
                  >
                    삭제
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      <NumberedPagination
        total={filtered.length}
        perPage={PAGE_SIZE}
        current={clientPage}
        onChange={setClientPage}
      />
    </div>
  );
}
