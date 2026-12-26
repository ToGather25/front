import { Link } from "react-router";
import { useChurch } from "@/contexts/ChurchContext";
import { telHref, mailtoHref } from "@/utils/contactLinks";
import FooterLocation from "@/assets/web-icon/footer-location.svg";
import FooterPhone from "@/assets/web-icon/footer-phone.svg";
import FooterEmail from "@/assets/web-icon/footer-email.svg";
import ChurchLogo from "@/components/common/ChurchLogo";

export default function Footer({ isHome = false }) {
  const { church } = useChurch();

  const bgClass = isHome ? "bg-primary-darker" : "bg-bluegrey-1";
  const textColorClass = isHome ? "text-white" : "text-grey-10";
  const linkColorClass = isHome ? "hover:text-white/80" : "hover:text-blue-7";
  const bodyColorClass = isHome ? "text-white/80" : "text-grey-9";
  const snsBorderClass = isHome ? "border-white/30" : "border-bluegrey-4";
  const snsColorClass = isHome
    ? "text-white/60 hover:text-white"
    : "text-grey-7 hover:text-primary";

  return (
    <>
      {/* Desktop Footer (md 이상에서만 표시) */}
      <footer className={`${bgClass} hidden md:block`}>
        <div className="relative max-w-[var(--size-1440)] mx-auto px-8 lg:px-16 xl:px-20 pt-10 pb-16">
          <div className="flex gap-16 items-start">
            <div className="flex items-center gap-2.5 h-[var(--size-52)]">
              <ChurchLogo
                variant={isHome ? "horizontalDark" : "horizontal"}
                className="h-30 w-30 object-contain"
                alt={`${church.name} 로고`}
              />
            </div>
            <div className="flex flex-col gap-5 py-2">
              <div className={`flex items-center gap-10 text-body-2 font-bold ${textColorClass}`}>
                <Link
                  to="/privacy"
                  className={`font-extrabold transition-colors ${linkColorClass}`}
                >
                  개인정보취급방침
                </Link>
                <Link to="/terms" className={`transition-colors ${linkColorClass}`}>
                  이용 약관
                </Link>
                <a
                  href="https://project-dclfa.vercel.app"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`transition-colors ${linkColorClass}`}
                >
                  ToGather 사이트 문의
                </a>
              </div>
              <div className="flex flex-col gap-2.5">
                <div className={`flex items-center gap-10 text-body-3 ${bodyColorClass}`}>
                  <div className="flex items-center gap-2">
                    <img
                      src={FooterLocation}
                      className={`w-5 h-5 shrink-0 ${isHome ? "invert brightness-0" : ""}`}
                      alt=""
                    />
                    <span>{church.address}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <img
                      src={FooterPhone}
                      className={`w-5 h-5 shrink-0 ${isHome ? "invert brightness-0" : ""}`}
                      alt=""
                    />
                    <a href={telHref(church.tel)} className={`transition-colors ${linkColorClass}`}>
                      TEL <strong>{church.tel}</strong>
                    </a>
                    {church.fax && (
                      <>
                        <span className={isHome ? "text-white/40" : "text-grey-5"}>|</span>
                        <a
                          href={telHref(church.fax)}
                          className={`transition-colors ${linkColorClass}`}
                        >
                          FAX <strong>{church.fax}</strong>
                        </a>
                      </>
                    )}
                  </div>
                </div>
                {church.email && (
                  <div className={`flex items-center gap-2 text-body-3 ${bodyColorClass}`}>
                    <img
                      src={FooterEmail}
                      className={`w-5 h-5 shrink-0 ${isHome ? "invert brightness-0" : ""}`}
                      alt=""
                    />
                    <a
                      href={mailtoHref(church.email)}
                      className={`transition-colors ${linkColorClass}`}
                    >
                      {church.email}
                    </a>
                  </div>
                )}
                <span className={`text-body-4 ${bodyColorClass}`}>
                  Powered by ToGather · Copyright © ToGather All rights reserved.
                </span>
              </div>
            </div>
          </div>

          <div className="absolute right-15 bottom-8 flex items-center gap-3">
            {church.social?.youtube && (
              <a
                href={church.social.youtube}
                aria-label="YouTube"
                target="_blank"
                rel="noopener noreferrer"
                className={`w-9 h-9 rounded-xl border ${snsBorderClass} flex items-center justify-center ${snsColorClass} transition-colors`}
              >
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M23.498 6.186a3.016 3.016 0 00-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 00.502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 002.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 002.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                </svg>
              </a>
            )}
            {church.social?.instagram && (
              <a
                href={church.social.instagram}
                aria-label="Instagram"
                target="_blank"
                rel="noopener noreferrer"
                className={`w-9 h-9 rounded-xl border ${snsBorderClass} flex items-center justify-center ${snsColorClass} transition-colors`}
              >
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  viewBox="0 0 24 24"
                >
                  <rect x="3" y="3" width="18" height="18" rx="5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle cx="17.3" cy="6.7" r="1" fill="currentColor" stroke="none" />
                </svg>
              </a>
            )}
            {church.social?.facebook && (
              <a
                href={church.social.facebook}
                aria-label="Facebook"
                target="_blank"
                rel="noopener noreferrer"
                className={`w-9 h-9 rounded-xl border ${snsBorderClass} flex items-center justify-center ${snsColorClass} transition-colors`}
              >
                <span className="text-lg font-bold">f</span>
              </a>
            )}
          </div>
        </div>
      </footer>

      {/* Mobile Footer (md 미만에서만 표시) */}
      <footer className="bg-bluegrey-2 border-t border-bluegrey-3 md:hidden pb-[calc(var(--bottom-nav-h)-var(--size-10))]">
        <div className="flex flex-col items-start gap-4 px-6 py-4">
          {/* 로고 */}
          <Link to="/">
            <ChurchLogo className="h-6 w-auto object-contain" alt={`${church.name} 로고`} />
          </Link>

          {/* 약관 */}
          <div className="flex items-center flex-wrap gap-x-3 gap-y-2 text-[length:var(--size-13)] font-caption text-grey-7">
            <Link
              to="/privacy"
              className="font-semibold text-grey-9 hover:text-primary transition-colors"
            >
              개인정보취급방침
            </Link>
            <span className="w-px h-3 bg-bluegrey-3" />
            <Link to="/terms" className="font-semibold text-grey-9 hover:text-primary transition-colors">
              이용 약관
            </Link>
            <span className="w-px h-3 bg-bluegrey-3" />
            <a
              href="https://project-dclfa.vercel.app"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-grey-9 hover:text-primary transition-colors"
            >
              ToGather 사이트 문의
            </a>
          </div>

          {/* 교회 정보 + SNS 아이콘 (2열) */}
          <div className="w-full flex items-start justify-between gap-4">
            <div className="min-w-0 flex flex-col items-start gap-1.5 text-[length:var(--size-12)] text-grey-6 text-left break-words">
              <span>{church.address}</span>
              <span>
                <a href={telHref(church.tel)} className="hover:text-primary transition-colors">
                  TEL {church.tel}
                </a>
                {church.fax && (
                  <>
                    {" · "}
                    <a href={telHref(church.fax)} className="hover:text-primary transition-colors">
                      FAX {church.fax}
                    </a>
                  </>
                )}
              </span>
              {church.email && (
                <a
                  href={mailtoHref(church.email)}
                  className="hover:text-primary transition-colors"
                >
                  {church.email}
                </a>
              )}
              <span>Powered by ToGather · Copyright © ToGather All rights reserved.</span>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              {church.social?.youtube && (
                <a
                  href={church.social.youtube}
                  aria-label="YouTube"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-9 h-9 rounded-xl border border-bluegrey-4 flex items-center justify-center text-grey-7 hover:text-primary transition-colors"
                >
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M23.498 6.186a3.016 3.016 0 00-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 00.502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 002.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 002.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                  </svg>
                </a>
              )}
              {church.social?.instagram && (
                <a
                  href={church.social.instagram}
                  aria-label="Instagram"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-9 h-9 rounded-xl border border-bluegrey-4 flex items-center justify-center text-grey-7 hover:text-primary transition-colors"
                >
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    viewBox="0 0 24 24"
                  >
                    <rect x="3" y="3" width="18" height="18" rx="5" />
                    <circle cx="12" cy="12" r="4" />
                    <circle cx="17.3" cy="6.7" r="1" fill="currentColor" stroke="none" />
                  </svg>
                </a>
              )}
              {church.social?.facebook && (
                <a
                  href={church.social.facebook}
                  aria-label="Facebook"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-9 h-9 rounded-xl border border-bluegrey-4 flex items-center justify-center text-grey-7 hover:text-primary transition-colors"
                >
                  <span className="text-sm font-bold">f</span>
                </a>
              )}
            </div>
          </div>
        </div>
      </footer>
    </>
  );
}
