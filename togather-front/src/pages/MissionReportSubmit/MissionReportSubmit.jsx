import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import { useChurch } from "@/contexts/ChurchContext";
import { useToast } from "@/contexts/ToastContext";
import { useFetch } from "@/hooks/useFetch";
import { getMissionReportInvite, submitMissionReport } from "@/services/missionReportService";

const inputCls =
  "w-full px-4 py-3 border border-bluegrey-3 rounded-xl text-body-3 text-grey-10 placeholder:text-grey-5 focus:border-blue-7 outline-none transition-all";

const MAX_IMAGES = 10;

export default function MissionReportSubmit() {
  const { church } = useChurch();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") ?? "";

  const { data: invite, loading } = useFetch(
    () => (token ? getMissionReportInvite(church.id, token) : Promise.resolve(null)),
    [church.id, token],
    null,
  );

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [images, setImages] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const pushToast = useToast();
  const fileInputRef = useRef(null);

  function handleAddImages(e) {
    const files = Array.from(e.target.files ?? []);
    setImages((prev) => prev.concat(files).slice(0, MAX_IMAGES));
    e.target.value = "";
  }

  function handleRemoveImage(index) {
    setImages((prev) => prev.filter((_, i) => i !== index));
  }

  // 미리보기 URL은 images가 바뀔 때만 새로 만들고, 더 이상 쓰지 않으면 해제한다
  // (렌더마다 새로 만들면 blob URL이 계속 누적된다).
  const imagePreviews = useMemo(() => images.map((file) => URL.createObjectURL(file)), [images]);
  useEffect(() => {
    return () => imagePreviews.forEach((url) => URL.revokeObjectURL(url));
  }, [imagePreviews]);

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await submitMissionReport(church.id, token, { title, content, images });
      setSubmitted(true);
    } catch (err) {
      console.error("[MissionReportSubmit] 제출 실패:", err);
      pushToast("제출에 실패했습니다. 다시 시도해 주세요.", "error");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-6 py-16">
      <div className="w-full max-w-md">
        {loading ? null : !invite ? (
          <div className="text-center">
            <h1 className="text-headline-5 font-bold text-grey-11 mb-2">
              유효하지 않은 링크입니다
            </h1>
            <p className="text-body-3 text-grey-6">
              이미 사용되었거나 만료된 제출 링크입니다. 관리자에게 새 링크 발급을 요청해 주세요.
            </p>
          </div>
        ) : submitted ? (
          <div className="text-center">
            <h1 className="text-headline-5 font-bold text-grey-11 mb-2">제출 완료</h1>
            <p className="text-body-3 text-grey-6">
              보내주신 사역 보고는 관리자 승인 후 선교지 소식에 게시됩니다.
            </p>
          </div>
        ) : (
          <>
            <div className="mb-8">
              <h1 className="text-headline-5 font-bold text-grey-11 mb-2">선교 보고 작성</h1>
              <p className="text-body-3 text-grey-6">
                {invite.missionaryName}님, 현지 사역 소식을 남겨 주세요.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-5">
              <div>
                <label
                  htmlFor="report-title"
                  className="block text-body-4 font-semibold text-grey-8 mb-1.5"
                >
                  제목
                </label>
                <input
                  id="report-title"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className={inputCls}
                  placeholder="예) 2026년 12월 현지 사역 소식"
                />
              </div>

              <div>
                <label
                  htmlFor="report-content"
                  className="block text-body-4 font-semibold text-grey-8 mb-1.5"
                >
                  내용
                </label>
                <textarea
                  id="report-content"
                  required
                  rows={8}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  className={inputCls}
                  placeholder="현지에서 있었던 사역 이야기를 자유롭게 적어 주세요."
                />
              </div>

              <div>
                <label className="block text-body-4 font-semibold text-grey-8 mb-1.5">사진</label>
                <div className="flex flex-wrap gap-2">
                  {images.map((file, i) => (
                    <div key={`${file.name}-${i}`} className="relative w-24 h-24 shrink-0">
                      <img
                        src={imagePreviews[i]}
                        alt=""
                        className="w-full h-full rounded-xl object-cover border border-bluegrey-3"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveImage(i)}
                        aria-label={`${i + 1}번째 사진 삭제`}
                        className="absolute -top-2 -right-2 w-6 h-6 flex items-center justify-center rounded-full bg-grey-11 text-white text-body-6"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                  {images.length < MAX_IMAGES && (
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="w-24 h-24 shrink-0 rounded-xl border-2 border-dashed border-grey-3 hover:border-primary flex flex-col items-center justify-center gap-1 text-grey-5 hover:text-primary transition-colors"
                    >
                      <svg
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 5v14m-7-7h14" />
                      </svg>
                      <span className="text-body-6 font-semibold">사진 추가</span>
                    </button>
                  )}
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleAddImages}
                  className="hidden"
                  aria-label="사진 추가"
                />
                <p className="mt-2 text-body-6 text-grey-5">
                  최대 {MAX_IMAGES}장까지 올릴 수 있습니다 ({images.length}/{MAX_IMAGES})
                </p>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 rounded-xl bg-primary text-white text-body-3 font-semibold disabled:opacity-50 transition-colors"
              >
                {submitting ? "제출 중..." : "제출하기"}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
