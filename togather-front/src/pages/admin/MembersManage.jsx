import { useState, useEffect } from "react";
import { useSearchParams } from "react-router";
import { MEMBER_TABS } from "@/constants/adminTabs";
import { useChurch } from "@/contexts/ChurchContext";
import { useToast } from "@/contexts/ToastContext";
import { useFetch } from "@/hooks/useFetch";
import {
  getMembers,
  getMemberDetail,
  updateMember,
  getMemberChangeRequests,
  approveMemberChangeRequest,
  rejectMemberChangeRequest,
} from "@/services/memberService";
import {
  getSignupRequests,
  approveSignupRequest,
  rejectSignupRequest,
} from "@/services/signupRequestService";
import NumberedPagination from "@/components/common/NumberedPagination";
import AdminTabBar from "@/components/admin/AdminTabBar";
import IcoSearch from "@/assets/web-icon/search-grey.svg";
import BubbleLoader from "@/components/common/BubbleLoader";
import ModalBackButton from "@/components/admin/common/ModalBackButton";
import RegistryWorkspace from "@/components/admin/RegistryWorkspace";

const [TAB_LIST, TAB_CHANGES, TAB_PENDING] = MEMBER_TABS;

const EMPTY_PAGE = {
  page: 0,
  size: 10,
  totalElements: 0,
  totalPages: 0,
  hasNext: false,
  hasPrevious: false,
};

const inputCls =
  "w-full border border-grey-3 rounded-lg px-3 py-2 text-body-5 text-grey-10 focus:outline-none focus:border-primary transition-colors";
const labelCls = "block text-body-6 text-grey-7 mb-1";

function toDate(iso) {
  return iso ? iso.slice(0, 10) : "-";
}

function formFromDetail(detail) {
  return {
    name: detail?.name ?? "",
    phone: detail?.phone ?? "",
    birthDate: detail?.birthDate ?? "",
    newcomer: detail?.newcomer ?? false,
    role: detail?.role ?? "",
    region: detail?.region ?? "",
    department: detail?.department ?? "",
    smallGroup: detail?.smallGroup ?? "",
    email: detail?.email ?? "",
    address: detail?.address ?? "",
    baptismDate: detail?.baptismDate ?? "",
    note: detail?.note ?? "",
  };
}

function DetailRow({ label, value }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-grey-6 shrink-0">{label}</span>
      <span className="text-grey-10 text-right break-words">{value || "-"}</span>
    </div>
  );
}

/** 교적부 상세 모달 — 기본은 보기, "수정"을 누르면(또는 initialEditing으로 바로) 전체 필드를 편집할 수 있다. */
function MemberDetailModal({
  churchId,
  detailId,
  detail,
  loading,
  initialEditing,
  onClose,
  onSaved,
}) {
  const pushToast = useToast();
  const [editing, setEditing] = useState(initialEditing ?? false);
  const [form, setForm] = useState(() => formFromDetail(detail));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(formFromDetail(detail));
    setEditing(initialEditing ?? false);
  }, [detail]);

  function set(key) {
    return (e) =>
      setForm((f) => ({
        ...f,
        [key]: e.target.type === "checkbox" ? e.target.checked : e.target.value,
      }));
  }

  async function handleSave() {
    if (!form.name.trim() || !form.phone.trim()) {
      pushToast("이름과 연락처는 필수입니다.", "error");
      return;
    }
    setSaving(true);
    try {
      await updateMember(churchId, detailId, {
        ...form,
        birthDate: form.birthDate || undefined,
        baptismDate: form.baptismDate || undefined,
      });
      pushToast("저장되었습니다");
      setEditing(false);
      onSaved?.();
    } catch (err) {
      console.error("[MembersManage] 교적부 수정 실패:", err);
      pushToast("저장에 실패했습니다. 다시 시도해 주세요.", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: "rgba(0,0,0,.45)" }}
      onClick={onClose}
    >
      <div
        className="bg-white w-full h-full md:h-auto rounded-none md:rounded-2xl p-6 md:p-8 md:w-[90vw] md:max-w-[var(--size-480)] md:max-h-[85vh] overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {loading ? (
          <div className="flex justify-center py-8">
            <BubbleLoader size="sm" />
          </div>
        ) : !detail ? (
          <p className="text-body-5 md:text-body-3 text-grey-6 text-center py-8">
            정보를 찾을 수 없습니다.
          </p>
        ) : editing ? (
          <>
            <div className="flex items-center gap-1 mb-6">
              <ModalBackButton onClick={onClose} />
              <h3 className="flex-1 text-sub-tit-5 md:text-sub-tit-4 font-bold text-grey-11 text-center md:text-left">
                {detail.name} 수정
              </h3>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>이름</label>
                <input className={inputCls} value={form.name} onChange={set("name")} />
              </div>
              <div>
                <label className={labelCls}>연락처</label>
                <input className={inputCls} value={form.phone} onChange={set("phone")} />
              </div>
              <div>
                <label className={labelCls}>생년월일</label>
                <input
                  type="date"
                  className={inputCls}
                  value={form.birthDate}
                  onChange={set("birthDate")}
                />
              </div>
              <div>
                <label className={labelCls}>세례일</label>
                <input
                  type="date"
                  className={inputCls}
                  value={form.baptismDate}
                  onChange={set("baptismDate")}
                />
              </div>
              <div>
                <label className={labelCls}>직분</label>
                <input className={inputCls} value={form.role} onChange={set("role")} />
              </div>
              <div>
                <label className={labelCls}>부서</label>
                <input className={inputCls} value={form.department} onChange={set("department")} />
              </div>
              <div>
                <label className={labelCls}>구역</label>
                <input className={inputCls} value={form.region} onChange={set("region")} />
              </div>
              <div>
                <label className={labelCls}>소그룹 / 셀</label>
                <input className={inputCls} value={form.smallGroup} onChange={set("smallGroup")} />
              </div>
              <div>
                <label className={labelCls}>이메일</label>
                <input className={inputCls} value={form.email} onChange={set("email")} />
              </div>
              <div className="lg:col-span-2">
                <label className={labelCls}>주소</label>
                <input className={inputCls} value={form.address} onChange={set("address")} />
              </div>
              <div className="lg:col-span-2">
                <label className={labelCls}>관리자 메모</label>
                <textarea rows={3} className={inputCls} value={form.note} onChange={set("note")} />
              </div>
              <label className="lg:col-span-2 flex items-center gap-2 text-body-5 text-grey-8">
                <input type="checkbox" checked={form.newcomer} onChange={set("newcomer")} />
                새가족
              </label>
            </div>
            <div className="flex justify-end gap-2 mt-6">
              <button
                type="button"
                onClick={() => {
                  setForm(formFromDetail(detail));
                  setEditing(false);
                }}
                className="px-5 py-2 rounded-xl border border-grey-3 text-grey-7 text-body-5 font-semibold hover:bg-grey-1 transition-colors"
              >
                취소
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="px-5 py-2 rounded-xl bg-primary text-white text-body-5 font-semibold disabled:opacity-50 hover:bg-blue-8 transition-colors"
              >
                {saving ? "저장 중..." : "저장"}
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center gap-1 mb-6">
              <ModalBackButton onClick={onClose} />
              <h3 className="flex-1 text-sub-tit-5 md:text-sub-tit-4 font-bold text-grey-11 text-center md:text-left">
                {detail.name}
              </h3>
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="text-body-5 text-primary font-semibold hover:underline shrink-0"
              >
                수정
              </button>
            </div>
            <div className="flex flex-col gap-3 text-body-5 md:text-body-4">
              <DetailRow label="생년월일" value={detail.birthDate} />
              <DetailRow label="연락처" value={detail.phone} />
              <DetailRow label="직분" value={detail.role} />
              <DetailRow label="구역" value={detail.region} />
              <DetailRow label="부서" value={detail.department} />
              <DetailRow label="소그룹 / 셀" value={detail.smallGroup} />
              <DetailRow label="이메일" value={detail.email} />
              <DetailRow label="주소" value={detail.address} />
              <DetailRow label="세례일" value={detail.baptismDate} />
              <DetailRow label="등록일" value={toDate(detail.registeredAt)} />
              <DetailRow label="신규 여부" value={detail.newcomer ? "새가족" : "-"} />
              <DetailRow label="계정 연동" value={detail.hasAccount ? "연동됨" : "미연동"} />
              <DetailRow label="관리자 메모" value={detail.note} />
            </div>
          </>
        )}
        {!editing && (
          <button
            onClick={onClose}
            className="mt-6 w-full py-2.5 rounded-xl bg-primary text-white text-body-5 md:text-body-4 font-semibold hover:bg-blue-8 transition-colors"
          >
            닫기
          </button>
        )}
      </div>
    </div>
  );
}

export default function MembersManage() {
  const { church } = useChurch();
  const pushToast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = MEMBER_TABS.includes(searchParams.get("tab"))
    ? searchParams.get("tab")
    : TAB_LIST;
  const setActiveTab = (tab) => setSearchParams({ tab });
  const [searchInput, setSearchInput] = useState("");
  const [keyword, setKeyword] = useState("");
  const [page, setPage] = useState(1);
  const [approvingId, setApprovingId] = useState(null);
  const [detailId, setDetailId] = useState(null);
  const [detailEditOnOpen, setDetailEditOnOpen] = useState(false);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [processorName, setProcessorName] = useState("");
  const [processingRequestId, setProcessingRequestId] = useState(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setKeyword(searchInput);
      setPage(1);
    }, 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  const {
    data: { members, pageInfo } = { members: [], pageInfo: EMPTY_PAGE },
    loading,
    refetch: refetchMembers,
  } = useFetch(() => getMembers(church.id, { keyword, page, size: 10 }), [church.id, keyword, page], {
    members: [],
    pageInfo: EMPTY_PAGE,
  });

  const {
    data: pendingList,
    loading: pendingLoading,
    error: pendingLoadError,
    refetch: refetchPending,
  } = useFetch(() => getSignupRequests("PENDING"), [church.id], []);

  const {
    data: changeRequests,
    loading: changeRequestsLoading,
    error: changeRequestsLoadError,
    refetch: refetchChangeRequests,
  } = useFetch(() => getMemberChangeRequests(), [church.id], []);

  useEffect(() => {
    if (!detailId) {
      setDetail(null);
      return;
    }
    let cancelled = false;
    setDetailLoading(true);
    getMemberDetail(church.id, detailId)
      .then((d) => {
        if (!cancelled) {
          setDetail(d);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setDetail(null);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setDetailLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [church.id, detailId]);

  // 승인/거절 후에는 목록을 다시 불러온다 — 승인은 계정 생성까지 하므로
  // 서버 상태를 믿고 교인 목록 쪽 카운트도 함께 갱신되게 한다.
  const handleDecision = async (requestId, decide, failMessage) => {
    setApprovingId(requestId);
    try {
      await decide(requestId);
      await refetchPending();
    } catch (err) {
      console.error("[MembersManage] 가입 요청 처리 실패:", err);
      pushToast(failMessage, "error");
    } finally {
      setApprovingId(null);
    }
  };

  const handleApprove = (requestId) =>
    handleDecision(
      requestId,
      approveSignupRequest,
      "승인에 실패했습니다. 잠시 후 다시 시도해 주세요.",
    );

  const handleReject = (requestId) =>
    handleDecision(
      requestId,
      rejectSignupRequest,
      "거절에 실패했습니다. 잠시 후 다시 시도해 주세요.",
    );

  async function handleChangeRequestDecision(requestId, decide, failMessage) {
    if (!processorName.trim()) {
      pushToast("처리자 이름을 입력해 주세요.", "warning");
      return;
    }
    setProcessingRequestId(requestId);
    try {
      await decide(requestId, processorName.trim());
      await refetchChangeRequests();
      refetchMembers();
    } catch (err) {
      console.error("[MembersManage] 변경 요청 처리 실패:", err);
      pushToast(failMessage, "error");
    } finally {
      setProcessingRequestId(null);
    }
  }

  const handleApproveChange = (requestId) =>
    handleChangeRequestDecision(
      requestId,
      approveMemberChangeRequest,
      "승인에 실패했습니다. 잠시 후 다시 시도해 주세요.",
    );

  const handleRejectChange = (requestId) =>
    handleChangeRequestDecision(
      requestId,
      rejectMemberChangeRequest,
      "거절에 실패했습니다. 잠시 후 다시 시도해 주세요.",
    );

  if (searchParams.get("view") === "registry") {
    return <RegistryWorkspace onBack={() => setSearchParams({ tab: TAB_LIST })} />;
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-sub-tit-4 md:text-headline-5 font-bold text-grey-11">교인 관리</h1>
        <button type="button" className="border rounded-lg px-3 py-2 text-blue-7" onClick={() => setSearchParams({ view: "registry" })}>가족·소속·상태·교적 관리</button>
      </div>

      <AdminTabBar
        tabs={[
          { key: TAB_LIST, label: TAB_LIST, meta: `(${pageInfo.totalElements})` },
          { key: TAB_CHANGES, label: TAB_CHANGES, badgeCount: changeRequests.length },
          { key: TAB_PENDING, label: TAB_PENDING, badgeCount: pendingList.length },
        ]}
        activeTab={activeTab}
        onSelect={setActiveTab}
      />

      {/* ── 교인 목록 탭 ── */}
      {activeTab === TAB_LIST && (
        <>
          <div className="bg-white rounded-2xl border border-grey-2 p-4 mb-4 flex flex-col md:flex-row md:items-center gap-3">
            <div className="relative w-full md:w-64">
              <input
                className="w-full border border-grey-3 rounded-xl pl-9 pr-4 py-2 text-body-5 md:text-body-4 text-grey-9 focus:outline-none focus:border-primary"
                placeholder="이름 / 연락처 검색"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
              <img
                src={IcoSearch}
                className="absolute left-3 top-1/2 -translate-y-1/2 w-[var(--size-14)] h-[var(--size-14)]"
                alt=""
              />
            </div>
          </div>

          {loading ? (
            <div className="bg-white rounded-2xl border border-grey-2 py-16 flex justify-center">
              <BubbleLoader size="sm" />
            </div>
          ) : members.length === 0 ? (
            <div className="bg-white rounded-2xl border border-grey-2 py-16 text-center text-grey-5 text-body-5 md:text-body-3">
              검색 결과가 없습니다.
            </div>
          ) : (
            <>
              {/* 모바일: 카드 목록 */}
              <div className="md:hidden flex flex-col gap-2.5">
                {members.map((m, i) => (
                  <button
                    key={m.id}
                    onClick={() => setDetailId(m.id)}
                    className="bg-white rounded-xl border border-grey-2 p-4 text-left"
                  >
                    <div className="flex items-center gap-2 mb-1.5">
                      <span className="text-body-5 md:text-body-3 font-semibold text-grey-10">
                        {m.name}
                      </span>
                      {m.newcomer && (
                        <span className="inline-flex px-2 py-0.5 rounded-md text-body-6 font-semibold bg-[#e0f5eb] text-[#008848]">
                          새가족
                        </span>
                      )}
                    </div>
                    <div className="flex flex-col gap-0.5 text-body-5 text-grey-6 font-mono">
                      <span>
                        생년월일 {m.birthDate || "미등록"}
                      </span>
                      <span>
                        휴대폰번호 {m.phone || "미등록"}
                      </span>
                      <span className="text-grey-5">등록일 {toDate(m.registeredAt) || "미등록"}</span>
                    </div>
                  </button>
                ))}
              </div>

              {/* 데스크톱: 테이블 */}
              <div className="hidden md:block bg-white rounded-2xl border border-grey-2 overflow-hidden">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="text-body-5 font-semibold text-grey-7 bg-grey-1 border-b border-grey-2">
                      <th className="text-center px-2 py-3 w-12">No</th>
                      <th className="text-left px-4 py-3">이름</th>
                      <th className="text-left px-4 py-3">생년월일</th>
                      <th className="text-left px-4 py-3">연락처</th>
                      <th className="text-left px-4 py-3">등록일</th>
                      <th className="text-center px-4 py-3">신규</th>
                      <th className="text-center px-4 py-3 w-32">관리</th>
                    </tr>
                  </thead>
                  <tbody>
                    {members.map((m, i) => (
                      <tr
                        key={m.id}
                        className={`hover:bg-grey-1 transition-colors ${i < members.length - 1 ? "border-b border-grey-2" : ""}`}
                      >
                        <td className="text-body-5 text-grey-5 text-center px-2 py-3.5">
                          {(page - 1) * pageInfo.size + i + 1}
                        </td>
                        <td className="text-body-5 md:text-body-4 font-semibold text-grey-10 px-4 py-3.5">
                          {m.name}
                        </td>
                        <td className="text-body-5 text-grey-7 font-mono px-4 py-3.5">
                          {m.birthDate}
                        </td>
                        <td className="text-body-5 text-grey-6 font-mono px-4 py-3.5">{m.phone}</td>
                        <td className="text-body-5 text-grey-5 font-mono px-4 py-3.5">
                          {toDate(m.registeredAt)}
                        </td>
                        <td className="text-center px-4 py-3.5">
                          {m.newcomer && (
                            <span className="inline-flex px-2 py-0.5 rounded-md text-body-5 font-semibold bg-[#e0f5eb] text-[#008848]">
                              새가족
                            </span>
                          )}
                        </td>
                        <td className="text-center px-4 py-3.5">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => {
                                setDetailId(m.id);
                                setDetailEditOnOpen(false);
                              }}
                              className="px-2.5 py-1 rounded-lg border border-grey-3 text-body-5 text-grey-7 hover:border-primary hover:text-primary transition-colors"
                            >
                              상세
                            </button>
                            <button
                              onClick={() => {
                                setDetailId(m.id);
                                setDetailEditOnOpen(true);
                              }}
                              className="px-2.5 py-1 rounded-lg border border-grey-3 text-body-5 text-grey-7 hover:border-primary hover:text-primary transition-colors"
                            >
                              수정
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          <NumberedPagination
            total={pageInfo.totalElements}
            perPage={pageInfo.size}
            current={page}
            onChange={setPage}
          />
        </>
      )}

      {/* ── 변경 요청 탭 ── */}
      {activeTab === TAB_CHANGES && (
        <>
          <div className="bg-white rounded-2xl border border-grey-2 p-4 mb-4">
            <label className={labelCls}>처리자 이름</label>
            <input
              className={`${inputCls} max-w-xs`}
              placeholder="이름을 입력하세요."
              value={processorName}
              onChange={(e) => setProcessorName(e.target.value)}
            />
          </div>

          {changeRequestsLoading ? (
            <div className="bg-white rounded-2xl border border-grey-2 flex justify-center py-16">
              <BubbleLoader size="sm" />
            </div>
          ) : changeRequestsLoadError ? (
            <div className="bg-white rounded-2xl border border-grey-2 py-16 text-center text-grey-5 text-body-5 md:text-body-3">
              변경 요청 목록을 불러오지 못했습니다.
            </div>
          ) : changeRequests.length === 0 ? (
            <div className="bg-white rounded-2xl border border-grey-2 py-16 text-center text-grey-5 text-body-5 md:text-body-3">
              대기 중인 변경 요청이 없습니다.
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {changeRequests.map((r) => (
                <div key={r.id} className="bg-white rounded-2xl border border-grey-2 p-5">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-body-4 font-semibold text-grey-10">{r.memberName}</span>
                    <span className="text-body-6 text-grey-5">
                      {r.requestedAt?.slice(0, 10).replace(/-/g, ".")} 신청
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4 text-body-5">
                    <div className="flex items-center gap-2">
                      <span className="text-grey-6 shrink-0 w-14">구역</span>
                      <span className="text-grey-7 line-through">{r.currentRegion || "-"}</span>
                      <span className="text-grey-4">→</span>
                      <span className="text-primary font-semibold">
                        {r.requestedRegion || r.currentRegion || "-"}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-grey-6 shrink-0 w-14">부서</span>
                      <span className="text-grey-7 line-through">{r.currentDepartment || "-"}</span>
                      <span className="text-grey-4">→</span>
                      <span className="text-primary font-semibold">
                        {r.requestedDepartment || r.currentDepartment || "-"}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-grey-6 shrink-0 w-14">소그룹</span>
                      <span className="text-grey-7 line-through">{r.currentSmallGroup || "-"}</span>
                      <span className="text-grey-4">→</span>
                      <span className="text-primary font-semibold">
                        {r.requestedSmallGroup || r.currentSmallGroup || "-"}
                      </span>
                    </div>
                  </div>
                  <div className="flex gap-2 justify-end">
                    <button
                      onClick={() => handleRejectChange(r.id)}
                      disabled={processingRequestId === r.id}
                      className="px-4 py-1.5 rounded-lg border border-grey-3 text-grey-7 text-body-5 font-semibold hover:border-red-400 hover:text-red-500 disabled:opacity-50 transition-colors"
                    >
                      거절
                    </button>
                    <button
                      onClick={() => handleApproveChange(r.id)}
                      disabled={processingRequestId === r.id}
                      className="px-4 py-1.5 rounded-lg bg-primary text-white text-body-5 font-semibold hover:bg-blue-8 disabled:bg-blue-3 transition-colors"
                    >
                      {processingRequestId === r.id ? "처리 중..." : "승인"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* ── 승인 대기 탭 ── */}
      {activeTab === TAB_PENDING && (
        <>
          {pendingLoading ? (
            <div className="bg-white rounded-2xl border border-grey-2 flex justify-center py-16">
              <BubbleLoader size="sm" />
            </div>
          ) : pendingLoadError ? (
            <div className="bg-white rounded-2xl border border-grey-2 py-16 flex flex-col items-center gap-3 text-grey-5 text-body-5 md:text-body-3">
              <p>가입 신청 목록을 불러오지 못했습니다.</p>
            </div>
          ) : pendingList.length === 0 ? (
            <div className="bg-white rounded-2xl border border-grey-2 py-16 text-center text-grey-5 text-body-5 md:text-body-3">
              대기 중인 가입 신청이 없습니다.
            </div>
          ) : (
            <>
              {/* 모바일: 카드 목록 */}
              <div className="md:hidden flex flex-col gap-2.5">
                {pendingList.map((p) => (
                  <div key={p.requestId} className="bg-white rounded-xl border border-grey-2 p-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-body-5 md:text-body-3 font-semibold text-grey-10">
                        {p.name}
                      </span>
                      <span className="text-body-6 text-grey-5">
                        {p.requestedAt?.slice(0, 10).replace(/-/g, ".")} 신청
                      </span>
                    </div>
                    <div className="text-body-5 text-grey-6 font-mono mb-3">
                      {p.birthDate} · {p.phone}
                    </div>
                    <div className="flex gap-1.5">
                      <button
                        onClick={() => handleApprove(p.requestId)}
                        disabled={approvingId === p.requestId}
                        className="flex-1 px-3.5 py-1.5 rounded-lg bg-primary text-white text-body-5 font-semibold hover:bg-blue-8 disabled:bg-blue-3 transition-colors"
                      >
                        {approvingId === p.requestId ? "처리 중..." : "승인"}
                      </button>
                      <button
                        onClick={() => handleReject(p.requestId)}
                        disabled={approvingId === p.requestId}
                        className="flex-1 px-3.5 py-1.5 rounded-lg border border-grey-3 text-grey-7 text-body-5 font-semibold hover:border-red-400 hover:text-red-500 disabled:opacity-50 transition-colors"
                      >
                        거절
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* 데스크톱: 표 */}
              <div className="hidden md:block bg-white rounded-2xl border border-grey-2 overflow-hidden">
                <div
                  className="grid text-body-5 font-semibold text-grey-7 bg-grey-1 border-b border-grey-2 px-6 py-3"
                  style={{ gridTemplateColumns: "var(--grid-admin-members)" }}
                >
                  <span className="text-center">No</span>
                  <span>이름</span>
                  <span>생년월일</span>
                  <span>휴대폰</span>
                  <span>신청일</span>
                  <span className="text-center">처리</span>
                </div>
                {pendingList.map((p, i) => (
                  <div
                    key={p.requestId}
                    className={`grid items-center px-6 py-4 hover:bg-grey-1 transition-colors ${i < pendingList.length - 1 ? "border-b border-grey-2" : ""}`}
                    style={{ gridTemplateColumns: "var(--grid-admin-members)" }}
                  >
                    <span className="text-body-5 text-grey-5 text-center">{i + 1}</span>
                    <span className="text-body-5 md:text-body-4 font-semibold text-grey-10">
                      {p.name}
                    </span>
                    <span className="text-body-5 text-grey-7">{p.birthDate}</span>
                    <span className="text-body-5 text-grey-6">{p.phone}</span>
                    <span className="text-body-5 text-grey-5">
                      {p.requestedAt?.slice(0, 10).replace(/-/g, ".")}
                    </span>
                    <div className="flex justify-center gap-1.5">
                      <button
                        onClick={() => handleApprove(p.requestId)}
                        disabled={approvingId === p.requestId}
                        className="px-3.5 py-1.5 rounded-lg bg-primary text-white text-body-5 font-semibold hover:bg-blue-8 disabled:bg-blue-3 transition-colors"
                      >
                        {approvingId === p.requestId ? "처리 중..." : "승인"}
                      </button>
                      <button
                        onClick={() => handleReject(p.requestId)}
                        disabled={approvingId === p.requestId}
                        className="px-3.5 py-1.5 rounded-lg border border-grey-3 text-grey-7 text-body-5 font-semibold hover:border-red-400 hover:text-red-500 disabled:opacity-50 transition-colors"
                      >
                        거절
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </>
      )}

      {detailId && (
        <MemberDetailModal
          churchId={church.id}
          detailId={detailId}
          detail={detail}
          loading={detailLoading}
          initialEditing={detailEditOnOpen}
          onClose={() => {
            setDetailId(null);
            setDetailEditOnOpen(false);
          }}
          onSaved={() => {
            getMemberDetail(church.id, detailId).then(setDetail);
            refetchMembers();
          }}
        />
      )}
    </div>
  );
}
