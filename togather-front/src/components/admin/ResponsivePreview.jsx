import { useChurch } from "@/contexts/ChurchContext";

/**
 * 교회소개 편집기(Greeting/Vision/History/Staff/FloorGuide/Direction/Shuttle)의
 * 미리보기 전용 래퍼 — 이 섹션들은 공개 데스크톱 컴포넌트(`components/church/*.jsx`)와
 * 모바일 전용 마크업(`pages/Church/MobileChurch.jsx`의 *Tab 함수들)이 서로 다른
 * 컴포넌트 트리라, 데스크톱 컴포넌트 하나만 미리보기에 넣으면 모바일 폭에서도 그
 * 데스크톱 마크업이 그대로(혹은 깨진 채로) 보여 "실제 모바일 디자인이 아님" 문제가
 * 있었다. 실제 Church.jsx와 똑같이 둘 다 렌더해 md: 분기로 올바른 쪽만 보이게 한다.
 * 데스크톱 쪽 패딩도 Church.jsx의 콘텐츠 wrapper와 맞춰, 미리보기에서도 화면 가장자리에
 * 딱 붙지 않게 한다.
 *
 * @param {React.ComponentType<{church: object}>} mobile - MobileChurch.jsx의 export된 *Tab
 * @param {React.ComponentType} desktop - components/church/*.jsx (자체적으로 useChurch 사용)
 */
export default function ResponsivePreview({ mobile: Mobile, desktop: Desktop }) {
  const { church } = useChurch();
  return (
    <>
      <div className="md:hidden">
        <Mobile church={church} />
      </div>
      <div className="hidden md:block max-w-[var(--size-1400)] mx-auto px-4 pt-5 pb-15 md:px-8 md:pt-10 md:pb-25 lg:px-12 xl:px-16">
        <Desktop />
      </div>
    </>
  );
}
