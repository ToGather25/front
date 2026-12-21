import MemberNameLink from "@/components/common/MemberNameLink";
import { useState } from "react";
import { Link } from "react-router";
import MobilePageHeader from "@/components/common/MobilePageHeader";
import FallbackImage from "@/components/church/FallbackImage";

function Icon({ d, size = 16, strokeWidth = 1.8, className = "" }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={d} />
    </svg>
  );
}

function SectionCard({ title, children }) {
  return (
    <div className="bg-white rounded-2xl p-4 shadow-[var(--shadow-card-xs)]">
      <h3 className="flex items-center gap-2 text-body-3 font-bold text-grey-11 mb-3">
        <span className="w-1 h-4 rounded-full bg-primary inline-block" />
        {title}
      </h3>
      {children}
    </div>
  );
}

export default function MobileSundaySchool({ departments, dept, onSelect, galleryName }) {
  const [open, setOpen] = useState(false);
  const pickerList = [...departments];

  return (
    <div>
      <MobilePageHeader title="주일 학교" />

      <div className="px-4 pt-5 pb-10 flex flex-col gap-4">
        <div className="relative flex items-center justify-between">
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="flex items-center gap-1 text-sub-tit-5 font-bold text-grey-11"
          >
            {dept.key}
            <Icon d="M6 9l6 6 6-6" size={18} className={`transition-transform ${open ? "rotate-180" : ""}`} />
          </button>
          {dept.ageRange && (
            <span className="shrink-0 px-2.5 py-1 rounded-full bg-blue-1 text-blue-7 text-body-6 font-semibold">
              {dept.ageRange}
            </span>
          )}

          {open && (
            <>
              <button
                type="button"
                aria-label="닫기"
                onClick={() => setOpen(false)}
                className="fixed inset-0 z-30"
              />
              <div className="absolute left-0 top-full mt-1 z-40 w-40 bg-white border border-bluegrey-2 rounded-xl shadow-lg py-1">
                {pickerList.map((d) => (
                  <button
                    key={d.key}
                    type="button"
                    onClick={() => {
                      onSelect(d.key);
                      setOpen(false);
                    }}
                    className={`w-full text-left px-4 py-2.5 text-body-4 ${
                      d.key === dept.key ? "font-bold text-grey-11" : "text-grey-8"
                    }`}
                  >
                    {d.key}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        <div className="bg-white rounded-2xl p-4 shadow-[var(--shadow-card-xs)] flex flex-col gap-3">
          {dept.vision && <p className="text-body-3 text-blue-7 font-bold">"{dept.vision}"</p>}
          <Link
            to={`/갤러리?community=${encodeURIComponent(galleryName)}`}
            className="block"
          >
            <FallbackImage
              src={dept.bgImage}
              alt={dept.key}
              className="w-full h-28 rounded-xl object-cover"
              fallback={
                <div className="w-full h-28 rounded-xl bg-grey-2 flex items-center justify-center text-body-5 text-grey-5">
                  부서 사진
                </div>
              }
            />
          </Link>
          {dept.description && (
            <p className="text-body-5 text-grey-7 whitespace-pre-line leading-relaxed">
              {dept.description}
            </p>
          )}
        </div>

        {(dept.worship?.time || dept.worship?.location) && (
          <SectionCard title="예배 안내">
            <div className="flex flex-col gap-2 text-body-5 text-grey-8">
              {dept.worship.time && (
                <div className="flex items-center gap-1.5">
                  <Icon d="M12 7v5l3 3M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" className="shrink-0 text-grey-5" />
                  시간: {dept.worship.time}
                </div>
              )}
              {dept.worship.location && (
                <div className="flex items-center gap-1.5">
                  <Icon
                    d="M12 21s7-6.5 7-11.5A7 7 0 0 0 5 9.5C5 14.5 12 21 12 21Z M12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z"
                    className="shrink-0 text-grey-5"
                  />
                  장소: {dept.worship.location}
                </div>
              )}
            </div>
          </SectionCard>
        )}

        {dept.pastor?.name && (
          <SectionCard title="담당 교역자">
            <div className="flex items-center gap-3">
              <FallbackImage
                src={dept.pastor.image}
                alt={dept.pastor.name}
                className="w-11 h-11 rounded-full object-cover shrink-0"
                fallback={<div className="w-11 h-11 rounded-full bg-grey-3 shrink-0" />}
              />
              <div>
                <p className="text-body-4 font-semibold text-grey-10"><MemberNameLink memberId={dept.pastor.memberId} name={dept.pastor.name} /></p>
                {dept.pastor.tel && <p className="text-body-6 text-grey-6">{dept.pastor.tel}</p>}
              </div>
            </div>
          </SectionCard>
        )}

        {dept.activities?.length > 0 && (
          <SectionCard title="주요 활동">
            <ul className="flex flex-col gap-2">
              {dept.activities.map((act) => (
                <li key={act} className="flex items-center gap-1.5 text-body-5 text-grey-8">
                  - {act}
                </li>
              ))}
            </ul>
          </SectionCard>
        )}
      </div>
    </div>
  );
}
