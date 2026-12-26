import { useEffect, useState } from "react";
import DevicePreviewFrame from "./DevicePreviewFrame";
import SectionPreviewFrame from "./SectionPreviewFrame";
import IcoClose from "@/assets/web-icon/popup-close.svg";

const MOBILE_BREAKPOINT = 768;

/**
 * 미리보기 버튼을 누르면 뜨는 팝업. 관리자 화면 자체가 데스크톱 폭일 때는 웹사이트/모바일
 * 폭을 나란히 보여주고, 관리자가 모바일 기기로 접속했을 때는 모바일 미리보기 하나만 보여준다
 * — 좁은 화면에 두 프레임을 동시에 넣으면 찌그러져서 의미가 없기 때문.
 */
export default function PreviewModal({ overrides, preview, onClose }) {
  const [viewerIsMobile, setViewerIsMobile] = useState(
    () => window.innerWidth < MOBILE_BREAKPOINT,
  );
  const [mobileFrameWidth, setMobileFrameWidth] = useState(() =>
    Math.min(390, window.innerWidth - 56),
  );

  useEffect(() => {
    document.body.style.overflow = "hidden";
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    const handleResize = () => {
      setViewerIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
      setMobileFrameWidth(Math.min(390, window.innerWidth - 56));
    };
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", handleResize);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", handleResize);
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center bg-black/50 p-3 md:p-6"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl max-w-[95vw] max-h-[92vh] overflow-auto p-4 md:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4 md:mb-5">
          <h2 className="text-body-3 md:text-sub-tit-4 font-bold text-grey-10">
            미리보기
          </h2>
          <button
            onClick={onClose}
            aria-label="닫기"
            className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-grey-1 transition-colors"
          >
            <img src={IcoClose} className="w-4 h-4" alt="" />
          </button>
        </div>

        {viewerIsMobile ? (
          <div className="border border-grey-2 rounded-xl overflow-hidden mx-auto w-fit">
            <DevicePreviewFrame width={mobileFrameWidth} height={700}>
              <SectionPreviewFrame overrides={overrides}>
                {preview}
              </SectionPreviewFrame>
            </DevicePreviewFrame>
          </div>
        ) : (
          <div className="flex gap-6 items-start">
            <div>
              <p className="text-body-5 font-semibold text-grey-6 mb-2 text-center">
                웹사이트
              </p>
              <div className="border border-grey-2 rounded-xl overflow-hidden">
                <DevicePreviewFrame width={1024} height={700}>
                  <SectionPreviewFrame overrides={overrides}>
                    {preview}
                  </SectionPreviewFrame>
                </DevicePreviewFrame>
              </div>
            </div>

            <div>
              <p className="text-body-5 font-semibold text-grey-6 mb-2 text-center">
                모바일
              </p>
              <div className="border border-grey-2 rounded-xl overflow-hidden">
                <DevicePreviewFrame width={390} height={700}>
                  <SectionPreviewFrame overrides={overrides}>
                    {preview}
                  </SectionPreviewFrame>
                </DevicePreviewFrame>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
