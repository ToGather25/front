import { useState } from "react";
import MemberNameLink from "@/components/common/MemberNameLink";
import { useChurch } from "@/contexts/ChurchContext";
import { useToast } from "@/contexts/ToastContext";
import { useFetch } from "@/hooks/useFetch";
import {
  issueMissionReportInvite,
  getPendingMissionReports,
  approveMissionReport,
} from "@/services/missionReportService";
import { deleteNotice } from "@/services/noticeService";
import EmptyState from "@/components/common/EmptyState";

function buildInviteUrl(token) {
  return `${window.location.origin}/선교보고제출?token=${token}`;
}

function Card({ title, children, description }) {
  return (
    <div className="bg-white rounded-2xl border border-grey-2 p-6">
      <h2 className="text-body-3 font-bold text-grey-10 mb-1">{title}</h2>
      {description && <p className="text-body-5 text-grey-5 mb-4">{description}</p>}
      <div className={description ? "" : "mt-5"}>{children}</div>
    </div>
  );
}

function InviteRow({ missionary }) {
  const { church } = useChurch();
  const pushToast = useToast();
  const [invite, setInvite] = useState(null);
  const [issuing, setIssuing] = useState(false);

  async function handleIssue() {
    setIssuing(true);
    try {
      const result = await issueMissionReportInvite(
        church.id,
        missionary.name,
        missionary.memberId,
      );
      setInvite(result);
    } catch (err) {
      console.error("[MissionNewsManage] 링크 발급 실패:", err);
      pushToast("링크 발급에 실패했습니다. 다시 시도해 주세요.", "error");
    } finally {
      setIssuing(false);
    }
  }

  async function handleCopy() {
    await navigator.clipboard.writeText(buildInviteUrl(invite.token));
    pushToast("복사되었습니다");
  }

  return (
    <div className="flex flex-col gap-2 border border-grey-2 rounded-xl p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="min-w-0 truncate text-body-5 md:text-body-4 font-semibold text-grey-10">
          {missionary.name}
        </p>
        <button
          type="button"
          onClick={handleIssue}
          disabled={issuing}
          className="shrink-0 whitespace-nowrap px-2 py-1 md:px-3 md:py-1.5 rounded-lg border border-primary text-primary text-body-5 md:text-body-4 font-medium disabled:opacity-50 transition-colors"
        >
          {issuing ? "발급 중..." : "제출 링크 발급"}
        </button>
      </div>
      {invite && (
        <div className="flex items-center gap-2">
          <input
            readOnly
            value={buildInviteUrl(invite.token)}
            className="flex-1 min-w-0 border border-grey-3 rounded-lg px-3 py-2 text-body-5 text-grey-7"
            onFocus={(e) => e.target.select()}
          />
          <button
            type="button"
            onClick={handleCopy}
            className="shrink-0 px-3 py-2 rounded-lg bg-grey-1 text-grey-8 text-body-5 font-medium hover:bg-grey-2 transition-colors"
          >
            복사
          </button>
        </div>
      )}
    </div>
  );
}

function PendingReportCard({ report, onApprove, onReject }) {
  return (
    <div className="border border-grey-2 rounded-xl p-4 flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-body-4 font-semibold text-grey-10 truncate">{report.title}</p>
          <p className="text-body-5 text-grey-5">
            <MemberNameLink memberId={report.authorMemberId} name={report.author} /> · {report.date}
          </p>
        </div>
        <div className="shrink-0 flex gap-2">
          <button
            type="button"
            onClick={() => onReject(report.id)}
            className="px-3 py-1.5 rounded-lg border border-grey-3 text-grey-7 text-body-5 font-medium hover:bg-grey-1 transition-colors"
          >
            반려
          </button>
          <button
            type="button"
            onClick={() => onApprove(report.id)}
            className="px-3 py-1.5 rounded-lg bg-primary text-white text-body-5 font-medium transition-colors"
          >
            승인
          </button>
        </div>
      </div>
      {report.body && (
        <p className="text-body-5 text-grey-7 whitespace-pre-line line-clamp-3">{report.body}</p>
      )}
      {report.imageUrls?.length > 0 && (
        <div className="flex gap-2 overflow-x-auto">
          {report.imageUrls.map((url) => (
            <img
              key={url}
              src={url}
              alt=""
              className="w-20 h-20 shrink-0 rounded-lg object-cover border border-grey-2"
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function MissionNewsManage() {
  const { church } = useChurch();
  const pushToast = useToast();
  const missionaries = church.staff?.missionaries ?? [];
  const {
    data: pendingReports = [],
    loading,
    refetch,
  } = useFetch(() => getPendingMissionReports(), [], []);

  async function handleApprove(publicId) {
    try {
      await approveMissionReport(church.id, publicId);
      pushToast("승인되었습니다");
      await refetch();
    } catch (err) {
      console.error("[MissionNewsManage] 승인 실패:", err);
      pushToast("승인에 실패했습니다. 다시 시도해 주세요.", "error");
    }
  }

  async function handleReject(publicId) {
    try {
      await deleteNotice(church.id, publicId);
      pushToast("반려되었습니다");
      await refetch();
    } catch (err) {
      console.error("[MissionNewsManage] 반려 실패:", err);
      pushToast("반려에 실패했습니다. 다시 시도해 주세요.", "error");
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <Card
        title="선교 보고 제출 링크"
        description="선교사에게 링크를 보내면, 로그인 없이 제목·내용·사진으로 사역 보고를 제출할 수 있습니다. 링크는 1회용이며 제출하면 바로 만료됩니다."
      >
        {missionaries.length === 0 ? (
          <EmptyState message="등록된 파송 선교사가 없습니다. 섬기는 사람들 탭에서 먼저 등록해 주세요." />
        ) : (
          <div className="flex flex-col gap-3">
            {missionaries.map((m) => (
              <InviteRow key={m.name} missionary={m} />
            ))}
          </div>
        )}
      </Card>

      <Card
        title="승인 대기"
        description="제출된 선교 보고를 승인하면 선교지 소식 목록에 공개됩니다."
      >
        {loading ? null : pendingReports.length === 0 ? (
          <EmptyState message="승인 대기 중인 선교 보고가 없습니다." />
        ) : (
          <div className="flex flex-col gap-3">
            {pendingReports.map((report) => (
              <PendingReportCard
                key={report.id}
                report={report}
                onApprove={handleApprove}
                onReject={handleReject}
              />
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
