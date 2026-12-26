import { useEffect, useState } from "react";
import MobilePageHeader from "@/components/common/MobilePageHeader";
import { useToast } from "@/contexts/ToastContext";
import IcoClose from "@/assets/web-icon/popup-close.svg";

const SEARCH_TIPS = [
  { label: "도로명 + 건물번호", examples: ["판교역로 166", "제주 첨단로 242"] },
  {
    label: "지역명(동/리) + 번지",
    examples: ["백현동 532", "제주 영평동 2181"],
  },
  {
    label: "지역명(동/리) + 건물명(아파트명)",
    examples: ["분당 주공", "연수동 주공3차"],
  },
  { label: "사서함명 + 번호", examples: ["분당우체국사서함 1~100"] },
];

/**
 * 주소/장소 검색 팝업 — 카카오맵 키워드 검색(kakao.maps.services.Places)을 쓴다. 다음
 * 우편번호 서비스(daum.Postcode)는 지번/도로명 주소와 건물명만 검색되고 상호명(장소명)은
 * 안 되는 별개 서비스라서, 상호명까지 찾아야 하는 이 화면들(경유지/구간/거주지)에는
 * 맞지 않아 이 커스텀 검색으로 되돌렸다.
 * 사전 조건은 KakaoMap.jsx와 같다(index.html의 Maps SDK 스크립트, libraries=services,
 * autoload=false 후 kakao.maps.load()로 초기화).
 */
export default function KakaoAddressSearchModal({
  title = "주소 검색",
  onConfirm,
  onCancel,
}) {
  const pushToast = useToast();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState(null);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    function onKeyDown(e) {
      if (e.key === "Escape") onCancel?.();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onCancel]);

  function handleSearch(e) {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    if (!window.kakao?.maps) {
      pushToast("카카오맵 SDK를 불러올 수 없습니다.", "error");
      return;
    }
    setSearching(true);
    window.kakao.maps.load(() => {
      const places = new window.kakao.maps.services.Places();
      places.keywordSearch(q, (data, status) => {
        setSearching(false);
        if (status !== window.kakao.maps.services.Status.OK) {
          setResults([]);
          pushToast(
            "검색 결과가 없습니다. 다른 검색어로 다시 시도해 주세요.",
            "error",
          );
          return;
        }
        setResults(data);
      });
    });
  }

  function pick(place) {
    onConfirm({
      label: place.place_name || place.road_address_name || place.address_name,
      lat: Number(place.y),
      lng: Number(place.x),
    });
  }

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center"
      style={{ background: "rgba(0,0,0,.45)" }}
      onClick={onCancel}
    >
      <div
        className="bg-white w-full h-full md:h-auto rounded-none md:rounded-2xl md:p-6 md:w-[100vw] md:max-w-[var(--size-640)] md:min-h-[560px] md:max-h-[100vh] flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <MobilePageHeader
          title={title}
          onBack={onCancel}
          showMenuButton={false}
          className="md:hidden"
        />
        <div className="hidden md:flex items-center gap-1 mb-4">
          <h3 className="flex-1 text-sub-tit-5 font-bold text-grey-11">
            {title}
          </h3>
          <button
            type="button"
            onClick={onCancel}
            aria-label="닫기"
            className="w-3 h-3 mb-2 flex items-center justify-center rounded-lg transition-colors"
          >
            <img src={IcoClose} className="w-4 h-4" alt="" />
          </button>
        </div>

        <div className="flex-1 min-h-0 flex flex-col px-5 pb-5 md:p-0">
          <form onSubmit={handleSearch} className="flex gap-2 mb-3">
            <div className="relative flex-1">
              <svg
                className="absolute left-3 top-1/2 -translate-y-1/2 text-grey-4"
                width="16"
                height="16"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                viewBox="0 0 24 24"
              >
                <circle cx="11" cy="11" r="7" />
                <path d="M21 21l-4.35-4.35" strokeLinecap="round" />
              </svg>
              <input
                autoFocus
                className="w-full border border-grey-3 rounded-xl pl-9 pr-3.5 py-2.5 text-body-4 text-grey-10 focus:outline-none focus:border-primary transition-colors"
                placeholder="도로명, 지번 주소 또는 건물·장소명을 입력하세요"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <button
              type="submit"
              disabled={searching}
              className="shrink-0 px-4 py-2.5 rounded-xl bg-primary text-white text-body-4 font-semibold hover:bg-blue-8 disabled:opacity-50 transition-colors"
            >
              {searching ? "검색 중..." : "검색"}
            </button>
          </form>

          {results === null && (
            <div className="bg-grey-1 rounded-xl p-5 mb-1 text-grey-6">
              <p className="text-body-4 font-semibold text-grey-8 mb-2 text-center">
                검색 Tip
              </p>
              <ul className="flex flex-col gap-2">
                {SEARCH_TIPS.map((TIP) => (
                  <li key={TIP.label} className="text-caption">
                    <span className="text-grey-7">{TIP.label}</span>
                    <span className="text-grey-5">
                      {" "}
                      · 예) {TIP.examples.join(", ")}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex-1 min-h-0 overflow-y-auto flex flex-col gap-2">
            {results?.map((place) => (
              <button
                key={place.id}
                type="button"
                onClick={() => pick(place)}
                className="text-left border border-grey-2 rounded-xl p-3 hover:border-primary transition-colors"
              >
                <p className="text-body-4 font-semibold text-grey-10">
                  {place.place_name}
                </p>
                <p className="text-body-5 text-grey-6 mt-0.5">
                  {place.road_address_name && (
                    <span className="inline-block mr-1.5 px-1.5 py-0.5 rounded text-caption font-medium bg-blue-1 text-blue-7">
                      도로명
                    </span>
                  )}
                  {place.road_address_name || place.address_name}
                </p>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
