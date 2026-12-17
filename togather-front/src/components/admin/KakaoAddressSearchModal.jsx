import { useState } from "react";
import ModalBackButton from "@/components/admin/common/ModalBackButton";

/**
 * 카카오맵 키워드/주소 검색 팝업 — 차량운행 경유지처럼 "주소를 검색해서 좌표를 고르는"
 * 입력에 공통으로 쓴다. 사전 조건은 KakaoMap.jsx와 같다(index.html의 SDK 스크립트,
 * libraries=services, autoload=false 후 kakao.maps.load()로 초기화).
 */
export default function KakaoAddressSearchModal({ title = "주소 검색", onConfirm, onCancel }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState("");

  function handleSearch(e) {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    if (!window.kakao?.maps) {
      setError("카카오맵 SDK를 불러올 수 없습니다.");
      return;
    }
    setSearching(true);
    setError("");
    window.kakao.maps.load(() => {
      const places = new window.kakao.maps.services.Places();
      places.keywordSearch(q, (data, status) => {
        setSearching(false);
        if (status !== window.kakao.maps.services.Status.OK) {
          setResults([]);
          setError("검색 결과가 없습니다.");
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
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: "rgba(0,0,0,.45)" }}
    >
      <div className="bg-white w-full h-full md:h-auto rounded-none md:rounded-2xl p-6 md:w-[var(--size-480)] md:max-h-[70vh] flex flex-col shadow-2xl">
        <div className="flex items-center gap-1 mb-4">
          <ModalBackButton onClick={onCancel} />
          <h3 className="flex-1 text-sub-tit-5 font-bold text-grey-11 text-center md:text-left">
            {title}
          </h3>
        </div>
        <form onSubmit={handleSearch} className="flex gap-2 mb-4">
          <input
            autoFocus
            className="flex-1 border border-grey-3 rounded-xl px-3.5 py-2.5 text-body-4 text-grey-10 focus:outline-none focus:border-primary"
            placeholder="장소명 또는 주소를 입력하세요"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button
            type="submit"
            disabled={searching}
            className="shrink-0 px-4 py-2.5 rounded-xl bg-primary text-white text-body-4 font-semibold disabled:opacity-50"
          >
            {searching ? "검색 중..." : "검색"}
          </button>
        </form>

        {error && <p className="text-body-5 text-red-500 mb-3">{error}</p>}

        <div className="flex-1 min-h-0 overflow-y-auto flex flex-col gap-2">
          {results.map((place) => (
            <button
              key={place.id}
              type="button"
              onClick={() => pick(place)}
              className="text-left border border-grey-2 rounded-xl p-3 hover:border-primary transition-colors"
            >
              <p className="text-body-4 font-semibold text-grey-10">{place.place_name}</p>
              <p className="text-body-5 text-grey-6">
                {place.road_address_name || place.address_name}
              </p>
            </button>
          ))}
        </div>

        <div className="flex justify-end mt-4">
          <button
            type="button"
            onClick={onCancel}
            className="px-3.5 py-2 md:px-5 md:py-2.5 rounded-xl border border-grey-3 text-body-4 text-grey-7 hover:bg-grey-1 transition-colors"
          >
            취소
          </button>
        </div>
      </div>
    </div>
  );
}
