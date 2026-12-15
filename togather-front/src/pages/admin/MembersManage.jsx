import { useState, useEffect } from "react";
import { useChurch } from "@/contexts/ChurchContext";
import { useToast } from "@/contexts/ToastContext";
import { useFetch } from "@/hooks/useFetch";
import { getMembers, getMemberDetail } from "@/services/memberService";
import {
  getSignupRequests,
  approveSignupRequest,
  rejectSignupRequest,
} from "@/services/signupRequestService";
import PrevNextPagination from "@/components/common/PrevNextPagination";
import IcoSearch from "@/assets/web-icon/search-grey.svg";
import BubbleLoader from "@/components/common/BubbleLoader";

const EMPTY_PAGE = {
  page: 0,
  size: 20,
  totalElements: 0,
  totalPages: 0,
  hasNext: false,
  hasPrevious: false,
};

function toDate(iso) {
  return iso ? iso.slice(0, 10) : "-";
}

function MemberDetailModal({ detail, loading, onClose }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: "rgba(0,0,0,.45)" }}
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl p-6 md:p-8 w-[90vw] max-w-[var(--size-420)] max-h-[85vh] overflow-y-auto shadow-2xl"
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
        ) : (
          <>
            <h3 className="text-sub-tit-5 md:text-sub-tit-4 font-bold text-grey-11 mb-6">
              {detail.name}
            </h3>
            <div className="flex flex-col gap-3 text-body-5 md:text-body-4">
              <div className="flex justify-between">
                <span className="text-grey-6">생년월일</span>
                <span className="text-grey-10 font-mono">{detail.birthDate}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-grey-6">연락처</span>
                <span className="text-grey-10 font-mono">{detail.phone}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-grey-6">등록일</span>
                <span className="text-grey-10 font-mono">{toDate(detail.registeredAt)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-grey-6">신규 여부</span>
                <span className="text-grey-10">{detail.newcomer ? "새가족" : "-"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-grey-6">계정 연동</span>
                <span className="text-grey-10">{detail.hasAccount ? "연동됨" : "미연동"}</span>
              </div>
            </div>
          </>
        )}
        <button
          onClick={onClose}
          className="mt-6 w-full py-2.5 rounded-xl bg-primary text-white text-body-5 md:text-body-4 font-semibold hover:bg-blue-8 transition-colors"
        >
          닫기
        </button>
      </div>
    </div>
  );
}

export default function MembersManage() {
  const { church } = useChurch();
  const pushToast = useToast();
  const [activeTab, setActiveTab] = useState("active"); // "active" | "pending"
  const [searchInput, setSearchInput] = useState("");
  const [keyword, setKeyword] = useState("");
  const [page, setPage] = useState(1);
  const [approvingId, setApprovingId] = useState(null);
  const [detailId, setDetailId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      setKeyword(searchInput);
      setPage(1);
    }, 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  const { data: { members, pageInfo } = { members: [], pageInfo: EMPTY_PAGE }, loading } = useFetch(
    () => getMembers(church.id, { keyword, page }),
    [church.id, keyword, page],
    { members: [], pageInfo: EMPTY_PAGE },
  );

  const {
    data: pendingList,
    loading: pendingLoading,
    error: pendingLoadError,
    refetch: refetchPending,
  } = useFetch(() => getSignupRequests("PENDING"), [church.id], []);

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

  const tabCls = (tab) =>
    `px-5 py-2.5 text-body-5 md:text-body-3 font-medium border-b-2 transition-colors ${
      activeTab === tab
        ? "border-primary text-primary font-semibold"
        : "border-transparent text-grey-6 hover:text-grey-9"
    }`;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-sub-tit-4 md:text-headline-5 font-bold text-grey-11">교인 관리</h1>
      </div>

      {/* 탭 */}
      <div className="flex border-b border-grey-2 mb-5">
        <button className={tabCls("active")} onClick={() => setActiveTab("active")}>
          교인 목록
          <span className="ml-1.5 text-body-5 text-grey-5">({pageInfo.totalElements})</span>
        </button>
        <button className={tabCls("pending")} onClick={() => setActiveTab("pending")}>
          승인 대기
          {pendingList.length > 0 && (
            <span className="ml-1.5 inline-flex items-center justify-center min-w-5 h-5 px-1 rounded-full bg-red-500 text-white text-[length:var(--size-11)] font-bold">
              {pendingList.length}
            </span>
          )}
        </button>
      </div>

      {/* ── 교인 목록 탭 ── */}
      {activeTab === "active" && (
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
                      <span className="text-body-5 text-grey-4">
                        {(page - 1) * pageInfo.size + i + 1}
                      </span>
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
                        {m.birthDate} · {m.phone}
                      </span>
                      <span className="text-grey-5">등록일 {toDate(m.registeredAt)}</span>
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
                      <th className="text-center px-4 py-3 w-20">관리</th>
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
                          <button
                            onClick={() => setDetailId(m.id)}
                            className="px-2.5 py-1 rounded-lg border border-grey-3 text-body-5 text-grey-7 hover:border-primary hover:text-primary transition-colors"
                          >
                            상세
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {pageInfo.totalPages > 1 && (
            <PrevNextPagination page={page} hasNext={pageInfo.hasNext} onChange={setPage} />
          )}
        </>
      )}

      {/* ── 승인 대기 탭 ── */}
      {activeTab === "pending" && (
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
          detail={detail}
          loading={detailLoading}
          onClose={() => setDetailId(null)}
        />
      )}
    </div>
  );
}
