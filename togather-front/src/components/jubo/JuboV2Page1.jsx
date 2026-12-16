import { useContext } from "react";
import { useChurch } from "@/contexts/ChurchContext";
import { JuboPrintModeContext } from "./juboPrintMode";
import { telHref, mailtoHref } from "@/utils/contactLinks";
import locationIcon from "@/assets/web-icon/footer-location.svg";
import phoneIcon from "@/assets/web-icon/footer-phone.svg";
import mailIcon from "@/assets/web-icon/footer-email.svg";
import quoteLeft from "@/assets/web-icon/quote-left.svg";
import quoteRight from "@/assets/web-icon/quote-right.svg";

export default function JuboV2Page1({ data }) {
  const { church } = useChurch();
  const printMode = useContext(JuboPrintModeContext);
  const bgImage = church.profile?.representativeImageUrl;

  return (
    <div className="w-full h-full bg-white flex flex-col overflow-hidden">
      {/* 상단: 이미지 (360px 고정, Figma 493/1372 비율) — 대비를 낮춘 흑백 예배 사진, 없으면 배경색 */}
      <div
        className="h-[var(--size-360)] rounded-3 flex-shrink-0 bg-cover bg-center bg-primary-darker"
        style={bgImage ? { backgroundImage: `url('${bgImage}')`, filter: "grayscale(100%) contrast(70%)" } : undefined}
      />

      {/* 하단: 콘텐츠 영역 (235px = 595 - 360) */}
      <div className="flex-1 flex overflow-hidden">
        {/* 왼쪽: 정보 박스들 (235px) */}
        <div className="w-[var(--size-235)] flex flex-col flex-shrink-0">
          {/* 미션 섹션 (bg-[#eceef3] - 밝은 회색 블루) */}
          <div className="bg-blue-1 rounded-3 p-4 flex-1 flex flex-col items-center justify-center">
            <div className="text-caption text-grey-6 text-xs mb-4 font-semibold">MISSION</div>
            <div className="text-lg font-medium text-grey-12 text-center leading-snug space-y-2" style={{ fontFamily: '"Gowun Batang", serif' }}>
              {church.slogan?.missions?.split(',').map((line, i) => (
                <div key={i}>{line.trim()}</div>
              ))}
            </div>
          </div>

          {/* 교회 정보 섹션 (bg-[#7d8daf] - 회색 블루) */}
          <div className="bg-blue-4 text-white rounded-3 p-3 flex-1 overflow-y-auto flex flex-col items-center justify-center">
            <div className="font-semibold text-lg mb-3 text-center">{church.website}</div>
            <div className="space-y-3 text-field-desc text-center max-w-[var(--size-150)]">
              <div className="flex gap-1.5 items-center justify-center">
                <img src={locationIcon} alt="위치" className="w-4 h-4 flex-shrink-0" style={{ filter: 'brightness(0) invert(1)' }} />
                <span className="line-clamp-2 text-xs">{church.address}</span>
              </div>
              <div className="flex gap-1.5 items-center justify-center">
                <img src={phoneIcon} alt="전화" className="w-4 h-4 flex-shrink-0" style={{ filter: 'brightness(0) invert(1)' }} />
                <div className="text-xs">
                  <div>
                    T. {printMode ? church.tel : <a href={telHref(church.tel)}>{church.tel}</a>}
                  </div>
                  <div>
                    F. {printMode ? church.fax : <a href={telHref(church.fax)}>{church.fax}</a>}
                  </div>
                </div>
              </div>
              <div className="flex gap-1.5 items-center justify-center">
                <img src={mailIcon} alt="이메일" className="w-4 h-4 flex-shrink-0" style={{ filter: 'brightness(0) invert(1)' }} />
                {printMode ? (
                  <span className="truncate text-xs">{church.email}</span>
                ) : (
                  <a href={mailtoHref(church.email)} className="truncate text-xs">
                    {church.email}
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* 오른쪽: 메인 콘텐츠 (남은 공간) */}
        <div className="flex-1 flex flex-col justify-between relative">
          {/* 날짜 - 오른쪽 위에 띠 모양 */}
          <div className="self-end pr-3">
            <div
              className="text-xs text-primary font-semibold px-3 py-2 bg-bluegrey-2"
              style={{ borderBottomLeftRadius: 'var(--size-8)', borderBottomRightRadius: 'var(--size-8)' }}
            >
              {data?.dateLabel || "연/월/일"}
            </div>
          </div>

          {/* 표어 - 왼쪽 정렬, 위 아래 rounded 띠 */}
          <div className="flex-1 flex flex-col justify-center gap-2 px-3">
            <div className="inline-flex items-center gap-2 w-fit">
              <div className="w-1 h-4 bg-primary/30 rounded" />
              <span className="text-xs text-grey-6 font-semibold">{church.slogan?.year}년 표어</span>
            </div>

            {/* 큰 제목 - quote 아이콘 포함 */}
            <div
              className="relative flex items-center justify-center bg-bluegrey-1 py-20 px-3 mt-2"
              style={{ borderTopRightRadius: 'var(--size-40)', borderBottomLeftRadius: 'var(--size-40)' }}
            >
              <img src={quoteLeft} alt="" className="absolute w-6 h-6 flex-shrink-0" style={{ top: 'var(--size-30)', left: 'var(--size-30)' }} />
              <div className="text-headline-3 font-semibold text-grey-12 text-center leading-snug max-w-[var(--size-250)] break-words whitespace-pre-wrap" style={{ fontFamily: '"Gowun Batang", serif' }}>
                {church.slogan?.title}
              </div>
              <img src={quoteRight} alt="" className="absolute w-6 h-6 flex-shrink-0" style={{ bottom: 'var(--size-30)', right: 'var(--size-30)' }} />
            </div>
          </div>

          {/* 로고 - 크기 증대 */}
          <div className="flex justify-center pb-4">
            {church.logos?.horizontal ? (
              <img src={church.logos.horizontal} alt={church.name} className="h-9 mx-auto" />
            ) : (
              <span className="text-sm font-bold text-grey-10">{church.name}</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
