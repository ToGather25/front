// version1(4페이지) 템플릿 전용 공통 조각 — Figma "주보 4개 ver." 기준.
// v2(shared.jsx)와는 시각 언어가 달라(섹션 바가 전체 폭을 채우는 진한 블루 바 등) 분리했다.
import { useContext } from "react";
import { JuboPrintModeContext } from "./juboPrintMode";
import { telHref } from "@/utils/contactLinks";
import MemberNameLink from "@/components/common/MemberNameLink";

/** 섹션 제목 — 전체 폭을 채우는 진한 블루 바. */
export function JuboV1SectionBar({ title, right }) {
  return (
    <div className="flex items-center justify-between gap-2 bg-blue-5 text-white px-4 py-2 w-full shrink-0">
      <h3 className="text-body-4 font-bold">{title}</h3>
      {right && <span className="text-[length:var(--size-11)] font-light opacity-90">{right}</span>}
    </div>
  );
}

/** 페이지 2·3 상단의 얇은 러닝 헤더 — 로고/교회명 + 날짜. */
export function JuboV1RunningHeader({ church, dateLabel }) {
  return (
    <div className="flex items-center justify-between border-b border-blue-2 px-2 py-3 shrink-0">
      <div className="flex items-center gap-2">
        {church.logos?.horizontal ? (
          <img src={church.logos.horizontal} alt={church.name} className="h-6" />
        ) : (
          <span className="text-xs font-bold text-grey-9">{church.name}</span>
        )}
      </div>
      <span className="text-xs text-grey-7">{dateLabel || ""}</span>
    </div>
  );
}

/** 페이지 1·4 하단 푸터 — 로고 + 담임목사/주소/연락처. */
export function JuboV1Footer({ church }) {
  const printMode = useContext(JuboPrintModeContext);
  const pastor = church.staff?.headPastor;
  const pastorName = pastor?.name || church.pastor;
  return (
    <div className="flex items-center justify-between gap-4 bg-blue-1 px-5 py-3.5 shrink-0">
      {church.logos?.horizontal ? (
        <img src={church.logos.horizontal} alt={church.name} className="h-7" />
      ) : (
        <span className="text-sm font-bold text-grey-9">{church.name}</span>
      )}
      <div className="text-right text-[length:var(--size-11)] leading-snug text-grey-9">
        <p className="font-bold text-xs">
          담임목사{" "}
          {printMode ? (
            pastorName
          ) : (
            <MemberNameLink memberId={pastor?.name ? pastor.memberId : null} name={pastorName} />
          )}
        </p>
        <p>{church.address}</p>
        <p>
          TEL {printMode ? church.tel : <a href={telHref(church.tel)}>{church.tel}</a>}
          {church.fax && (
            <>
              {" | FAX "}
              {printMode ? church.fax : <a href={telHref(church.fax)}>{church.fax}</a>}
            </>
          )}
        </p>
      </div>
    </div>
  );
}
