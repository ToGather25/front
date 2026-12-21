import MemberNameLink from "@/components/common/MemberNameLink";
import { useState } from "react";
import { useFetch } from "@/hooks/useFetch";
import {
  getAdminPrayers,
  replyToPrayer,
  getAdminMemberInquiries,
  answerMemberInquiry,
} from "@/services/adminInquiryService";
import BubbleLoader from "@/components/common/BubbleLoader";
import NumberedPagination from "@/components/common/NumberedPagination";
import { useToast } from "@/contexts/ToastContext";
import { useFormDirty } from "@/hooks/useFormDirty";
import { useLeaveGuard } from "@/hooks/useLeaveGuard";
import MemberPicker from "@/components/admin/common/MemberPicker";
import { useChurch } from "@/contexts/ChurchContext";

const TABS = [
  { key: "prayer", label: "기도 / 상담 답변" },
  { key: "inquiry", label: "문의 답변" },
];

const PAGE_SIZE = 10;

function AnswerForm({ id, initialValue, initialAuthor, initialMemberId, placeholder, onSave }) {
  const { church } = useChurch();
  const [authorMemberId, setAuthorMemberId] = useState(initialMemberId);
  const [editing, setEditing] = useState(!initialValue);
  const [author, setAuthor] = useState(initialAuthor ?? "");
  const [value, setValue] = useState(initialValue ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const pushToast = useToast();
  const { isDirty, markSaved } = useFormDirty([author, value, authorMemberId]);
  const leaveGuardModal = useLeaveGuard(editing && isDirty);

  async function handleSave() {
    if (!author.trim()) {
      pushToast("답변자 이름을 입력해 주세요", "warning");
      return;
    }
    if (!value.trim()) {
      pushToast("답변 내용을 입력해 주세요", "warning");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSave(id, value.trim(), author.trim(), authorMemberId);
      markSaved();
      setEditing(false);
    } catch (err) {
      console.error("[InquiriesManage] 답변 저장 실패:", err);
      // 서버가 원인을 메시지로 내려주면 그대로 보여준다(교적부 미연동 관리자 계정의
      // 기도 답변 저장 실패는 백엔드 PR bfa8dd2로 고쳐졌지만, 다른 저장 실패 원인은
      // 여전히 있을 수 있어 passthrough는 유지한다).
      setError(err.response?.data?.message || "저장 실패, 다시 시도해 주세요.");
    } finally {
      setSaving(false);
    }
  }

  if (!editing) {
    return (
      <div className="mt-3 pt-3 border-t border-grey-2 flex flex-col lg:flex-row lg:items-start lg:justify-between gap-3">
        <div className="flex-1">
          {initialAuthor && (
            <p className="text-caption font-semibold text-grey-8 mb-0.5">
              <MemberNameLink memberId={initialMemberId} name={initialAuthor} />
            </p>
          )}
          <p className="text-body-5 text-grey-7">{initialValue}</p>
        </div>
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="w-full lg:w-auto shrink-0 px-3 py-1.5 rounded-lg border border-grey-3 text-body-5 text-grey-7 hover:border-primary hover:text-primary transition-colors"
        >
          수정
        </button>
      </div>
    );
  }

  return (
    <div className="mt-3 pt-3 border-t border-grey-2">
      {leaveGuardModal}
      <input
        type="text"
        className="w-full border border-grey-3 rounded-lg px-3 py-2 text-body-5 text-grey-10 focus:outline-none focus:border-primary mb-2"
        value={author}
        onChange={(e) => {
          setAuthor(e.target.value);
          setAuthorMemberId(null);
        }}
        placeholder="답변자 이름"
      />
      <MemberPicker
        churchId={church.id}
        label="답변자 교적 연결(선택)"
        value={author}
        onChange={(name, memberId) => {
          setAuthor(name);
          setAuthorMemberId(memberId);
        }}
      />
      <textarea
        className="w-full border border-grey-3 rounded-lg px-3 py-2 text-body-5 text-grey-10 focus:outline-none focus:border-primary"
        rows={3}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={placeholder}
      />
      <div className="flex items-center justify-end gap-3 mt-2">
        {error && <span className="text-caption text-red-500">{error}</span>}
        <button
          onClick={handleSave}
          disabled={saving}
          className="px-4 py-1.5 rounded-lg bg-primary text-white text-caption font-semibold disabled:opacity-50"
        >
          {saving ? "저장 중..." : "답변 저장"}
        </button>
      </div>
    </div>
  );
}

function PrayerList() {
  const { data: prayers, loading, error, refetch } = useFetch(() => getAdminPrayers(), [], []);
  const [page, setPage] = useState(1);

  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <BubbleLoader size="sm" />
      </div>
    );
  }
  if (error) {
    return (
      <div className="flex items-center gap-2">
        <p className="text-body-5 md:text-body-4 text-grey-5">
          기도/상담 목록을 불러오지 못했습니다.
        </p>
        <button onClick={refetch} className="text-body-5 text-primary underline">
          다시 시도
        </button>
      </div>
    );
  }
  if (prayers.length === 0) {
    return <p className="text-body-5 text-grey-5 py-4">등록된 기도/상담이 없습니다.</p>;
  }

  const pagedPrayers = prayers.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="flex flex-col gap-3">
      {pagedPrayers.map((item) => (
        <div key={item.id} className="border border-grey-2 rounded-xl p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="shrink-0 text-body-6 md:text-caption font-bold text-primary bg-primary/10 rounded-md px-1.5 md:px-2 py-0.5">
                {item.type}
              </span>
              {item.memberName && (
                <span className="truncate text-caption font-semibold text-grey-8">
                  <MemberNameLink memberId={item.memberId} name={item.memberName} />
                </span>
              )}
            </div>
            <span className="shrink-0 text-caption text-grey-5">{item.status}</span>
          </div>
          <p className="text-body-5 md:text-body-4 text-grey-9 mt-2">
            {item.title ?? item.content}
          </p>
          {item.title && <p className="text-body-5 text-grey-6 mt-1">{item.content}</p>}
          <AnswerForm
            id={item.id}
            initialValue={item.reply?.text ?? null}
            initialAuthor={item.reply?.author ?? null}
            initialMemberId={item.reply?.memberId}
            placeholder="답변을 입력하세요."
            onSave={async (id, text, author, memberId) => {
              if (memberId || item.reply?.memberId)
                await replyToPrayer(id, author, text, memberId ?? null);
              else await replyToPrayer(id, author, text);
              refetch();
            }}
          />
        </div>
      ))}
      <NumberedPagination
        total={prayers.length}
        perPage={PAGE_SIZE}
        current={page}
        onChange={setPage}
      />
    </div>
  );
}

function MemberInquiryList() {
  const {
    data: inquiries,
    loading,
    error,
    refetch,
  } = useFetch(() => getAdminMemberInquiries(), [], []);
  const [page, setPage] = useState(1);

  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <BubbleLoader size="sm" />
      </div>
    );
  }
  if (error) {
    return (
      <div className="flex items-center gap-2">
        <p className="text-body-5 md:text-body-4 text-grey-5">
          교인 문의 목록을 불러오지 못했습니다.
        </p>
        <button onClick={refetch} className="text-body-5 text-primary underline">
          다시 시도
        </button>
      </div>
    );
  }
  if (inquiries.length === 0) {
    return <p className="text-body-5 text-grey-5 py-4">등록된 문의가 없습니다.</p>;
  }

  const pagedInquiries = inquiries.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="flex flex-col gap-3">
      {pagedInquiries.map((item) => (
        <div key={item.id} className="border border-grey-2 rounded-xl p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="shrink-0 text-body-6 md:text-caption font-bold text-primary bg-primary/10 rounded-md px-1.5 md:px-2 py-0.5">
                문의
              </span>
              {item.memberName && (
                <span className="shrink-0 text-caption font-semibold text-grey-8">
                  <MemberNameLink memberId={item.memberId} name={item.memberName} />
                </span>
              )}
            </div>
            <span className="shrink-0 text-caption text-grey-5">{item.status}</span>
          </div>
          <p className="text-body-5 md:text-body-4 text-grey-9 mt-2">
            {item.title ?? item.content}
          </p>
          {item.title && <p className="text-body-5 text-grey-6 mt-1">{item.content}</p>}
          <AnswerForm
            id={item.id}
            initialValue={item.answer}
            initialAuthor={item.answerAuthor}
            initialMemberId={item.answerMemberId}
            placeholder="답변을 입력하세요."
            onSave={async (id, answer, author, memberId) => {
              if (memberId || item.answerMemberId)
                await answerMemberInquiry(id, author, answer, memberId ?? null);
              else await answerMemberInquiry(id, author, answer);
              refetch();
            }}
          />
        </div>
      ))}
      <NumberedPagination
        total={inquiries.length}
        perPage={PAGE_SIZE}
        current={page}
        onChange={setPage}
      />
    </div>
  );
}

export default function InquiriesManage() {
  const [tab, setTab] = useState("prayer");

  return (
    <div>
      <div className="flex items-center justify-between mb-4 md:mb-6">
        <h1 className="text-sub-tit-4 md:text-headline-5 font-bold text-grey-11">
          기도 / 상담 / 문의 답변 관리
        </h1>
      </div>

      <div className="flex gap-2 mb-5 overflow-x-auto">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`shrink-0 whitespace-nowrap px-3 py-1.5 md:px-4 md:py-2 rounded-full text-body-5 font-semibold transition-colors ${
              tab === t.key ? "bg-primary text-white" : "border border-grey-3 text-grey-7 bg-white"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-grey-2 p-6">
        {tab === "prayer" ? <PrayerList /> : <MemberInquiryList />}
      </div>
    </div>
  );
}
