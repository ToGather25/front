import { useState, useEffect, useMemo } from "react";
import { useSearchParams } from "react-router";
import { useChurch } from "@/contexts/ChurchContext";
import { useAuth } from "@/contexts/auth";
import { useFetch } from "@/hooks/useFetch";
import { getCommunities, getPhotos, groupIntoPosts } from "@/services/galleryService";
import { formatKoreanDate } from "@/utils/date";
import LoginRequiredModal from "@/components/common/LoginRequiredModal";
import EmptyState from "@/components/common/EmptyState";
import MobileGallery from "./MobileGallery";
import ArrowLeft from "@/assets/web-icon/arrow-narrow-left.svg";
import BubbleLoader from "@/components/common/BubbleLoader";

const PRIMARY_BORDER_COLORS = [
  "#3d5588", // blue-6
  "#344874", // blue-7
  "#2b3c61", // blue-8
  "#232f4f", // blue-9
];

function getPrimaryBorderColor(id) {
  return PRIMARY_BORDER_COLORS[id % PRIMARY_BORDER_COLORS.length];
}

const PHOTO_FETCH_LIMIT = 200;

function ChevronIcon({ direction = "left", className = "w-5 h-5" }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={direction === "left" ? "M15 6l-6 6 6 6" : "M9 6l6 6-6 6"} />
    </svg>
  );
}

function CloseIcon({ className = "w-4 h-4" }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

function CameraIcon({ className = "w-8 h-8" }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 7h3l1.6-2.2A1 1 0 019.4 4.4h5.2a1 1 0 01.8.4L17 7h3a1 1 0 011 1v11a1 1 0 01-1 1H4a1 1 0 01-1-1V8a1 1 0 011-1z" />
      <circle cx="12" cy="13" r="3.5" />
    </svg>
  );
}

function CommunityAvatar({ community }) {
  return (
    <div
      style={{ backgroundColor: getPrimaryBorderColor(community.id) }}
      className="shrink-0 w-9 h-9 rounded-lg flex items-center justify-center"
    >
      <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24">
        <path d="M10 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z" />
      </svg>
    </div>
  );
}

/** 게시물(post) 하나의 캐러셀 — 다른 게시물로는 넘어가지 않고, 이 게시물에 묶인 사진
 * 여러 장만 좌우로 넘겨본다(모바일 상세 화면과 같은 범위). 캡션(제목/날짜/설명)은 게시물
 * 전체에 하나뿐이라 사진을 넘겨도 바뀌지 않는다. */
function PhotoModal({ post, community, onClose }) {
  const [idx, setIdx] = useState(0);
  const photos = post.photos;
  const photo = photos[idx];
  const hasPrev = idx > 0;
  const hasNext = idx < photos.length - 1;

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft" && hasPrev) setIdx((i) => i - 1);
      if (e.key === "ArrowRight" && hasNext) setIdx((i) => i + 1);
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, hasPrev, hasNext]);

  return (
    <div
      className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 md:p-10"
      onClick={onClose}
    >
      <div
        className="relative bg-white rounded-md w-full max-w-md md:max-w-6xl max-h-[88vh] overflow-hidden flex flex-col md:flex-row shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          aria-label="닫기"
          className="absolute top-3 right-3 z-10 w-8 h-8 flex items-center justify-center text-grey-6 hover:text-grey-9 transition-colors"
        >
          <CloseIcon />
        </button>

        <div className="group relative w-full aspect-square md:aspect-auto md:flex-1 md:h-[88vh] bg-grey-11 flex items-center justify-center shrink-0">
          {photo.imageUrl ? (
            <img src={photo.imageUrl} alt={post.title} className="w-full h-full object-contain" />
          ) : (
            <CameraIcon className="w-10 h-10 text-grey-7" />
          )}

          {hasPrev && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                setIdx((i) => i - 1);
              }}
              aria-label="이전 사진"
              className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 bg-white/80 rounded-full flex items-center justify-center hover:bg-white opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <ChevronIcon direction="left" className="w-4 h-4" />
            </button>
          )}
          {hasNext && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                setIdx((i) => i + 1);
              }}
              aria-label="다음 사진"
              className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 bg-white/80 rounded-full flex items-center justify-center hover:bg-white opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <ChevronIcon direction="right" className="w-4 h-4" />
            </button>
          )}

          {photos.length > 1 && (
            <>
              <span className="absolute top-3 left-3 px-2 py-1 rounded-full bg-black/40 text-white text-body-5">
                {idx + 1}/{photos.length}
              </span>
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5 px-2.5 py-1.5 rounded-full bg-black/30">
                {photos.map((_, i) => (
                  <span
                    key={i}
                    className={`h-1.5 rounded-full transition-all ${
                      i === idx ? "w-4 bg-white" : "w-1.5 bg-white/50"
                    }`}
                  />
                ))}
              </div>
            </>
          )}
        </div>

        <div className="flex flex-col min-h-0 md:w-96 shrink-0">
          <div className="flex items-center gap-3 px-5 py-4 border-b border-grey-2 shrink-0">
            <CommunityAvatar community={community} />
            <div className="min-w-0">
              <p className="text-body-3 font-semibold text-grey-11 truncate">{community.name}</p>
              <p className="text-body-5 text-grey-6">{formatKoreanDate(post.date) || post.date}</p>
            </div>
          </div>
          <div className="overflow-y-auto px-5 py-4">
            <p className="text-sub-tit-4 font-bold text-grey-11 mb-2">{post.title}</p>
            <p className="text-body-3 text-grey-8 whitespace-pre-line leading-relaxed">
              {post.desc}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function PhotoGrid({ church, community, onBack }) {
  const { data: photos = [], loading } = useFetch(
    () => getPhotos(church.id, { communityId: community.id, limit: PHOTO_FETCH_LIMIT }),
    [church.id, community.id],
    [],
  );
  const posts = useMemo(() => groupIntoPosts(photos), [photos]);
  const [selectedPost, setSelectedPost] = useState(null);

  return (
    <div>
      <button
        onClick={onBack}
        className="hidden md:flex items-center gap-3 text-bluegrey-8 hover:text-primary transition-colors text-body-4 mb-4 group"
      >
        <img src={ArrowLeft} alt="" className="w-5 h-5 opacity-80 group-hover:opacity-100 transition-opacity" />
        목록으로
      </button>
      <div className="hidden md:block border-b border-bluegrey-3 mb-6" />

      {loading ? (
        <div className="flex justify-center py-20">
          <BubbleLoader size="sm" />
        </div>
      ) : posts.length === 0 ? (
        <EmptyState message="사진이 없습니다." className="min-h-60" />
      ) : (
        <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 gap-1 md:gap-1.5 mt-1 md:mt-1.5">
          {posts.map((post) => (
            <button
              key={post.key}
              onClick={() => setSelectedPost(post)}
              className="group relative aspect-square bg-grey-3 overflow-hidden"
            >
              {post.photos[0].imageUrl ? (
                <img
                  src={post.photos[0].imageUrl}
                  alt={post.title}
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-grey-5">
                  <CameraIcon className="w-6 h-6" />
                </div>
              )}
              {post.photos.length > 1 && (
                <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-full bg-black/40 text-white text-caption">
                  {post.photos.length}
                </span>
              )}
            </button>
          ))}
        </div>
      )}

      {selectedPost && (
        <PhotoModal post={selectedPost} community={community} onClose={() => setSelectedPost(null)} />
      )}
    </div>
  );
}

function CommunityStoryCard({ community, onSelect, disabled = false }) {
  return (
    <button
      onClick={onSelect}
      className={`group flex flex-col items-center text-center ${
        disabled ? "opacity-50 cursor-not-allowed" : "hover:scale-110"
      } transition-transform`}
    >
      <svg
        style={{ color: getPrimaryBorderColor(community.id) }}
        className="w-20 h-20 md:w-55 md:h-55"
        fill="currentColor"
        viewBox="0 0 24 24"
      >
        <path d="M10 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z" />
      </svg>
      <div className="max-w-[var(--size-140)]">
        <p className={`text-body-3 md:text-headline-5 mb-1 md:mb-2 font-semibold truncate ${disabled ? "text-grey-6" : "text-grey-11"}`}>
          {community.name}
        </p>
        <p className="text-body-6 md:text-body-5 text-grey-6 truncate">{community.desc}</p>
      </div>
    </button>
  );
}

export default function Gallery() {
  const { church } = useChurch();
  const { currentUser } = useAuth();
  const { data: communities = [], loading } = useFetch(
    () => getCommunities(church.id),
    [church.id],
    [],
  );
  const [selected, setSelected] = useState(null);
  const [showLoginRequired, setShowLoginRequired] = useState(false);
  const [searchParams] = useSearchParams();

  // ?community= 딥링크(주일학교 "부서 사진 보러가기" 등)로 바로 들어와도 로그인 없이는
  // 사진을 볼 수 없어야 한다 — handleCommunitySelect와 같은 로그인 체크를 거친다.
  useEffect(() => {
    const communityName = searchParams.get("community");
    if (!communityName || communities.length === 0) return;
    const matched = communities.find((c) => c.name === communityName);
    if (!matched) return;
    if (!currentUser) {
      setShowLoginRequired(true);
      return;
    }
    setSelected(matched);
  }, [searchParams, communities, currentUser]);

  const handleCommunitySelect = (community) => {
    if (!currentUser) {
      setShowLoginRequired(true);
      return;
    }
    setSelected(community);
  };

  return (
    <div>
      <div className="md:hidden">
        <MobileGallery />
      </div>

      <div className="hidden md:block">
        <div className="flex relative h-[var(--size-200)] bg-blue-9 items-end overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-blue-10/80 via-blue-9/60 to-blue-7/40" />
          <div className="relative max-w-[var(--size-1400)] mx-auto px-8 lg:px-12 xl:px-16 pb-8 w-full">
            <h1 className="text-headline-4 font-bold text-white">{selected ? selected.name : "갤러리"}</h1>
            <p className="text-body-3 text-white/80 mt-2">
              {selected ? selected.desc : "공동체를 선택해 사진을 둘러보세요"}
            </p>
          </div>
        </div>

        <div className="max-w-[var(--size-1400)] mx-auto px-4 pt-5 pb-15 md:px-8 md:pt-10 md:pb-25 lg:px-12 xl:px-16">
          {showLoginRequired && (
            <LoginRequiredModal
              message="갤러리를 이용하려면 로그인해 주세요."
              onCancel={() => setShowLoginRequired(false)}
            />
          )}

          {!selected ? (
            /* Community List */
            loading ? (
              <div className="flex justify-center py-20">
                <BubbleLoader size="sm" />
              </div>
            ) : communities.length === 0 ? (
              <EmptyState message="생성된 공동체가 없습니다." className="min-h-80 border-none" />
            ) : (
              <div className="grid grid-cols-3 sm:grid-cols-3 gap-y-6 gap-x-4 md:gap-y-12 md:gap-x-8 justify-items-center">
                {communities.map((community) => (
                  <CommunityStoryCard
                    key={community.id}
                    community={community}
                    onSelect={() => handleCommunitySelect(community)}
                    disabled={!currentUser}
                  />
                ))}
              </div>
            )
          ) : (
            <PhotoGrid church={church} community={selected} onBack={() => setSelected(null)} />
          )}
        </div>
      </div>
    </div>
  );
}
