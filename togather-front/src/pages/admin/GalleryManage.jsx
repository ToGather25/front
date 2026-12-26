import { useState, useEffect, useMemo, useRef } from "react";
import { useChurch } from "@/contexts/ChurchContext";
import { useToast } from "@/contexts/ToastContext";
import {
  getCommunities,
  getPhotos,
  createCommunity,
  createPhoto,
  deletePhoto,
  groupIntoPosts,
} from "@/services/galleryService";
import { uploadImage } from "@/services/uploadService";
import BubbleLoader from "@/components/common/BubbleLoader";
import { useFormDirty } from "@/hooks/useFormDirty";
import { useModalLeaveGuard } from "@/hooks/useLeaveGuard";
import MobilePageHeader from "@/components/common/MobilePageHeader";

const inputCls =
  "w-full border border-grey-3 rounded-xl px-4 py-2.5 text-body-5 md:text-body-4 focus:outline-none focus:border-primary";
const labelCls = "block text-body-5 font-semibold text-grey-7 mb-1.5";
const PHOTO_FETCH_LIMIT = 200;

function CommunityModal({ onClose, onSave }) {
  const pushToast = useToast();
  const [form, setForm] = useState({ name: "", desc: "" });
  const [submitting, setSubmitting] = useState(false);
  const { isDirty } = useFormDirty([form]);
  const { requestClose, leaveGuardModal } = useModalLeaveGuard(
    isDirty,
    onClose,
  );

  async function handleSubmit() {
    if (!form.name.trim()) return;
    setSubmitting(true);
    try {
      await onSave(form);
      onClose();
    } catch {
      pushToast(
        "공동체 등록에 실패했습니다. 잠시 후 다시 시도해 주세요.",
        "error",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: "rgba(0,0,0,.45)" }}
    >
      <div className="bg-white w-full h-full md:h-auto rounded-none md:rounded-2xl md:p-8 md:w-[100vw] md:max-w-[var(--size-640)] md:min-h-[560px] md:max-h-[100vh] overflow-y-auto shadow-2xl">
        {leaveGuardModal}
        <MobilePageHeader
          title="공동체 등록"
          onBack={requestClose}
          showMenuButton={false}
          className="md:hidden"
        />
        <h3 className="hidden md:block mb-6 text-sub-tit-4 font-bold text-grey-11">
          공동체 등록
        </h3>
        <div className="px-5 pb-5 md:p-0">
          <div className="flex flex-col gap-4">
            <div>
              <label className={labelCls}>공동체 이름</label>
              <input
                className={inputCls}
                placeholder="예) 청년부"
                value={form.name}
                onChange={(e) =>
                  setForm((f) => ({ ...f, name: e.target.value }))
                }
              />
            </div>
            <div>
              <label className={labelCls}>소개</label>
              <input
                className={inputCls}
                placeholder="예) 젊은 에너지로 하나님을 찾는"
                value={form.desc}
                onChange={(e) =>
                  setForm((f) => ({ ...f, desc: e.target.value }))
                }
              />
            </div>
          </div>
          <div className="flex gap-3 justify-end mt-7">
            <button
              onClick={requestClose}
              className="px-6 py-2.5 rounded-xl border border-grey-3 text-body-5 md:text-body-4 text-grey-7 hover:bg-grey-1 transition-colors"
            >
              취소
            </button>
            <button
              onClick={handleSubmit}
              disabled={submitting}
              className="px-6 py-2.5 rounded-xl bg-primary text-white text-body-5 md:text-body-4 font-semibold hover:bg-blue-8 disabled:bg-blue-3 transition-colors"
            >
              {submitting ? "등록 중..." : "등록"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/** 같은 제목+날짜로 등록된 사진 여러 장은 공개 화면(MobileGallery)에서 캐러셀 한
 * 게시물로 자동으로 묶인다 — 그래서 이 폼은 한 번에 여러 장을 올려 제목/날짜/설명을
 * 공유하는 레코드를 장 수만큼 만든다(백엔드 사진 1건 = 이미지 1장 구조는 그대로 둔 채). */
function PhotoModal({ onClose, onSave }) {
  const pushToast = useToast();
  const [form, setForm] = useState({ title: "", date: "", desc: "" });
  const [images, setImages] = useState([]); // [{ id, url, uploading, error }]
  const [submitting, setSubmitting] = useState(false);
  const fileInputRef = useRef(null);
  const { isDirty } = useFormDirty([form, images]);
  const { requestClose, leaveGuardModal } = useModalLeaveGuard(
    isDirty,
    onClose,
  );

  function handleFilesSelected(e) {
    const files = Array.from(e.target.files ?? []).filter((f) =>
      f.type.startsWith("image/"),
    );
    e.target.value = "";
    if (files.length === 0) return;

    const newImages = files.map((file) => ({
      id: `${Date.now()}-${Math.random()}`,
      file,
      url: "",
      uploading: true,
      error: "",
    }));
    setImages((prev) => [...prev, ...newImages]);
    newImages.forEach((img) => {
      uploadImage(img.file)
        .then((url) => {
          setImages((prev) =>
            prev.map((i) =>
              i.id === img.id ? { ...i, url, uploading: false } : i,
            ),
          );
        })
        .catch(() => {
          setImages((prev) =>
            prev.map((i) =>
              i.id === img.id
                ? { ...i, uploading: false, error: "업로드 실패" }
                : i,
            ),
          );
        });
    });
  }

  function removeImage(id) {
    setImages((prev) => prev.filter((i) => i.id !== id));
  }

  const uploadedImages = images.filter((i) => i.url);
  const isUploading = images.some((i) => i.uploading);

  async function handleSubmit() {
    if (!form.title.trim() || uploadedImages.length === 0) return;
    setSubmitting(true);
    try {
      for (const img of uploadedImages) {
        // oxlint-disable-next-line no-await-in-loop -- 같은 제목/날짜로 묶일 레코드라 순서대로 생성한다.
        await onSave({ ...form, imageUrl: img.url });
      }
      onClose();
    } catch {
      pushToast(
        "사진 등록에 실패했습니다. 잠시 후 다시 시도해 주세요.",
        "error",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: "rgba(0,0,0,.45)" }}
    >
      <div className="bg-white w-full h-full md:h-auto rounded-none md:rounded-2xl md:p-8 md:w-[100vw] md:max-w-[var(--size-640)] md:min-h-[560px] md:max-h-[100vh] overflow-y-auto shadow-2xl">
        {leaveGuardModal}
        <MobilePageHeader
          title="사진 등록"
          onBack={requestClose}
          showMenuButton={false}
          className="md:hidden"
        />
        <h3 className="hidden md:block mb-1 text-sub-tit-4 font-bold text-grey-11">
          사진 등록
        </h3>
        <div className="px-5 pb-5 md:p-0">
          <p className="text-body-5 text-grey-5 mb-5">
            여러 장을 올리면 하나의 게시물로 묶여 캐러셀로 보여집니다.
          </p>
          <div className="flex flex-col gap-4">
            <div>
              <label className={labelCls}>제목</label>
              <input
                className={inputCls}
                placeholder="예) 여름 수련회"
                value={form.title}
                onChange={(e) =>
                  setForm((f) => ({ ...f, title: e.target.value }))
                }
              />
            </div>
            <div className="min-w-0">
              <label className={labelCls}>날짜</label>
              {/* <input type="date">는 브라우저 기본 달력 아이콘이 자체 padding을 무시하고
               * 오른쪽 끝에 바짝 붙어 렌더링되는 경우가 있어(webkit 계열), border/padding을
               * 래퍼 div로 옮기고 input 자체는 투명하게 그 안을 꽉 채우게 한다. */}
              <div className="w-full min-w-0 border border-grey-3 rounded-xl px-4 py-2.5 focus-within:border-primary transition-colors">
                <input
                  type="date"
                  className="w-full min-w-0 border-none p-0 bg-transparent text-body-5 md:text-body-4 focus:outline-none"
                  value={form.date}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, date: e.target.value }))
                  }
                />
              </div>
            </div>
            <div>
              <label className={labelCls}>설명</label>
              <input
                className={inputCls}
                placeholder="사진에 대한 간단한 설명"
                value={form.desc}
                onChange={(e) =>
                  setForm((f) => ({ ...f, desc: e.target.value }))
                }
              />
            </div>
            <div>
              <label className={labelCls}>이미지 (여러 장 선택 가능)</label>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handleFilesSelected}
                className="hidden"
                aria-label="이미지 선택"
              />
              <div className="grid grid-cols-4 gap-2">
                {images.map((img) => (
                  <div
                    key={img.id}
                    className="relative aspect-square rounded-lg border border-grey-3 bg-grey-1 overflow-hidden"
                  >
                    {img.url ? (
                      <img
                        src={img.url}
                        alt=""
                        className="w-full h-full object-cover"
                      />
                    ) : img.uploading ? (
                      <div className="w-full h-full flex items-center justify-center">
                        <BubbleLoader size="sm" />
                      </div>
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-caption text-red-500 text-center px-1">
                        {img.error || "실패"}
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => removeImage(img.id)}
                      aria-label="이미지 삭제"
                      className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/60 text-white text-caption leading-none flex items-center justify-center"
                    >
                      ×
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="aspect-square rounded-lg border-2 border-dashed border-grey-3 hover:border-primary flex items-center justify-center text-grey-5 hover:text-primary text-sub-tit-4 transition-colors"
                >
                  +
                </button>
              </div>
            </div>
          </div>
          <div className="flex gap-3 justify-end mt-7">
            <button
              onClick={requestClose}
              className="px-6 py-2.5 rounded-xl border border-grey-3 text-body-5 md:text-body-4 text-grey-7 hover:bg-grey-1 transition-colors"
            >
              취소
            </button>
            <button
              onClick={handleSubmit}
              disabled={
                submitting ||
                isUploading ||
                uploadedImages.length === 0 ||
                !form.title.trim()
              }
              className="px-6 py-2.5 rounded-xl bg-primary text-white text-body-5 md:text-body-4 font-semibold hover:bg-blue-8 disabled:bg-blue-3 transition-colors"
            >
              {submitting
                ? "등록 중..."
                : isUploading
                  ? "업로드 중..."
                  : `등록${uploadedImages.length > 1 ? ` (${uploadedImages.length}장)` : ""}`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/** 같은 제목+날짜로 묶인 게시물 한 장 — 일반 사이트와 같은 방식(공개 화면 캐러셀)으로
 * 여러 장을 좌우로 넘겨보고, 현재 보이는 사진 한 장만 삭제한다. */
function PostCard({ post, deletingId, onDeletePhoto }) {
  const [idx, setIdx] = useState(0);
  const photo = post.photos[Math.min(idx, post.photos.length - 1)];
  const hasPrev = idx > 0;
  const hasNext = idx < post.photos.length - 1;

  return (
    <div className="rounded-xl border border-grey-2 overflow-hidden">
      <div className="group relative aspect-square bg-grey-2 flex items-center justify-center">
        {photo.imageUrl && (
          <img
            src={photo.imageUrl}
            alt={post.title}
            className="w-full h-full object-cover"
          />
        )}
        {hasPrev && (
          <button
            type="button"
            onClick={() => setIdx((i) => i - 1)}
            aria-label="이전 사진"
            className="absolute left-1.5 top-1/2 -translate-y-1/2 w-7 h-7 bg-white/80 rounded-full flex items-center justify-center hover:bg-white opacity-0 group-hover:opacity-100 transition-opacity"
          >
            ‹
          </button>
        )}
        {hasNext && (
          <button
            type="button"
            onClick={() => setIdx((i) => i + 1)}
            aria-label="다음 사진"
            className="absolute right-1.5 top-1/2 -translate-y-1/2 w-7 h-7 bg-white/80 rounded-full flex items-center justify-center hover:bg-white opacity-0 group-hover:opacity-100 transition-opacity"
          >
            ›
          </button>
        )}
        {post.photos.length > 1 && (
          <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-full bg-black/40 text-white text-caption">
            {idx + 1}/{post.photos.length}
          </span>
        )}
      </div>
      <div className="p-3">
        <p className="text-body-5 font-semibold text-grey-10 truncate">
          {post.title}
        </p>
        <button
          onClick={() => onDeletePhoto(photo.id)}
          disabled={deletingId === photo.id}
          className="mt-2 text-body-5 text-grey-5 hover:text-red-500 disabled:opacity-50 transition-colors"
        >
          {deletingId === photo.id ? "삭제 중..." : "삭제"}
        </button>
      </div>
    </div>
  );
}

export default function GalleryManage() {
  const { church } = useChurch();
  const pushToast = useToast();
  const [communities, setCommunities] = useState([]);
  const [communityError, setCommunityError] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [photos, setPhotos] = useState([]);
  const [photoLoading, setPhotoLoading] = useState(false);
  const [photoError, setPhotoError] = useState(false);
  const [showCommunityModal, setShowCommunityModal] = useState(false);
  const [showPhotoModal, setShowPhotoModal] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  function fetchCommunities(cancelledRef) {
    setCommunityError(false);
    return getCommunities(church.id)
      .then((list) => {
        if (!cancelledRef?.current) setCommunities(list);
      })
      .catch(() => {
        if (!cancelledRef?.current) setCommunityError(true);
      });
  }

  useEffect(() => {
    const cancelledRef = { current: false };
    fetchCommunities(cancelledRef);
    return () => {
      cancelledRef.current = true;
    };
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [church.id]);

  function fetchPhotos(communityId, cancelledRef) {
    setPhotoError(false);
    setPhotoLoading(true);
    return getPhotos(church.id, { communityId, limit: PHOTO_FETCH_LIMIT })
      .then((list) => {
        if (!cancelledRef?.current) setPhotos(list);
      })
      .catch(() => {
        if (!cancelledRef?.current) setPhotoError(true);
      })
      .finally(() => {
        if (!cancelledRef?.current) setPhotoLoading(false);
      });
  }

  useEffect(() => {
    if (!selectedId) return;
    setPhotos([]);
    const cancelledRef = { current: false };
    fetchPhotos(selectedId, cancelledRef);
    return () => {
      cancelledRef.current = true;
    };
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [church.id, selectedId]);

  async function handleSaveCommunity(form) {
    const created = await createCommunity(church.id, form);
    setCommunities((prev) => [...prev, created]);
  }

  async function handleSavePhoto(form) {
    const created = await createPhoto(church.id, {
      ...form,
      imageUrl: form.imageUrl || null,
      communityId: selectedId,
    });
    setPhotos((prev) => [created, ...prev]);
    setPhotoError(false);
  }

  async function handleDeletePhoto(photoId) {
    if (!confirm("삭제하시겠습니까?")) return;
    setDeletingId(photoId);
    try {
      await deletePhoto(church.id, photoId);
      setPhotos((prev) => prev.filter((p) => p.id !== photoId));
    } catch {
      pushToast(
        "사진 삭제에 실패했습니다. 잠시 후 다시 시도해 주세요.",
        "error",
      );
    } finally {
      setDeletingId(null);
    }
  }

  const selectedCommunity = communities.find((c) => c.id === selectedId);
  const posts = useMemo(() => groupIntoPosts(photos), [photos]);

  return (
    <div>
      {showCommunityModal && (
        <CommunityModal
          onClose={() => setShowCommunityModal(false)}
          onSave={handleSaveCommunity}
        />
      )}
      {showPhotoModal && (
        <PhotoModal
          onClose={() => setShowPhotoModal(false)}
          onSave={handleSavePhoto}
        />
      )}

      {/* 공동체 관리 */}
      <div className="flex items-center justify-between mb-4 md:mb-6">
        <h1 className="text-sub-tit-4 md:text-headline-5 font-bold text-grey-11">
          갤러리 관리
        </h1>
        <button
          onClick={() => setShowCommunityModal(true)}
          className="px-3.5 py-2 md:px-5 md:py-2.5 rounded-xl bg-primary text-white text-body-5 md:text-body-4 font-semibold hover:bg-blue-8 transition-colors"
        >
          공동체 등록
        </button>
      </div>

      {communityError ? (
        <div className="flex flex-col items-center justify-center gap-4 py-16 text-center bg-white rounded-2xl border border-grey-2 mb-4">
          <p className="text-body-5 md:text-body-4 text-grey-7">
            공동체를 불러오지 못했습니다.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-4">
          {communities.map((c) => (
            <button
              key={c.id}
              onClick={() => setSelectedId(c.id)}
              className={`text-left bg-white rounded-2xl border p-5 transition-colors ${
                selectedId === c.id
                  ? "border-primary"
                  : "border-grey-2 hover:border-blue-4"
              }`}
            >
              <p className="text-body-5 md:text-body-3 font-semibold text-grey-11 truncate">
                {c.name}
              </p>
              {c.desc && (
                <p className="text-body-5 text-grey-6 mt-1 truncate">
                  {c.desc}
                </p>
              )}
            </button>
          ))}
        </div>
      )}

      {/* 사진 관리 */}
      <div className="bg-white rounded-2xl border border-grey-2 p-6">
        {!selectedId ? (
          <p className="text-body-5 md:text-body-4 text-grey-6 text-center py-10">
            공동체를 먼저 선택해 주세요.
          </p>
        ) : (
          <>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-sub-tit-5 md:text-sub-tit-4 font-bold text-grey-10">
                {selectedCommunity?.name} 사진
              </h2>
              <button
                onClick={() => setShowPhotoModal(true)}
                className="px-3.5 py-2 md:px-5 md:py-2.5 rounded-xl bg-primary text-white text-body-5 md:text-body-4 font-semibold hover:bg-blue-8 transition-colors"
              >
                사진 등록
              </button>
            </div>

            {photoLoading ? (
              <div className="flex justify-center py-16">
                <BubbleLoader size="sm" />
              </div>
            ) : photoError ? (
              <div className="flex flex-col items-center justify-center gap-4 py-16 text-center">
                <p className="text-body-5 md:text-body-4 text-grey-7">
                  사진을 불러오지 못했습니다.
                </p>
              </div>
            ) : posts.length === 0 ? (
              <p className="text-body-5 md:text-body-4 text-grey-6 text-center py-10">
                등록된 사진이 없습니다.
              </p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                {posts.map((post) => (
                  <PostCard
                    key={post.key}
                    post={post}
                    deletingId={deletingId}
                    onDeletePhoto={handleDeletePhoto}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
