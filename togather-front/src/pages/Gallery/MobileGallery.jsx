import { useState, useMemo, useRef } from "react";
import { useChurch } from "@/contexts/ChurchContext";
import { useAuth } from "@/contexts/auth";
import { useFetch } from "@/hooks/useFetch";
import { getCommunities, getPhotos, groupIntoPosts } from "@/services/galleryService";
import { formatKoreanDate } from "@/utils/date";
import LoginRequiredModal from "@/components/common/LoginRequiredModal";
import MobilePageHeader from "@/components/common/MobilePageHeader";
import EmptyState from "@/components/common/EmptyState";
import BubbleLoader from "@/components/common/BubbleLoader";
import ChurchNewsTabs from "@/components/common/ChurchNewsTabs";

const PHOTO_FETCH_LIMIT = 500;

function Icon({ d, size = 18, strokeWidth = 1.8, className = "" }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={d} />
    </svg>
  );
}

function CameraIcon({ className = "w-6 h-6" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 7h3l1.6-2.2A1 1 0 019.4 4.4h5.2a1 1 0 01.8.4L17 7h3a1 1 0 011 1v11a1 1 0 01-1 1H4a1 1 0 01-1-1V8a1 1 0 011-1z" />
      <circle cx="12" cy="13" r="3.5" />
    </svg>
  );
}

function BackButton({ onClick }) {
  return (
    <button type="button" onClick={onClick} aria-label="뒤로" className="w-9 h-9 -ml-2 flex items-center justify-center text-grey-9">
      <Icon d="M15 18l-6-6 6-6" size={22} strokeWidth={2} />
    </button>
  );
}

/** ────────── 공동체 목록 ────────── */
function CommunityListScreen({ church, communities, photos, loading, onSelectCommunity }) {
  const mainCommunity = communities.find((c) => c.name === church.name);
  const otherCommunities = communities.filter((c) => c !== mainCommunity);
  const countOf = (id) => photos.filter((p) => p.communityId === id).length;

  return (
    <div>
      <ChurchNewsTabs active="갤러리" />

      {loading ? (
        <div className="flex justify-center py-20">
          <BubbleLoader size="sm" />
        </div>
      ) : (
        <div className="px-5 py-8 flex flex-col gap-6">
          {mainCommunity && countOf(mainCommunity.id) > 0 && (
            <button
              type="button"
              onClick={() => onSelectCommunity(mainCommunity)}
              className="w-full text-left rounded-lg bg-primary p-5 text-white"
            >
              <p className="text-body-4 font-bold mt-5">{mainCommunity.name} 전체 앨범</p>
              <p className="text-caption text-white/80 mt-1">
                {mainCommunity.desc}
              </p>
            </button>
          )}

          <div>
            <h2 className="text-body-3 font-bold text-grey-11 mb-3">공동체별 앨범</h2>
            {otherCommunities.length === 0 ? (
              <EmptyState message="생성된 공동체가 없습니다." />
            ) : (
              <ul className="flex flex-col gap-3">
                {otherCommunities.map((c) => (
                  <li key={c.id}>
                    <button
                      type="button"
                      onClick={() => onSelectCommunity(c)}
                      className="w-full flex items-center gap-3 p-3 rounded-xl bg-white shadow-[var(--shadow-card-sm)] text-left"
                    >
                      <div className="w-12 h-12 rounded-xl bg-bluegrey-2 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="text-body-4 font-bold text-grey-11 truncate">{c.name}</p>
                        <p className="text-caption text-grey-6 truncate">{c.desc}</p>
                      </div>
                      <Icon d="M9 6l6 6-6 6" size={18} strokeWidth={2} className="shrink-0 text-grey-5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/** ────────── 공동체 앨범(게시물 그리드) ────────── */
/** 루트 레이아웃의 "교회 소식" 공용 헤더 위에 전체화면으로 덮어써서(게시물
 * 상세 DetailScreen과 같은 패턴) 이 화면만의 뒤로가기+제목 헤더만 보이게 한다. */
function AlbumScreen({ community, posts, loading, onBack, onSelectPost }) {
  return (
    <div className="fixed inset-0 bg-white z-[60] flex flex-col">
      <MobilePageHeader title={community.name} onBack={onBack} className="shrink-0" />
      <div className="flex-1 overflow-y-auto">
        <div className="px-5 pt-6 pb-5 flex items-start gap-3">
          <div className="w-12 h-12 rounded-full bg-bluegrey-2 shrink-0" />
          <div className="min-w-0">
            <p className="text-body-4 font-bold text-grey-11">{community.name}</p>
            <p className="text-caption text-grey-6 mt-0.5 leading-relaxed">{community.desc}</p>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <BubbleLoader size="sm" />
          </div>
        ) : posts.length === 0 ? (
          <div className="px-5">
            <EmptyState message="사진이 없습니다." />
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-0.5">
            {posts.map((post) => (
              <button
                key={post.key}
                type="button"
                onClick={() => onSelectPost(post)}
                className="relative aspect-square bg-bluegrey-1"
              >
                {post.photos[0].imageUrl ? (
                  <img src={post.photos[0].imageUrl} alt={post.title} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-grey-5">
                    <CameraIcon className="w-6 h-6" />
                  </div>
                )}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/** ────────── 게시물 상세(사진 여러 장이면 스와이프 캐러셀) ────────── */
function DetailScreen({ post, community, onBack }) {
  const [idx, setIdx] = useState(0);
  const scrollRef = useRef(null);

  function handleScroll(e) {
    const el = e.currentTarget;
    if (el.clientWidth === 0) return;
    setIdx(Math.round(el.scrollLeft / el.clientWidth));
  }

  async function handleShare() {
    try {
      await navigator.clipboard.writeText(window.location.href);
    } catch {
      // 클립보드 미지원 환경 — 조용히 무시
    }
  }

  return (
    <div className="fixed inset-0 bg-white z-[60] flex flex-col">
      <header className="h-14 grid grid-cols-[var(--grid-mobile-header)] items-center px-2 shrink-0">
        <BackButton onClick={onBack} />
        <span />
        <button type="button" onClick={handleShare} aria-label="공유" className="w-9 h-9 flex items-center justify-center text-grey-8">
          <Icon d="M12 15V4M8 8l4-4 4 4M5 12v7h14v-7" size={21} />
        </button>
      </header>
      <div className="flex-1 overflow-y-auto">
        <div className="relative">
          <div
            ref={scrollRef}
            onScroll={handleScroll}
            className="flex overflow-x-auto snap-x snap-mandatory [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
          >
            {post.photos.map((p) => (
              <div key={p.id} className="w-full shrink-0 snap-center aspect-square bg-bluegrey-2 flex items-center justify-center">
                {p.imageUrl ? (
                  <img src={p.imageUrl} alt={post.title} className="w-full h-full object-cover" />
                ) : (
                  <CameraIcon className="w-10 h-10 text-grey-5" />
                )}
              </div>
            ))}
          </div>
          {/* 사진이 1장뿐이면 카운터 자체가 의미 없어("1/1") 숨긴다. */}
          {post.photos.length > 1 && (
            <span className="absolute top-3 right-3 px-2 rounded-full bg-black/40 text-white text-body-6">
              {idx + 1}/{post.photos.length}
            </span>
          )}
        </div>
        {/* 점도 사진이 1장뿐이면 숨긴다. 사진 위가 아니라 흰 배경 위, 사진 바로 아래 —
         * 활성 점만 네이비 알약, 나머지는 옅은 회색 원. */}
        {post.photos.length > 1 && (
          <div className="flex justify-center items-center gap-1.5 py-3">
            {post.photos.map((_, i) => (
              <span
                key={i}
                className={`h-2 rounded-full transition-all ${i === idx ? "w-5 bg-primary" : "w-2 bg-bluegrey-3"}`}
              />
            ))}
          </div>
        )}
        <div className="px-5 pt-1 pb-6 flex flex-col gap-2">
          <h2 className="text-body-3 font-bold text-grey-11">{post.title}</h2>
          <p className="text-caption text-grey-5">
            {formatKoreanDate(post.date) || post.date} · {community.name}
          </p>
          <p className="text-body-5 text-grey-8 leading-relaxed whitespace-pre-line">{post.desc}</p>
        </div>
      </div>
    </div>
  );
}

export default function MobileGallery() {
  const { church } = useChurch();
  const { currentUser } = useAuth();
  const { data: communities = [], loading: communitiesLoading } = useFetch(
    () => getCommunities(church.id),
    [church.id],
    [],
  );
  const { data: photos = [], loading: photosLoading } = useFetch(
    () => getPhotos(church.id, { limit: PHOTO_FETCH_LIMIT }),
    [church.id],
    [],
  );
  const [community, setCommunity] = useState(null);
  const [post, setPost] = useState(null);
  const [showLoginRequired, setShowLoginRequired] = useState(false);

  const posts = useMemo(
    () => groupIntoPosts(photos.filter((p) => p.communityId === community?.id)),
    [photos, community],
  );

  function handleSelectCommunity(c) {
    if (!currentUser) {
      setShowLoginRequired(true);
      return;
    }
    setCommunity(c);
  }

  if (post) {
    return <DetailScreen post={post} community={community} onBack={() => setPost(null)} />;
  }

  return (
    <div>
      {showLoginRequired && (
        <LoginRequiredModal
          message="갤러리를 이용하려면 로그인해 주세요."
          onCancel={() => setShowLoginRequired(false)}
        />
      )}
      {community ? (
        <AlbumScreen
          community={community}
          posts={posts}
          loading={photosLoading}
          onBack={() => setCommunity(null)}
          onSelectPost={setPost}
        />
      ) : (
        <CommunityListScreen
          church={church}
          communities={communities}
          photos={photos}
          loading={communitiesLoading || photosLoading}
          onSelectCommunity={handleSelectCommunity}
        />
      )}
    </div>
  );
}
