import { useState, useEffect, useRef } from "react";
import { useSearchParams } from "react-router";
import { useChurch } from "@/contexts/ChurchContext";
import { useFetch } from "@/hooks/useFetch";
import {
  createJuboIssue,
  publishJubo,
  getJuboDraft,
  getJuboSettings,
  saveJuboDraft,
  getJuboIssuesAdmin,
  getJuboDetailForAdmin,
  updateJuboMeta,
  updateJuboSection,
  deleteJuboIssue,
} from "@/services/juboService";
import { saveJuboDraftLocal, clearJuboDraftLocal } from "@/utils/juboDraftStorage";
import WorshipSectionEditor from "@/components/admin/jubo/WorshipSectionEditor";
import VolunteerSectionEditor from "@/components/admin/jubo/VolunteerSectionEditor";
import OfferingSectionEditor from "@/components/admin/jubo/OfferingSectionEditor";
import SupportSectionEditor from "@/components/admin/jubo/SupportSectionEditor";
import DistrictSectionEditor from "@/components/admin/jubo/DistrictSectionEditor";
import MinistersSectionEditor from "@/components/admin/jubo/MinistersSectionEditor";
import CoverSectionEditor from "@/components/admin/jubo/CoverSectionEditor";
import NewsSectionEditor from "@/components/admin/jubo/NewsSectionEditor";
import PrayerTopicsSectionEditor from "@/components/admin/jubo/PrayerTopicsSectionEditor";
import SermonNoteSectionEditor from "@/components/admin/jubo/SermonNoteSectionEditor";
import BubbleLoader from "@/components/common/BubbleLoader";
import NumberedPagination from "@/components/common/NumberedPagination";
import { useToast } from "@/contexts/ToastContext";
import { useLeaveGuard } from "@/hooks/useLeaveGuard";
import LeaveConfirmModal from "@/components/admin/LeaveConfirmModal";
import DatePicker from "@/components/ui/DatePicker";

const AUTO_SAVE_INTERVAL_SEC = 5 * 60;

function SectionCard({ title, children }) {
  return (
    <div className="bg-white rounded-2xl border border-grey-2 p-6">
      <h2 className="text-sub-tit-5 md:text-sub-tit-3 font-bold text-grey-10 mb-5">{title}</h2>
      {children}
    </div>
  );
}

function StatusBadge({ published, current }) {
  const label = current ? "현재 발행중" : published ? "발행됨" : "작성중";
  const colorCls = current
    ? "bg-blue-1 text-primary"
    : published
      ? "bg-[#e0f5eb] text-[#008848]"
      : "bg-bluegrey-1 text-grey-7";
  return (
    <span
      className={`inline-flex whitespace-nowrap px-2 py-0.5 rounded-md text-body-6 md:text-body-5 font-semibold ${colorCls}`}
    >
      {label}
    </span>
  );
}

const ISSUE_PAGE_SIZE = 10;

/** 주보 목록(표) — 클릭하면 그 호를 수정 화면으로 연다. 발행본 중 가장 최신 호(목록은
 * 최신순이라 맨 처음 만나는 발행본)가 지금 공개 화면에 떠 있는 "현재 발행된 주보"다 —
 * 별도 조회 박스 없이 이 목록 안에서 바로 표시한다. */
function IssueListTable({ issues, loading, onOpenIssue, onDeleteIssue, deletingIssueId }) {
  const currentIssueId = issues.find((issue) => issue.published)?.id;
  const [page, setPage] = useState(1);
  const pagedIssues = issues.slice((page - 1) * ISSUE_PAGE_SIZE, page * ISSUE_PAGE_SIZE);
  return (
    <div>
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-sub-tit-5 md:text-sub-tit-3 font-bold text-grey-10">주보 목록</h2>
      </div>
      {loading ? (
        <div className="bg-white rounded-2xl border border-grey-2 flex justify-center py-16">
          <BubbleLoader size="sm" />
        </div>
      ) : issues.length === 0 ? (
        <div className="bg-white rounded-2xl border border-grey-2 py-16 text-center text-grey-5 text-body-5 md:text-body-3">
          작성된 주보가 없습니다.
        </div>
      ) : (
        <>
          {/* 모바일: 카드 목록 */}
          <div className="md:hidden flex flex-col gap-2.5" data-testid="jubo-mobile-cards">
            {pagedIssues.map((issue) => (
              <div key={issue.id} className="bg-white rounded-xl border border-grey-2 p-4">
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="flex-1 min-w-0 truncate text-body-5 font-semibold text-grey-10">
                    {issue.issueNo}
                  </span>
                  <StatusBadge published={issue.published} current={issue.id === currentIssueId} />
                </div>
                <div className="text-body-6 text-grey-5 mb-3">{issue.juboDate}</div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => onOpenIssue(issue)}
                    className="flex-1 px-3 py-1.5 rounded-lg border border-grey-3 text-body-5 text-grey-7 hover:border-primary hover:text-primary transition-colors"
                  >
                    수정
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteIssue(issue)}
                    disabled={deletingIssueId === issue.id}
                    className="flex-1 px-3 py-1.5 rounded-lg border border-red-300 text-body-5 text-red-500 hover:bg-red-50 disabled:opacity-50 transition-colors"
                  >
                    {deletingIssueId === issue.id ? "삭제 중..." : "삭제"}
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* 데스크톱: 표 */}
          <div
            className="hidden md:block bg-white rounded-2xl border border-grey-2 overflow-hidden"
            data-testid="jubo-desktop-table"
          >
            <div className="overflow-x-auto">
              <table className="w-full border-collapse min-w-[var(--size-500)]">
                <thead>
                  <tr className="text-body-5 font-semibold text-grey-7 bg-grey-1 border-b border-grey-2">
                    <th className="text-left px-4 py-3">호수</th>
                    <th className="text-left px-4 py-3">날짜</th>
                    <th className="text-center px-4 py-3 w-32">상태</th>
                    <th className="text-center px-4 py-3 w-36">관리</th>
                  </tr>
                </thead>
                <tbody>
                  {pagedIssues.map((issue, i) => (
                    <tr
                      key={issue.id}
                      onClick={() => onOpenIssue(issue)}
                      className={`cursor-pointer hover:bg-grey-1 transition-colors ${i < pagedIssues.length - 1 ? "border-b border-grey-2" : ""}`}
                    >
                      <td className="text-body-5 md:text-body-4 font-semibold text-grey-10 px-4 py-3.5">
                        {issue.issueNo}
                      </td>
                      <td className="text-body-5 text-grey-6 px-4 py-3.5">{issue.juboDate}</td>
                      <td className="text-center px-4 py-3.5">
                        <StatusBadge
                          published={issue.published}
                          current={issue.id === currentIssueId}
                        />
                      </td>
                      <td className="text-center px-4 py-3.5">
                        <div className="flex items-center justify-center gap-2 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onOpenIssue(issue);
                            }}
                            className="px-2.5 py-1 rounded-lg border border-grey-3 text-body-5 text-grey-7 hover:border-primary hover:text-primary transition-colors"
                          >
                            수정
                          </button>
                          {/* 발행 여부와 무관하게 호를 완전히 삭제할 수 있다 — 발행된 호는
                              onDeleteIssue(handleDeleteIssueRow)가 더 강한 경고 문구를 띄운다. */}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteIssue(issue);
                            }}
                            disabled={deletingIssueId === issue.id}
                            className="px-2.5 py-1 rounded-lg border border-red-300 text-body-5 text-red-500 hover:bg-red-50 disabled:opacity-50 transition-colors"
                          >
                            {deletingIssueId === issue.id ? "삭제 중..." : "삭제"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <NumberedPagination
            total={issues.length}
            perPage={ISSUE_PAGE_SIZE}
            current={page}
            onChange={setPage}
          />
        </>
      )}
    </div>
  );
}

export default function JuboManage() {
  const { church } = useChurch();
  const [searchParams, setSearchParams] = useSearchParams();

  // 미발행 초안이 있으면 새로고침 후에도 같은 juboId로 편집을 이어간다 — 작성 폼을
  // 처음부터 다시 보여주지 않는다.
  const { data: draft, loading: draftLoading } = useFetch(
    () => getJuboDraft(),
    [church.id],
    undefined,
  );
  const { data: defaultVersion } = useFetch(() => getJuboSettings(), [church.id], null);

  // 주보 목록(발행/초안 전체) — juboId가 없을 때(= 편집 화면이 아닐 때) 기본으로 보여준다.
  const {
    data: issues,
    loading: issuesLoading,
    refetch: refetchIssues,
  } = useFetch(() => getJuboIssuesAdmin(), [church.id], []);

  const [juboId, setJuboId] = useState(null);
  const [issueNo, setIssueNo] = useState("");
  const [juboDate, setJuboDate] = useState("");
  const [version, setVersion] = useState("v1");
  const [coverImageUrl, setCoverImageUrl] = useState(null);
  const [creating, setCreating] = useState(false);
  // juboId가 null일 때 "새 주보 발행" 폼을 보여줄지(목록 대신) 여부.
  const [creatingNew, setCreatingNew] = useState(false);

  const [publishing, setPublishing] = useState(false);
  const [published, setPublished] = useState(false);

  const [draftSaving, setDraftSaving] = useState(false);
  const [secondsUntilAutoSave, setSecondsUntilAutoSave] = useState(AUTO_SAVE_INTERVAL_SEC);

  // 목록에서 골라 연 "이미 발행된" 호 — 섹션 프리필용 원본 데이터와, 저장 방식을
  // 가르는 기준(발행 전 초안은 임시저장/완료, 발행된 호는 바로 반영되는 저장 하나)으로 쓴다.
  const [openedIssue, setOpenedIssue] = useState(null); // { id, sections, published } | null
  const [savingEdits, setSavingEdits] = useState(false);
  const [issueOpening, setIssueOpening] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deletingIssueId, setDeletingIssueId] = useState(null);
  const isReeditingPublished = openedIssue?.id === juboId && openedIssue?.published;

  const sectionRefs = useRef({});
  const pushToast = useToast();
  // 섹션 10개가 각자 직전 발행본을 조회하는데, 하나가 실패하면 보통 전부 같이
  // 실패한다 — 섹션마다 안내를 반복해서 띄우는 대신 처음 한 번만 알린다.
  const prefillErrorShownRef = useRef(false);
  function handlePrefillError() {
    if (prefillErrorShownRef.current) return;
    prefillErrorShownRef.current = true;
    pushToast("직전 발행본을 불러오지 못했습니다. 다시 시도해 주세요.", "error");
  }

  // 초안 자동 복원은 처음 한 번만 — draftResumedRef가 없으면, 취소로 juboId를 다시
  // null로 돌려도 draft 응답 자체는 그대로 남아있어 이 effect가 곧장 다시 열어버려
  // "취소를 눌러도 아무 반응이 없는 것처럼" 보였다.
  const draftResumedRef = useRef(false);
  useEffect(() => {
    if (draft && juboId === null && !draftResumedRef.current) {
      draftResumedRef.current = true;
      setJuboId(draft.id);
      setIssueNo(draft.issueNo);
      setJuboDate(draft.juboDate);
      setVersion(draft.juboTemplateVersion ?? "");
      setCoverImageUrl(draft.coverImageUrl ?? null);
      setSearchParams({ view: "edit" });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft, juboId]);

  // 편집 화면(작성 폼 포함)에 들어올 때 history에 쌓은 "view=edit" 항목이 뒤로가기로
  // 빠지면(= 주소창의 view가 더는 edit가 아닌데 화면은 아직 편집 중이면) 브라우저가
  // 이 페이지를 완전히 떠나버리기 전에 먼저 목록 화면으로 되돌린다 — 그래야 수정 중
  // 뒤로가기가 (이전에 쓰던 다른 메뉴가 아니라) 스마트 주보 관리 목록으로 돌아간다.
  useEffect(() => {
    const isEditingView = juboId !== null || creatingNew;
    if (isEditingView && searchParams.get("view") !== "edit") {
      setJuboId(null);
      setIssueNo("");
      setJuboDate("");
      setPublished(false);
      setCreatingNew(false);
      setOpenedIssue(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  // 취소/삭제 등으로 목록 상태(juboId===null && !creatingNew)로 돌아오면 view=edit
  // 파라미터를 지운다 — 이 effect로 한 틱 늦춰야 한다. handleCancelDraft 안에서 이 호출을
  // isDirty를 끄는 setState들과 같은 배치로 동기 호출하면, useLeaveGuard의 useBlocker가
  // 아직 지난 렌더의 isDirty=true 클로저를 들고 있는 채로 이 네비게이션 자체를 가로막아
  // LeaveConfirmModal이 중복으로 뜬다(사용자가 이미 취소 확인을 했는데도).
  useEffect(() => {
    const isEditingView = juboId !== null || creatingNew;
    if (!isEditingView && searchParams.get("view") === "edit") {
      setSearchParams({}, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [juboId, creatingNew]);

  // 지금 편집 중인 호가 그 초안 조회 응답과 같을 때만(이어서 편집하기), 또는 목록에서
  // 직접 연 호일 때만 섹션 본문을 각 에디터에 넘긴다 — "새 주보 발행"으로 막 만든
  // 호(juboId가 draft.id와도, openedIssue.id와도 다름)는 아직 저장한 섹션이 없으니
  // 각 에디터가 기존처럼 직전 발행본에서 시작 템플릿을 가져오게 둔다.
  const initialSections =
    draft && draft.id === juboId
      ? draft.sections
      : openedIssue?.id === juboId
        ? openedIssue.sections
        : null;

  // 교회 기본 버전은 "새 호 작성" 폼의 초깃값으로만 쓴다 — juboId가 이미 정해졌다면
  // (초안 복원 또는 생성 완료) 그 호의 버전이 우선이므로, 이 응답이 늦게 와도 덮어쓰지 않는다.
  useEffect(() => {
    if (defaultVersion && juboId === null) setVersion(defaultVersion);
  }, [defaultVersion, juboId]);

  async function handleCreate(e) {
    e.preventDefault();
    if (!issueNo.trim() || !juboDate) return;
    setCreating(true);
    try {
      const created = await createJuboIssue(church.id, {
        issueNo: issueNo.trim(),
        juboDate,
        juboTemplateVersion: version || undefined,
      });
      setJuboId(created.id);
      setCoverImageUrl(created.coverImageUrl ?? null);
      setPublished(false);
      setOpenedIssue(null);
      setCreatingNew(false);
    } catch (err) {
      console.error("[JuboManage] 주보 생성 실패:", err);
      pushToast("주보 생성에 실패했습니다. 다시 시도해 주세요.", "error");
    } finally {
      setCreating(false);
    }
  }

  function handleCancelDraft() {
    clearJuboDraftLocal(juboId);
    setJuboId(null);
    setIssueNo("");
    setJuboDate("");
    setPublished(false);
    setCreatingNew(false);
    setOpenedIssue(null);
    refetchIssues();
  }

  // 작성 중(미발행)인 호 자체를 영구 삭제한다 — 백엔드가 이미 발행된 호는 409(JB003)로
  // 거부하므로 isReeditingPublished일 때는 버튼 자체를 숨긴다.
  async function handleDeleteDraft() {
    if (
      !window.confirm(
        "이 주보를 완전히 삭제하시겠습니까? 작성한 내용이 모두 사라지고 되돌릴 수 없습니다.",
      )
    )
      return;
    setDeleting(true);
    try {
      await deleteJuboIssue(juboId);
      clearJuboDraftLocal(juboId);
      setJuboId(null);
      setIssueNo("");
      setJuboDate("");
      setPublished(false);
      setCreatingNew(false);
      setOpenedIssue(null);
      pushToast("삭제되었습니다");
      refetchIssues();
    } catch (err) {
      console.error("[JuboManage] 주보 삭제 실패:", err);
      pushToast("삭제에 실패했습니다. 다시 시도해 주세요.", "error");
    } finally {
      setDeleting(false);
    }
  }

  // 목록(표)에서 바로 삭제 — 편집 화면을 열지 않고 해당 호만 지운다. 발행된 호(이미
  // 공개 사이트에 노출된 적 있음)도 삭제할 수 있으므로, 그 경우엔 더 강한 경고 문구를
  // 보여준다 — 특히 "현재 발행중"인 호를 지우면 공개 화면에 당장 뜨는 주보가 없어진다.
  async function handleDeleteIssueRow(issue) {
    const currentIssueId = issues.find((i) => i.published)?.id;
    const warning =
      issue.id === currentIssueId
        ? `"${issue.issueNo}"는 지금 공개 사이트에 노출 중인 주보입니다. 삭제하면 당장 공개 화면에서 사라지고(연결된 설교가 있으면 연결만 해제됩니다), 되돌릴 수 없습니다. 정말 삭제하시겠습니까?`
        : issue.published
          ? `"${issue.issueNo}" 주보는 이미 발행된 적이 있습니다. 완전히 삭제하면(연결된 설교가 있으면 연결만 해제됩니다) 되돌릴 수 없습니다. 삭제하시겠습니까?`
          : `"${issue.issueNo}" 주보를 완전히 삭제하시겠습니까? 작성한 내용이 모두 사라지고 되돌릴 수 없습니다.`;
    if (!window.confirm(warning)) return;
    setDeletingIssueId(issue.id);
    try {
      await deleteJuboIssue(issue.id);
      clearJuboDraftLocal(issue.id);
      pushToast("삭제되었습니다");
      refetchIssues();
    } catch (err) {
      console.error("[JuboManage] 주보 삭제 실패:", err);
      pushToast("삭제에 실패했습니다. 다시 시도해 주세요.", "error");
    } finally {
      setDeletingIssueId(null);
    }
  }

  // 목록에서 호를 골라 연다 — 발행/초안 여부와 무관하게 전체 섹션을 그대로 불러와
  // 프리필한다(발행된 호도 수정 화면이 똑같이 뜨되, 저장 버튼 동작만 달라진다).
  async function handleOpenIssue(issue) {
    setIssueOpening(true);
    try {
      const detail = await getJuboDetailForAdmin(issue.id);
      setOpenedIssue({ id: detail.id, sections: detail.sections, published: issue.published });
      setJuboId(detail.id);
      setIssueNo(detail.issueNo);
      setJuboDate(detail.juboDate);
      setVersion(detail.juboTemplateVersion ?? "");
      setCoverImageUrl(detail.coverImageUrl ?? null);
      // isDirty는 juboId !== null && !published로만 판단한다(섹션 10개 각각의 실제
      // 입력 변경까지 추적하진 않음) — 발행 전 초안은 "아직 완료 안 한 미완성 작업"이라
      // published=false로 계속 경고해야 맞지만, 이미 발행된 호는 데이터가 서버에 이미
      // 안전하게 저장돼 있으므로 열어보기만 하고 아무것도 안 고쳤는데 나가려 할 때까지
      // "저장 안 한 변경사항" 경고가 뜨면 안 된다 — 연 시점의 실제 발행 여부를 그대로 쓴다.
      setPublished(issue.published);
      setSearchParams({ view: "edit" });
    } catch (err) {
      console.error("[JuboManage] 주보 상세 조회 실패:", err);
      pushToast("주보 정보를 불러오지 못했습니다. 다시 시도해 주세요.", "error");
    } finally {
      setIssueOpening(false);
    }
  }

  async function handlePublish() {
    if (!window.confirm("주보를 발행하시겠습니까? 발행 즉시 공개 화면에 반영됩니다.")) return;
    setPublishing(true);
    try {
      await publishJubo(church.id, juboId);
      clearJuboDraftLocal(juboId);
      setPublished(true);
      refetchIssues();
    } catch (err) {
      console.error("[JuboManage] 주보 발행 실패:", err);
      pushToast("발행에 실패했습니다. 다시 시도해 주세요.", "error");
    } finally {
      setPublishing(false);
    }
  }

  // 각 섹션 에디터가 ref로 노출하는 getDraft()를 모아 지금 화면에 입력된 섹션 전체를
  // 하나의 맵으로 합친다 — 임시저장(초안)과 발행된 호 수정 저장이 공유한다.
  function collectSectionDrafts() {
    return Object.values(sectionRefs.current).reduce(
      (acc, sectionRef) => (sectionRef?.getDraft ? { ...acc, ...sectionRef.getDraft() } : acc),
      {},
    );
  }

  // 이미 발행된 호를 다시 열어 고친 경우 — saveJuboDraft(임시저장 엔드포인트)는 발행된
  // 호를 400으로 거부하므로, 메타는 PATCH로, 섹션은 upsertSection으로 각각 저장한다.
  // 발행 자체는 이미 끝난 상태라 별도 "완료" 단계가 없다.
  async function handleSaveEdits() {
    setSavingEdits(true);
    try {
      await updateJuboMeta(juboId, {
        issueNo,
        juboDate,
        coverImageUrl,
        juboTemplateVersion: version || undefined,
      });
      const sections = collectSectionDrafts();
      await Promise.all(
        Object.entries(sections).map(([type, content]) =>
          updateJuboSection(church.id, juboId, type, content),
        ),
      );
      setPublished(true);
      pushToast("저장되었습니다");
      refetchIssues();
    } catch (err) {
      console.error("[JuboManage] 주보 수정 저장 실패:", err);
      pushToast("저장에 실패했습니다. 다시 시도해 주세요.", "error");
    } finally {
      setSavingEdits(false);
    }
  }

  // 섹션별 "저장"과는 별개로, 전체 호를 한 번에 임시저장한다(자소서 사이트의 우측 하단
  // 고정 임시저장 버튼과 같은 패턴) — 각 섹션 에디터의 getDraft()로 지금 화면에 입력된
  // 값을 모아 트랜잭션 하나로 보내고, 네트워크 성공 여부와 무관하게 로컬에도 백업한다.
  // 이미 발행된 호는 백엔드 임시저장 엔드포인트가 받아주지 않으므로(JuboService.saveDraft
  // 가 isPublished()면 400) 이 기기 백업만 하고 서버 호출은 건너뛴다 — "저장" 버튼을
  // 누르기 전까지 입력 중인 내용이 새로고침/탭 닫힘으로 사라지지 않게만 해 준다.
  async function handleSaveDraft() {
    setDraftSaving(true);
    const sections = collectSectionDrafts();
    const payload = {
      issueNo,
      juboDate,
      coverImageUrl,
      juboTemplateVersion: version || undefined,
      sections,
    };
    saveJuboDraftLocal(juboId, payload);
    if (isReeditingPublished) {
      setDraftSaving(false);
      setSecondsUntilAutoSave(AUTO_SAVE_INTERVAL_SEC);
      // 서버에는 전혀 반영되지 않는데 일반 임시저장과 같은 문구("임시저장 완료")를
      // 쓰면 저장된 것으로 착각하기 쉽다 — 공개 화면에 반영하려면 "저장"을 눌러야
      // 한다는 걸 토스트에서도 명확히 알린다.
      pushToast("임시 저장되었습니다. 사이트에 공개하려면 '저장' 버튼을 눌러주세요");
      return;
    }
    try {
      await saveJuboDraft(church.id, juboId, payload);
      pushToast("임시저장 완료");
    } catch (err) {
      console.error("[JuboManage] 임시저장 실패:", err);
      pushToast("임시저장 실패 — 이 기기에는 백업해 두었습니다", "error");
    } finally {
      setDraftSaving(false);
      setSecondsUntilAutoSave(AUTO_SAVE_INTERVAL_SEC);
    }
  }

  // 5분마다 임시저장 버튼을 자동으로 누른 것처럼 동작한다 — ref에 최신 handleSaveDraft를
  // 담아두고 그걸 호출해서, setInterval을 매 렌더 다시 걸지 않아도 항상 최신 입력값으로 저장된다.
  // 1초 틱으로 카운트다운하다가 0에 도달하면 저장하고 다시 5분으로 리셋한다(= 다음 자동저장까지 표시).
  const handleSaveDraftRef = useRef(handleSaveDraft);
  useEffect(() => {
    handleSaveDraftRef.current = handleSaveDraft;
  });

  useEffect(() => {
    // 발행 전 초안이든, 이미 발행된 호를 다시 여는 중이든 똑같이 5분마다 이 기기에
    // 백업한다(발행된 호는 handleSaveDraft가 서버 호출 없이 로컬 백업만 한다).
    if (!juboId) return;
    const tick = setInterval(() => {
      setSecondsUntilAutoSave((prev) => {
        if (prev <= 1) {
          handleSaveDraftRef.current();
          return AUTO_SAVE_INTERVAL_SEC;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(tick);
  }, [juboId]);

  const autoSaveLabel = `${String(Math.floor(secondsUntilAutoSave / 60)).padStart(2, "0")}:${String(
    secondsUntilAutoSave % 60,
  ).padStart(2, "0")}`;

  // 섹션 에디터 10개가 각자 입력값을 들고 있어 필드 단위로 dirty를 추적하지 않는다 —
  // 작성 중인 호(발행 전)는 통째로 "저장이 필요한 화면"으로 본다(5분 자동저장이 있어도
  // 그 사이 입력은 페이지를 벗어나면 잃을 수 있다).
  const isDirty = juboId !== null && !published;
  const leaveGuardModal = useLeaveGuard(isDirty);
  const [confirmingCancel, setConfirmingCancel] = useState(false);

  return (
    <div>
      {leaveGuardModal}
      {confirmingCancel && (
        <LeaveConfirmModal
          onStay={() => setConfirmingCancel(false)}
          onLeave={() => {
            setConfirmingCancel(false);
            handleCancelDraft();
          }}
        />
      )}
      <div className="flex items-center justify-between mb-4 md:mb-6">
        <h1 className="text-sub-tit-4 md:text-headline-5 font-bold text-grey-11">
          스마트 주보 관리
        </h1>
        {juboId === null && !creatingNew && !issueOpening && (
          <button
            type="button"
            onClick={() => {
              setCreatingNew(true);
              setSearchParams({ view: "edit" });
            }}
            className="px-3.5 py-2 md:px-5 md:py-2.5 rounded-xl bg-primary text-white text-body-5 md:text-body-4 font-semibold transition-colors"
          >
            새 주보 발행
          </button>
        )}
      </div>

      {draftLoading ? (
        <div className="flex justify-center py-10">
          <BubbleLoader size="sm" />
        </div>
      ) : juboId === null && issueOpening ? (
        <div className="flex justify-center py-10">
          <BubbleLoader size="sm" />
        </div>
      ) : juboId === null && !creatingNew ? (
        <IssueListTable
          issues={issues}
          loading={issuesLoading}
          onOpenIssue={handleOpenIssue}
          onDeleteIssue={handleDeleteIssueRow}
          deletingIssueId={deletingIssueId}
        />
      ) : !juboId ? (
        <div className="bg-white rounded-2xl border border-grey-2 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sub-tit-5 font-bold text-grey-10">새 주보 작성</h2>
            <button
              type="button"
              onClick={() => setCreatingNew(false)}
              className="text-body-5 text-grey-5 hover:text-grey-8 transition-colors"
            >
              ← 목록으로
            </button>
          </div>
          <form onSubmit={handleCreate} className="flex flex-col lg:flex-row lg:items-end gap-3">
            <div className="w-full lg:w-auto">
              <label className="block text-caption text-grey-6 mb-1" htmlFor="jubo-issue-no">
                호수
              </label>
              <input
                id="jubo-issue-no"
                className="w-full lg:w-auto border border-grey-3 rounded-xl px-4 py-2.5 text-body-5 md:text-body-4"
                placeholder="예: 제10-8"
                value={issueNo}
                onChange={(e) => setIssueNo(e.target.value)}
              />
            </div>
            <div className="w-full lg:w-auto">
              <label className="block text-caption text-grey-6 mb-1" htmlFor="jubo-date">
                날짜
              </label>
              <DatePicker
                id="jubo-date"
                wrapperClassName="w-full lg:w-auto"
                className="w-full lg:w-auto border border-grey-3 rounded-xl px-4 py-2.5 text-body-5 md:text-body-4 focus:outline-none focus:border-primary transition-colors"
                value={juboDate}
                onChange={(e) => setJuboDate(e.target.value)}
              />
            </div>
            <div className="w-full lg:w-auto">
              <label className="block text-caption text-grey-6 mb-1" htmlFor="jubo-version">
                템플릿 버전
              </label>
              <select
                id="jubo-version"
                className="w-full lg:w-auto border border-grey-3 rounded-xl px-4 py-2.5 text-body-5 md:text-body-4"
                value={version}
                onChange={(e) => setVersion(e.target.value)}
              >
                <option value="v1">4페이지 (v1)</option>
                <option value="v2">8페이지 (v2)</option>
              </select>
            </div>
            <button
              type="submit"
              disabled={creating}
              className="w-full lg:w-auto px-6 py-2.5 rounded-xl bg-primary text-white text-body-5 md:text-body-4 font-semibold disabled:opacity-50 transition-colors"
            >
              {creating ? "생성 중..." : "작성 시작"}
            </button>
          </form>
        </div>
      ) : (
        <>
          {isReeditingPublished && (
            <div className="flex items-center gap-2 bg-white rounded-2xl border border-grey-2 p-4 mb-5">
              <StatusBadge published />
              <span className="text-body-5 text-grey-7">
                이미 발행된 주보를 수정하는 중입니다. 저장하면 공개 화면에 바로 반영됩니다.
              </span>
            </div>
          )}
          <div className="grid gap-5 pb-20">
            <SectionCard title="표지">
              <CoverSectionEditor
                churchId={church.id}
                juboId={juboId}
                onPrefillError={handlePrefillError}
                initialSections={initialSections}
                ref={(el) => {
                  sectionRefs.current.cover = el;
                }}
              />
            </SectionCard>
            <SectionCard title="예배">
              <WorshipSectionEditor
                churchId={church.id}
                juboId={juboId}
                onPrefillError={handlePrefillError}
                initialSections={initialSections}
                ref={(el) => {
                  sectionRefs.current.worship = el;
                }}
              />
            </SectionCard>
            <SectionCard title="소식">
              <NewsSectionEditor
                churchId={church.id}
                juboId={juboId}
                onPrefillError={handlePrefillError}
                initialSections={initialSections}
                ref={(el) => {
                  sectionRefs.current.news = el;
                }}
              />
            </SectionCard>
            <SectionCard title="봉사">
              <VolunteerSectionEditor
                churchId={church.id}
                juboId={juboId}
                onPrefillError={handlePrefillError}
                initialSections={initialSections}
                ref={(el) => {
                  sectionRefs.current.volunteer = el;
                }}
              />
            </SectionCard>
            <SectionCard title="예물">
              <OfferingSectionEditor
                churchId={church.id}
                juboId={juboId}
                onPrefillError={handlePrefillError}
                initialSections={initialSections}
                ref={(el) => {
                  sectionRefs.current.offering = el;
                }}
              />
            </SectionCard>
            <SectionCard title="후원">
              <SupportSectionEditor
                churchId={church.id}
                juboId={juboId}
                onPrefillError={handlePrefillError}
                initialSections={initialSections}
                ref={(el) => {
                  sectionRefs.current.support = el;
                }}
              />
            </SectionCard>
            <SectionCard title="구역">
              <DistrictSectionEditor
                churchId={church.id}
                juboId={juboId}
                onPrefillError={handlePrefillError}
                initialSections={initialSections}
                ref={(el) => {
                  sectionRefs.current.district = el;
                }}
              />
            </SectionCard>
            <SectionCard title="섬기는 분들">
              <MinistersSectionEditor
                churchId={church.id}
                juboId={juboId}
                onPrefillError={handlePrefillError}
                initialSections={initialSections}
                ref={(el) => {
                  sectionRefs.current.ministers = el;
                }}
              />
            </SectionCard>
            <SectionCard title="말씀">
              <SermonNoteSectionEditor
                churchId={church.id}
                juboId={juboId}
                onPrefillError={handlePrefillError}
                initialSections={initialSections}
                ref={(el) => {
                  sectionRefs.current.sermonNote = el;
                }}
              />
            </SectionCard>
            <SectionCard title="기도제목">
              <PrayerTopicsSectionEditor
                churchId={church.id}
                juboId={juboId}
                onPrefillError={handlePrefillError}
                initialSections={initialSections}
                ref={(el) => {
                  sectionRefs.current.prayerTopics = el;
                }}
              />
            </SectionCard>
          </div>

          {/* 액션 바 — AdminLayout의 <main>이 overflow-x-hidden 때문에 자체 스크롤
              컨테이너로 계산되어(overflow-y가 auto로 같이 바뀜) 그 안에서는
              position:sticky가 뷰포트가 아니라 <main> 기준으로 묶여 사실상 안 붙는다.
              화면 하단에 고정되는 다른 관리자 화면들(SectionEditorLayout, Settings)과
              같은 fixed 패턴을 쓴다. */}
          <div
            data-testid="jubo-action-bar"
            className="fixed bottom-0 left-0 md:left-[var(--size-220)] right-0 z-40 bg-white border-t border-grey-2 shadow-[var(--shadow-sticky-top-md)]"
          >
            <div className="flex items-center justify-between gap-3 px-4 md:px-8 py-3">
              {!isReeditingPublished ? (
                <button
                  type="button"
                  onClick={handleDeleteDraft}
                  disabled={deleting}
                  className="px-3.5 py-2 md:px-5 md:py-2.5 rounded-xl border border-red-300 text-red-500 text-body-5 md:text-body-4 font-semibold hover:bg-red-50 disabled:opacity-50 transition-colors"
                >
                  {deleting ? "삭제 중..." : "삭제"}
                </button>
              ) : (
                <span />
              )}
              <div className="flex items-center gap-3">
                <button
                  onClick={() => (isDirty ? setConfirmingCancel(true) : handleCancelDraft())}
                  className="px-3.5 py-2 md:px-5 md:py-2.5 rounded-xl border border-grey-3 text-grey-7 text-body-5 md:text-body-4 font-semibold hover:border-grey-5 transition-colors"
                  type="button"
                >
                  취소
                </button>
                <div className="flex items-center gap-2 rounded-xl border border-grey-3 px-4 py-2.5">
                  <button
                    type="button"
                    onClick={handleSaveDraft}
                    disabled={draftSaving}
                    className="text-body-5 md:text-body-4 font-semibold text-grey-9 disabled:opacity-60 transition-colors"
                  >
                    {draftSaving ? "저장 중..." : "임시저장"}
                  </button>
                  <span className="text-grey-3">|</span>
                  <span className="text-body-5 md:text-body-4 text-grey-5 tabular-nums">
                    {autoSaveLabel}
                  </span>
                </div>
                {isReeditingPublished ? (
                  <button
                    type="button"
                    onClick={handleSaveEdits}
                    disabled={savingEdits}
                    className="px-8 py-2.5 rounded-xl bg-primary text-white text-body-5 md:text-body-4 font-bold disabled:opacity-50 transition-colors"
                  >
                    {savingEdits ? "저장 중..." : "저장"}
                  </button>
                ) : (
                  <button
                    onClick={handlePublish}
                    disabled={publishing || published}
                    className="px-8 py-2.5 rounded-xl bg-primary text-white text-body-5 md:text-body-4 font-bold disabled:opacity-50 transition-colors"
                  >
                    {published ? "완료됨" : publishing ? "처리 중..." : "완료"}
                  </button>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
