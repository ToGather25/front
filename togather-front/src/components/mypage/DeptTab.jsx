import { useState } from "react";
import { useChurch } from "@/contexts/ChurchContext";
import { useFetch } from "@/hooks/useFetch";
import { useToast } from "@/contexts/ToastContext";
import {
  getMyGroups,
  getMyPendingDeptChangeRequest,
  requestDeptChange,
} from "@/services/myPageService";
import UserBlack from "@/assets/web-icon/mypage-user-black.svg";
import BubbleLoader from "@/components/common/BubbleLoader";
import EmptyState from "@/components/common/EmptyState";
import { ReadonlyField, InputField } from "./shared";

const GROUP_TYPE_LABEL = { REGION: "구역", DEPARTMENT: "부서", SMALL_GROUP: "소그룹" };

export default function DeptTab({ profile }) {
  const { church } = useChurch();
  const pushToast = useToast();
  const [deptChangeMode, setDeptChangeMode] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    district: profile?.region ?? "",
    department: profile?.department ?? "",
    group: profile?.smallGroup ?? "",
  });

  const {
    data: groups,
    loading: groupsLoading,
    error: groupsError,
    refetch: refetchGroups,
  } = useFetch(() => getMyGroups(), [church.id], []);

  const {
    data: pendingRequest,
    loading: pendingLoading,
    refetch: refetchPending,
  } = useFetch(() => getMyPendingDeptChangeRequest(), [church.id], null);

  async function handleSubmitChangeRequest() {
    setSubmitting(true);
    try {
      await requestDeptChange({
        region: formData.district,
        department: formData.department,
        smallGroup: formData.group,
      });
      pushToast("변경 신청이 접수되었습니다. 관리자 승인 후 반영됩니다.", "success");
      setDeptChangeMode(false);
      refetchPending();
    } catch (err) {
      console.error("[DeptTab] 변경 신청 실패:", err);
      const message =
        err?.response?.data?.code === "MB005"
          ? "이미 처리 대기 중인 변경 신청이 있습니다."
          : "변경 신청에 실패했습니다. 잠시 후 다시 시도해 주세요.";
      pushToast(message, "error");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-5">
      <section className="bg-white border border-grey-3 rounded-2xl p-8">
        {!deptChangeMode ? (
          <>
            <div className="flex items-center justify-between mb-4 md:mb-6">
              <h2 className="text-sub-tit-4 font-bold text-grey-11">부서 / 직책 정보</h2>
              {!pendingLoading &&
                (pendingRequest ? (
                  <span className="text-body-5 text-grey-5">검토 중</span>
                ) : (
                  <button
                    onClick={() => {
                      setFormData({
                        district: profile?.region ?? "",
                        department: profile?.department ?? "",
                        group: profile?.smallGroup ?? "",
                      });
                      setDeptChangeMode(true);
                    }}
                    className="text-body-5 text-primary hover:underline"
                  >
                    변경 신청하기
                  </button>
                ))}
            </div>
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <ReadonlyField
                  label="직분"
                  value={profile?.role ?? "-"}
                  note="※ 사무실 문의로 변경 가능합니다."
                />
                <ReadonlyField label="소속 부서" value={profile?.department ?? "-"} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <ReadonlyField label="구역" value={profile?.region ?? "-"} />
                <ReadonlyField label="소그룹 / 셀" value={profile?.smallGroup ?? "-"} />
              </div>
            </div>
            {pendingRequest && (
              <div className="mt-4 rounded-xl bg-blue-1 px-4 py-3 text-body-5 text-primary">
                구역 {pendingRequest.requestedRegion || "-"} / 부서{" "}
                {pendingRequest.requestedDepartment || "-"} / 소그룹{" "}
                {pendingRequest.requestedSmallGroup || "-"}로 변경 신청을 검토 중입니다.
              </div>
            )}
          </>
        ) : (
          <>
            <h2 className="text-sub-tit-4 font-bold text-grey-11 mb-6">부서 / 직책 변경 신청</h2>
            <div className="space-y-4">
              <InputField
                label="소속 부서"
                value={formData.department}
                onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                placeholder="소속 부서 입력"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <InputField
                  label="구역"
                  value={formData.district}
                  onChange={(e) => setFormData({ ...formData, district: e.target.value })}
                  placeholder="구역 입력"
                />
                <InputField
                  label="소그룹 / 셀"
                  value={formData.group}
                  onChange={(e) => setFormData({ ...formData, group: e.target.value })}
                  placeholder="소그룹 / 셀 입력"
                />
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => setDeptChangeMode(false)}
                disabled={submitting}
                className="border border-grey-4 text-grey-8 rounded-full px-6 py-2.5 text-body-4 hover:bg-grey-1 disabled:opacity-50 transition-colors"
              >
                취소
              </button>
              <button
                onClick={handleSubmitChangeRequest}
                disabled={submitting}
                className="bg-primary text-white rounded-full px-6 py-2.5 text-body-4 hover:bg-blue-8 disabled:bg-blue-3 transition-colors"
              >
                {submitting ? "신청 중..." : "신청하기"}
              </button>
            </div>
          </>
        )}
      </section>

      {!deptChangeMode && (
        <section className="bg-white border border-grey-3 rounded-2xl p-8">
          <h2 className="text-sub-tit-4 font-bold text-grey-11 mb-5">참여 중인 부서 / 모임</h2>
          {groupsLoading ? (
            <div className="flex justify-center py-8">
              <BubbleLoader size="sm" />
            </div>
          ) : groupsError ? (
            <div className="py-8 flex flex-col items-center gap-3 text-grey-5 text-body-3">
              <p>목록을 불러오지 못했습니다.</p>
              <button onClick={refetchGroups} className="text-body-5 text-primary underline">
                다시 시도
              </button>
            </div>
          ) : groups.length === 0 ? (
            <EmptyState message="참여 중인 부서 / 모임이 없습니다." />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {groups.map((g, i) => (
                <div key={i} className="border border-grey-3 rounded-xl p-4 flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-grey-2 flex items-center justify-center shrink-0">
                    <img src={UserBlack} className="w-4 h-4" alt="" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-body-4 font-semibold text-grey-10">{g.name}</p>
                    <p className="text-body-5 text-grey-6 mt-0.5">
                      {GROUP_TYPE_LABEL[g.type] ?? g.type}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
