import { NavLink, Outlet, useLocation, useNavigate } from "react-router";
import { AuthProvider, useAuth } from "@/contexts/auth";
import { useEffect, useState } from "react";
import IcoChart from "@/assets/web-icon/admin-chart-white.svg";
import IcoMonitor from "@/assets/web-icon/admin-monitor-white.svg";
import IcoChurchIntro from "@/assets/web-icon/admin-settings-white.svg";
import IcoBook from "@/assets/web-icon/admin-book-white.svg";
import IcoAnnounce from "@/assets/web-icon/admin-announcement-white.svg";
import IcoUsers from "@/assets/web-icon/admin-users-white.svg";
import IcoFile from "@/assets/web-icon/admin-file-white.svg";
import IcoGallery from "@/assets/web-icon/admin-gallery-white.svg";
import IcoSiteSettings from "@/assets/web-icon/admin-site-settings-white.svg";
import IcoCalendar from "@/assets/web-icon/mypage-calendar-white.svg";
import { WORSHIP_TABS, CHURCH_INTRO_TABS, MEMBER_TABS } from "@/constants/adminTabs";

const MENU = [
  { label: "대시보드", to: "/admin", end: true, icon: IcoChart },
  { label: "교적부 관리", to: "/admin/members", icon: IcoUsers, tabs: MEMBER_TABS },
  { label: "기도 / 상담 / 문의 답변", to: "/admin/inquiries", icon: IcoAnnounce },
  { label: "예배 및 설교 관리", to: "/admin/worship", icon: IcoBook, tabs: WORSHIP_TABS },
  { label: "스마트 주보 관리", to: "/admin/jubo", icon: IcoFile },
  { label: "교회일정 관리", to: "/admin/events", icon: IcoCalendar },
  { label: "공지사항 관리", to: "/admin/notices", icon: IcoAnnounce },
  { label: "갤러리 관리", to: "/admin/gallery", icon: IcoGallery },
  { label: "메인 페이지 관리", to: "/admin/main", icon: IcoMonitor },
  {
    label: "교회 콘텐츠 관리",
    to: "/admin/church-intro",
    icon: IcoChurchIntro,
    tabs: CHURCH_INTRO_TABS,
  },
  { label: "메뉴 관리", to: "/admin/menus", icon: IcoFile },
  { label: "사이트 기본 설정", to: "/admin/settings", icon: IcoSiteSettings },
];

function AdminGuard({ children }) {
  const { currentUser } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!currentUser?.isAdmin) {
      void navigate("/login", { replace: true });
    }
  }, [currentUser, navigate]);

  if (!currentUser?.isAdmin) return null;
  return children;
}

function AdminSidebarContent({ onNavigate }) {
  const location = useLocation();
  const currentTab = new URLSearchParams(location.search).get("tab");

  return (
    <>
      {/* Logo / title */}
      <div className="px-6 py-4 md:py-6 border-b" style={{ borderColor: "rgba(255,255,255,.08)" }}>
        <div className="flex items-center gap-2.5">
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center"
            style={{ background: "rgba(255,255,255,.12)" }}
          >
            <svg width="16" height="16" fill="none" stroke="white" strokeWidth="2" viewBox="0 0 24 24">
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z" />
            </svg>
          </div>
          <div>
            <p className="text-[length:var(--size-11)] font-semibold text-white/50 leading-none mb-1.5">ToGather</p>
            <p className="text-[length:var(--size-13)] font-bold text-white leading-none">관리자 모드</p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 py-4 px-3 flex flex-col gap-0.5 overflow-y-auto">
        {MENU.map((item) => {
          const isParentActive = location.pathname === item.to;
          return (
            <div key={item.to}>
              <NavLink
                to={item.to}
                end={item.end}
                onClick={onNavigate}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-lg text-[length:var(--size-13)] font-medium transition-colors ${
                    isActive ? "bg-white/10 text-white" : "text-white/55 hover:text-white hover:bg-white/8"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <img
                      src={item.icon}
                      className={`w-[var(--size-18)] h-[var(--size-18)] shrink-0 transition-opacity ${isActive ? "opacity-100" : "opacity-55"}`}
                      alt=""
                    />
                    {item.label}
                  </>
                )}
              </NavLink>

              {/* 탭이 있는 메뉴는 현재 그 화면에 있을 때만 하위 탭을 depth로 펼쳐 보여준다 */}
              {item.tabs && isParentActive && (
                <div className="flex flex-col gap-0.5 mt-0.5 mb-1">
                  {item.tabs.map((tab, i) => {
                    const active = currentTab ? currentTab === tab : i === 0;
                    return (
                      <NavLink
                        key={tab}
                        to={{ pathname: item.to, search: `?tab=${encodeURIComponent(tab)}` }}
                        onClick={onNavigate}
                        className={`ml-4 pl-8.5 pr-3 py-2 rounded-lg text-[length:var(--size-12)] font-medium transition-colors ${
                          active ? "bg-white/10 text-white" : "text-white/45 hover:text-white hover:bg-white/8"
                        }`}
                      >
                        {tab}
                      </NavLink>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>
    </>
  );
}

function AdminLayoutInner() {
  const { currentUser, logout } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    if (drawerOpen) document.body.style.overflow = "hidden";
    else document.body.style.overflow = "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [drawerOpen]);

  return (
    <AdminGuard>
      <div className="min-h-screen flex" style={{ background: "#f4f6fb" }}>
        {/* Sidebar — 데스크톱은 항상 보이고, 모바일은 햄버거로 여닫는 드로어 */}
        <aside
          className="hidden md:flex w-[var(--size-220)] shrink-0 flex-col min-h-screen"
          style={{ background: "#1a2540" }}
        >
          <AdminSidebarContent />
        </aside>

        <div
          className={`fixed inset-0 z-[60] bg-black/40 md:hidden transition-opacity duration-300 ${
            drawerOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
          }`}
          onClick={() => setDrawerOpen(false)}
        />
        <aside
          className={`fixed top-0 left-0 bottom-0 z-[70] w-[var(--size-260)] flex flex-col shadow-2xl transition-transform duration-300 md:hidden ${
            drawerOpen ? "translate-x-0" : "-translate-x-full"
          }`}
          style={{ background: "#1a2540" }}
        >
          <AdminSidebarContent onNavigate={() => setDrawerOpen(false)} />
        </aside>

        {/* Main */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Top bar */}
          <header className="h-16 md:h-20 bg-white border-b border-grey-3 flex items-center justify-between px-4 md:px-8 shrink-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="관리자 메뉴 열기"
              className="md:hidden p-2 -ml-2 text-grey-8"
            >
              <svg width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <span className="hidden md:block" />
            <div className="flex items-center gap-2 md:gap-3">
              <span className="hidden sm:inline text-body-4 text-grey-8">
                <strong className="text-grey-11">{currentUser?.name}</strong> 님
              </span>
              <button
                onClick={logout}
                className="px-3 py-1.5 md:px-4 md:py-2 rounded-full border border-grey-3 text-body-5 md:text-body-4 font-medium text-grey-7 hover:border-grey-5 hover:text-grey-9 transition-colors"
              >
                로그아웃
              </button>
            </div>
          </header>

          {/* Content */}
          <main className="flex-1 p-4 md:p-8 min-w-0 overflow-x-hidden">
            <Outlet />
          </main>
        </div>
      </div>
    </AdminGuard>
  );
}

export default function AdminLayout() {
  return (
    <AuthProvider>
      <AdminLayoutInner />
    </AuthProvider>
  );
}
