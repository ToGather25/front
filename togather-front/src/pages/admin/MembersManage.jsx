import { useState } from "react";
import { useSearchParams } from "react-router";
import { MEMBER_TABS } from "@/constants/adminTabs";
import { useToast } from "@/contexts/ToastContext";
import { useFetch } from "@/hooks/useFetch";
import { registryApi, memberChangeRequestApi } from "@/services/registryService";
import {
  getSignupRequests,
  approveSignupRequest,
  rejectSignupRequest,
} from "@/services/signupRequestService";
import AdminTabBar from "@/components/admin/AdminTabBar";
import BubbleLoader from "@/components/common/BubbleLoader";
import {
  Members as RegistryMembers,
  Affiliations,
  Changes,
  Settings,
} from "@/components/admin/RegistryWorkspace";
import RegistryImports from "@/components/admin/RegistryImports";

const [TAB_LIST, TAB_CHANGES, TAB_PENDING, TAB_AFFILIATIONS, TAB_SETTINGS, TAB_IMPORTS] =
  MEMBER_TABS;

export default function MembersManage() {
  const pushToast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = MEMBER_TABS.includes(searchParams.get("tab"))
    ? searchParams.get("tab")
    : TAB_LIST;
  const setActiveTab = (tab) => setSearchParams({ tab });
  const [approvingId, setApprovingId] = useState(null);
  // 교적부 설정에서 교인 상태 종류를 바꾸면 교인 목록의 상태 필터 옵션도
  // 새로 반영돼야 하므로, key로 교인 목록을 강제로 다시 마운트한다.
  const [refresh, setRefresh] = useState(0);

  const {
    data: pendingList,
    loading: pendingLoading,
    error: pendingLoadError,
    refetch: refetchPending,
  } = useFetch(() => getSignupRequests("PENDING"), [], []);

  // "교인 변경 요청" 탭은 프로필 수정 요청과 부서/직책 변경 신청(옛
  // member-change-request)을 합쳐서 보여주므로, 배지 건수도 둘을 합산한다.
  const { data: pendingChangeCount } = useFetch(
    () =>
      Promise.all([registryApi.changes("PENDING"), memberChangeRequestApi.list()]).then(
        ([profileChanges, deptChanges]) => profileChanges.length + deptChanges.length,
      ),
    [],
    0,
  );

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

  function toDate(iso) {
    return iso ? iso.slice(0, 10).replace(/-/g, ".") : "-";
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4 md:mb-6">
        <h1 className="text-sub-tit-4 md:text-headline-5 font-bold text-grey-11">교적부 관리</h1>
      </div>

      <AdminTabBar
        tabs={[
          TAB_LIST,
          { key: TAB_CHANGES, label: TAB_CHANGES, badgeCount: pendingChangeCount },
          { key: TAB_PENDING, label: TAB_PENDING, badgeCount: pendingList.length },
          TAB_AFFILIATIONS,
          TAB_SETTINGS,
          TAB_IMPORTS,
        ]}
        activeTab={activeTab}
        onSelect={setActiveTab}
      />

      {/* ── 교인 목록 탭 ── */}
      {activeTab === TAB_LIST && <RegistryMembers key={refresh} />}

      {/* ── 교인 변경 요청 탭 ── */}
      {activeTab === TAB_CHANGES && <Changes />}

      {/* ── 가입 승인 대기 탭 ── */}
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
                      <span className="text-body-6 text-grey-5">{toDate(p.requestedAt)} 신청</span>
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
                    <span className="text-body-5 text-grey-5">{toDate(p.requestedAt)}</span>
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

      {/* ── 소속 탭 ── */}
      {activeTab === TAB_AFFILIATIONS && <Affiliations />}

      {/* ── 교적부 설정 탭 ── */}
      {activeTab === TAB_SETTINGS && (
        <Settings onPolicyChanged={() => setRefresh((r) => r + 1)} />
      )}

      {/* ── 엑셀 이관 탭 ── */}
      {activeTab === TAB_IMPORTS && <RegistryImports />}
    </div>
  );
}
