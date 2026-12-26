import { useState } from "react";
import { useNavigate } from "react-router";
import IcoChurchDefault from "@/assets/web-icon/church-default.svg";
import IcoChurchHover from "@/assets/web-icon/church-hover.svg";
import IcoAnnouncementDefault from "@/assets/web-icon/annotation-check-default.svg";
import IcoAnnouncementHover from "@/assets/web-icon/annotation-check-hover.svg";
import IcoNotiDefault from "@/assets/web-icon/notification-text-default.svg";
import IcoNotiHover from "@/assets/web-icon/notification-text-hover.svg";
import IcoBookDefault from "@/assets/web-icon/book-open-default.svg";
import IcoBookHover from "@/assets/web-icon/book-open-hover.svg";

export default function MenuCards() {
  const navigate = useNavigate();
  const [hoveredId, setHoveredId] = useState(null);

  const menus = [
    {
      id: 1,
      title: "교회소개",
      iconDefault: IcoChurchDefault,
      iconHover: IcoChurchHover,
      href: "/교회소개",
    },
    {
      id: 2,
      title: "일정 ∙ 소식",
      iconDefault: IcoAnnouncementDefault,
      iconHover: IcoAnnouncementHover,
      href: "/교회행사",
    },
    {
      id: 3,
      title: "스마트 주보",
      iconDefault: IcoNotiDefault,
      iconHover: IcoNotiHover,
      href: "/주보",
    },
    {
      id: 4,
      title: "성경 타자",
      iconDefault: IcoBookDefault,
      iconHover: IcoBookHover,
      href: "/말씀/쓰기",
    },
  ];

  return (
    <div className="py-30 short:py-10 w-full">
      <div className="max-w-[var(--size-1120)] mx-auto px-8 lg:px-12 xl:px-16 flex gap-6">
        {menus.map((menu) => {
          const isHovered = hoveredId === menu.id;
          return (
            <button
              key={menu.id}
              onClick={() => navigate(menu.href)}
              onMouseEnter={() => setHoveredId(menu.id)}
              onMouseLeave={() => setHoveredId(null)}
              className={`flex-1 h-[var(--size-190)] short:h-[var(--size-130)] rounded-3xl p-5 short:p-3 flex flex-col gap-5 short:gap-2 items-center justify-center transition-all ${
                isHovered
                  ? "bg-primary text-white"
                  : "bg-white text-grey-11"
              }`}
              style={{
                boxShadow: isHovered
                  ? "var(--shadow-menu-card-hover)"
                  : "var(--shadow-menu-card)"
              }}
            >
              <div
                className={`p-4 short:p-2.5 rounded-2xl ${
                  isHovered ? "bg-white/15" : "bg-bluegrey-1"
                }`}
              >
                <img
                  src={isHovered ? menu.iconHover : menu.iconDefault}
                  alt={menu.title}
                  className="w-[var(--size-34)] h-[var(--size-34)] short:w-[var(--size-24)] short:h-[var(--size-24)]"
                />
              </div>
              <h3
                className={`text-sub-tit-3 short:text-sub-tit-5 font-medium ${
                  isHovered ? "text-white" : "text-grey-11"
                }`}
              >
                {menu.title}
              </h3>
            </button>
          );
        })}
      </div>
    </div>
  );
}
