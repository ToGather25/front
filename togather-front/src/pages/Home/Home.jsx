import { Navigate } from "react-router";
import { useAuth } from "@/contexts/auth";
import MainBanner from "@/components/home/MainBanner";
import MenuCards from "@/components/home/MenuCards";
import FirstVisitSection from "@/components/home/FirstVisitSection";
import MessageSection from "@/components/home/MessageSection";
import NotificationSection from "@/components/home/NotificationSection";
import Direction from "@/components/home/Direction";
import SectionDots from "@/components/home/SectionDots";
import MobileHome from "@/pages/Home/MobileHome";

export default function Home() {
  const { currentUser } = useAuth();
  // 관리자로 로그인된 상태에서 기본 주소(/)로 들어오면 일반 홈 화면 대신 관리자
  // 모드로 바로 보낸다 — 로그인 직후(auth.jsx)와 같은 동작을 새로고침/재방문 시에도 유지.
  if (currentUser?.isAdmin) return <Navigate to="/admin" replace />;

  return (
    <>
      <div className="md:hidden">
        <MobileHome />
      </div>
      <div className="hidden md:flex md:flex-col">
        <div data-home-section data-dot="dark">
          <MainBanner />
        </div>
        <div data-home-section className="min-h-screen flex flex-col justify-center">
          <MenuCards />
        </div>
        <div data-home-section className="min-h-screen flex flex-col justify-center">
          <FirstVisitSection />
        </div>
        <div data-home-section className="min-h-screen flex flex-col justify-center">
          <MessageSection />
        </div>
        <div data-home-section className="min-h-screen flex flex-col justify-center">
          <NotificationSection />
        </div>
        <div
          data-home-section
          data-dot="dark"
          className="min-h-screen flex flex-col justify-center"
        >
          <Direction />
        </div>
        <SectionDots />
      </div>
    </>
  );
}
