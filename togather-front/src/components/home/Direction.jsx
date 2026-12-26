import { useChurch } from "@/contexts/ChurchContext";
import KakaoMap from "@/components/common/KakaoMap";

export default function Direction() {
  const { church } = useChurch();
  const bgImage = church.profile?.representativeImageUrl;

  return (
    <div
      className="relative min-h-screen flex flex-col justify-center py-[var(--size-150)] short:py-[var(--size-90)] bg-primary-darker"
      style={
        bgImage
          ? {
              backgroundImage: `url('${bgImage}')`,
              backgroundAttachment: "fixed",
              backgroundPosition: "center",
              backgroundSize: "cover",
            }
          : undefined
      }
    >
      {/* 어두운 오버레이 (#1A2439 투명도 80%) — 사진이 없으면 bg-primary-darker 위에 그대로 깔려 같은 톤이 된다 */}
      <div className="absolute inset-0" style={{ backgroundColor: "rgba(26, 36, 57, 0.8)" }} />

      {/* 콘텐츠 */}
      <div className="relative w-full max-w-[var(--size-1400)] short:max-w-[var(--size-1200)] mx-auto px-8 lg:px-12 xl:px-16">
        <div className="flex flex-col gap-16 short:gap-10">
          {/* 타이틀 */}
          <div className="text-center">
            <p className="text-pale text-headline-5 short:text-sub-tit-3 font-semibold mb-4 short:mb-3">Contact Us</p>
            <h2 className="text-white text-section-title short:text-headline-4 font-bold">찾아오시는 길</h2>
          </div>

          {/* 지도 */}
          <div className="w-full rounded-2xl overflow-hidden border-2 border-grey-10 h-[var(--size-600)] short:h-[var(--size-480)] bg-grey-1">
            <KakaoMap
              level={church.location?.level ?? 3}
              address={church.address}
              draggable={false}
              className="w-full h-full"
              showTraffic
            />
          </div>
        </div>
      </div>
    </div>
  );
}
