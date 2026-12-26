import { useState } from "react";
import IcoClose from "@/assets/web-icon/popup-close.svg";
import MobilePageHeader from "@/components/common/MobilePageHeader";
import { useSearchParams } from "react-router";
import { MEMBER_TABS } from "@/constants/adminTabs";
import { useToast } from "@/contexts/ToastContext";
import { useFetch } from "@/hooks/useFetch";
import {
  registryApi,
  memberChangeRequestApi,
} from "@/services/registryService";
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

const [
  TAB_LIST,
  TAB_CHANGES,
  TAB_PENDING,
  TAB_AFFILIATIONS,
  TAB_SETTINGS,
  TAB_IMPORTS,
] = MEMBER_TABS;

/** 승인 클릭 시 교적부 대조 결과(없음/동명이인 2명 이상)를 추가로 확인받는 모달. */
function MemberMatchModal({
  modal,
  busy,
  onClose,
  onConfirmNew,
  onSelectCandidate,
}) {
  const [selectedId, setSelectedId] = useState(null);
  const { applicant, status, candidates } = modal;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: "rgba(0,0,0,.45)" }}
      onClick={onClose}
    >
      <div
        className="bg-white w-full h-full md:h-auto rounded-none md:rounded-2xl md:p-8 md:w-[var(--size-520)] md:max-h-[85vh] overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <MobilePageHeader
          title={
            status === "NEEDS_REGISTRATION_CONFIRM"
              ? "교적부 등록 확인"
              : "동명이인 확인"
          }
          onBack={onClose}
          showMenuButton={false}
          className="md:hidden"
        />
        <div className="hidden md:flex items-center gap-1 mb-5">
          <h3 className="flex-1 text-sub-tit-4 font-bold text-grey-11">
            {status === "NEEDS_REGISTRATION_CONFIRM"
              ? "교적부 등록 확인"
              : "동명이인 확인"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="inline-flex"
          >
            <img src={IcoClose} className="w-4 h-4" alt="" />
          </button>
        </div>

        <div className="px-5 pb-5 md:p-0">
          {status === "NEEDS_REGISTRATION_CONFIRM" ? (
            <>
              <p className="text-center text-body-4 text-grey-7 leading-relaxed mb-5">
                교적부에 등록되어 있지 않은 성도입니다.
                <br />
                등록하시겠습니까?
                <br />
                교적부 정보는 승인 후 성도가 직접 입력합니다.
              </p>
              <div className="border border-grey-2 rounded-xl p-4 mb-6 flex flex-col gap-1.5 text-body-5">
                <div className="flex justify-between">
                  <span className="text-grey-5">이름</span>
                  <span className="text-grey-10 font-semibold">
                    {applicant?.name}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-grey-5">생년월일</span>
                  <span className="text-grey-10">{applicant?.birthDate}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-grey-5">휴대폰</span>
                  <span className="text-grey-10">{applicant?.phone}</span>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={onClose}
                  className="flex-1 py-3 rounded-xl border border-grey-3 text-grey-7 text-body-4 font-semibold hover:border-grey-4 transition-colors"
                >
                  취소
                </button>
                <button
                  onClick={onConfirmNew}
                  disabled={busy}
                  className="flex-1 py-3 rounded-xl bg-primary text-white text-body-4 font-semibold hover:bg-blue-8 disabled:bg-blue-3 transition-colors"
                >
                  등록 및 승인하기
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="text-body-4 text-grey-7 leading-relaxed mb-5">
                이름·생년월일이 같은 성도가 여러 명입니다. 본인이 맞는 성도를
                선택해 주세요.
              </p>
              <div className="flex flex-col gap-2 mb-6">
                {candidates.map((c) => (
                  <label
                    key={c.memberRegistryId}
                    className={`flex items-center gap-3 border rounded-xl px-4 py-3 cursor-pointer transition-colors ${
                      selectedId === c.memberRegistryId
                        ? "border-primary bg-blue-1"
                        : "border-grey-2 hover:border-grey-4"
                    }`}
                  >
                    <input
                      type="radio"
                      name="matchCandidate"
                      checked={selectedId === c.memberRegistryId}
                      onChange={() => setSelectedId(c.memberRegistryId)}
                      className="accent-primary"
                    />
                    <div className="text-body-5">
                      <p className="font-semibold text-grey-10">{c.name}</p>
                      <p className="text-grey-6">
                        {c.birthDate} · {c.phone || "연락처 없음"}
                      </p>
                    </div>
                  </label>
                ))}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={onClose}
                  className="flex-1 py-3 rounded-xl border border-grey-3 text-grey-7 text-body-4 font-semibold hover:border-grey-4 transition-colors"
                >
                  취소
                </button>
                <button
                  onClick={() => onSelectCandidate(selectedId)}
                  disabled={busy || !selectedId}
                  className="flex-1 py-3 rounded-xl bg-primary text-white text-body-4 font-semibold hover:bg-blue-8 disabled:bg-blue-3 transition-colors"
                >
                  승인하기
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function MembersManage() {
  const pushToast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = MEMBER_TABS.includes(searchParams.get("tab"))
    ? searchParams.get("tab")
    : TAB_LIST;
  const setActiveTab = (tab) => setSearchParams({ tab });
  const [approvingId, setApprovingId] = useState(null);
  // 승인 클릭 시 이름+생년월일로 교적부를 대조한 결과 바로 승인되지 않으면(신규 등록 확인
  // 필요 또는 동명이인 후보 2명 이상) 이 상태에 담아 모달로 추가 확인을 받는다.
  const [matchModal, setMatchModal] = useState(null);
  // 교적부 설정에서 교인 상태 종류를 바꾸면 교인 목록의 상태 필터 옵션도
  // 새로 반영돼야 하므로, key로 교인 목록을 강제로 다시 마운트한다.
  const [refresh, setRefresh] = useState(0);
  // 교인 목록에서 한 명의 상세(보기/수정) 화면으로 들어가면, 그건 더 이상 "교적부 관리"
  // 탭 화면이 아니라 그 안의 진입 페이지이므로 제목/탭바를 숨긴다.
  const [inMemberDetail, setInMemberDetail] = useState(false);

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
      Promise.all([
        registryApi.changes("PENDING"),
        memberChangeRequestApi.list(),
      ]).then(
        ([profileChanges, deptChanges]) =>
          profileChanges.length + deptChanges.length,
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

  // 승인은 이름+생년월일로 교적부를 대조한 결과에 따라 바로 끝나지 않을 수 있다 — 후보가
  // 없으면(신규 등록 확인) 또는 2명 이상이면(선택) 모달을 띄우고, 관리자가 확인/선택한 뒤
  // 같은 함수를 options와 함께 다시 호출하면 그제서야 실제로 승인된다.
  const handleApprove = async (requestId, options) => {
    setApprovingId(requestId);
    try {
      const result = await approveSignupRequest(requestId, options);
      if (result.status === "APPROVED") {
        setMatchModal(null);
        await refetchPending();
        return;
      }
      const applicant = pendingList.find((p) => p.requestId === requestId);
      setMatchModal({
        requestId,
        applicant,
        status: result.status,
        candidates: result.candidates ?? [],
      });
    } catch (err) {
      console.error("[MembersManage] 가입 승인 실패:", err);
      pushToast("승인에 실패했습니다. 잠시 후 다시 시도해 주세요.", "error");
    } finally {
      setApprovingId(null);
    }
  };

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
      {!inMemberDetail && (
        <>
          <div className="flex items-center justify-between mb-4 md:mb-6">
            <h1 className="text-sub-tit-4 md:text-headline-5 font-bold text-grey-11">
              교적부 관리
            </h1>
          </div>

          <AdminTabBar
            tabs={[
              TAB_LIST,
              {
                key: TAB_CHANGES,
                label: TAB_CHANGES,
                badgeCount: pendingChangeCount,
              },
              {
                key: TAB_PENDING,
                label: TAB_PENDING,
                badgeCount: pendingList.length,
              },
              TAB_AFFILIATIONS,
              TAB_SETTINGS,
              TAB_IMPORTS,
            ]}
            activeTab={activeTab}
            onSelect={setActiveTab}
          />
        </>
      )}

      {/* ── 교인 목록 탭 ── */}
      {activeTab === TAB_LIST && (
        <RegistryMembers key={refresh} onDetailModeChange={setInMemberDetail} />
      )}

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
                  <div
                    key={p.requestId}
                    className="bg-white rounded-xl border border-grey-2 p-4"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-body-5 md:text-body-3 font-semibold text-grey-10">
                        {p.name}
                      </span>
                      <span className="text-body-6 text-grey-5">
                        {toDate(p.requestedAt)} 신청
                      </span>
                    </div>
                    <div className="text-body-5 text-grey-6 font-mono mb-3">
                      {p.birthDate} / {p.phone}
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
                  <span className="text-center">이름</span>
                  <span className="text-center">생년월일</span>
                  <span className="text-center">휴대폰</span>
                  <span className="text-center">신청일</span>
                  <span className="text-center">처리</span>
                </div>
                {pendingList.map((p, i) => (
                  <div
                    key={p.requestId}
                    className={`grid items-center px-6 py-4 hover:bg-grey-1 transition-colors ${i < pendingList.length - 1 ? "border-b border-grey-2" : ""}`}
                    style={{ gridTemplateColumns: "var(--grid-admin-members)" }}
                  >
                    <span className="text-body-5 text-grey-5 text-center">
                      {i + 1}
                    </span>
                    <span className="text-body-5 md:text-body-4 font-semibold text-grey-10 text-center">
                      {p.name}
                    </span>
                    <span className="text-body-5 text-grey-7 text-center">
                      {p.birthDate}
                    </span>
                    <span className="text-body-5 text-grey-6 text-center">
                      {p.phone}
                    </span>
                    <span className="text-body-5 text-grey-5 text-center">
                      {toDate(p.requestedAt)}
                    </span>
                    <div className="flex justify-center gap-1.5">
                      <button
                        onClick={() => handleReject(p.requestId)}
                        disabled={approvingId === p.requestId}
                        className="px-3.5 py-1.5 rounded-lg border border-grey-3 text-grey-7 text-body-5 font-semibold hover:border-red-400 hover:text-red-500 disabled:opacity-50 transition-colors"
                      >
                        거절
                      </button>
                      <button
                        onClick={() => handleApprove(p.requestId)}
                        disabled={approvingId === p.requestId}
                        className="px-3.5 py-1.5 rounded-lg bg-primary text-white text-body-5 font-semibold hover:bg-blue-8 disabled:bg-blue-3 transition-colors"
                      >
                        {approvingId === p.requestId ? "처리 중..." : "승인"}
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

      {matchModal && (
        <MemberMatchModal
          modal={matchModal}
          busy={approvingId === matchModal.requestId}
          onClose={() => setMatchModal(null)}
          onConfirmNew={() =>
            handleApprove(matchModal.requestId, {
              confirmNewRegistration: true,
            })
          }
          onSelectCandidate={(memberRegistryId) =>
            handleApprove(matchModal.requestId, { memberRegistryId })
          }
        />
      )}
    </div>
  );
}
