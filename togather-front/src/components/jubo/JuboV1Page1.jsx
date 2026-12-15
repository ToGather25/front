import { useContext } from "react";
import { Link } from "react-router";
import { useChurch } from "@/contexts/ChurchContext";
import { JuboV1SectionBar, JuboV1Footer } from "./shared.v1";
import { parseScriptureRef } from "@/utils/bibleVerse";
import { JuboPrintModeContext } from "./juboPrintMode";
import MemberNameLink from "@/components/common/MemberNameLink";

/** 예배 순서표 한 열(1부/2부 등) — 왼쪽 라벨 칸 + 오른쪽 값 칸. "성경봉독" 행은 해당
 * 구절로 바로 이동하는 링크로 렌더한다(인쇄 모드에서는 일반 텍스트). */
function OrderColumn({ label, order, sermon }) {
  const printMode = useContext(JuboPrintModeContext);
  return (
    <div className="flex-1 min-h-0 flex flex-col border border-blue-3 min-w-0">
      <div className="shrink-0 bg-blue-3 text-white text-[length:var(--size-10)] font-bold text-center py-1.5">
        {label}
      </div>
      <div className="flex-1 flex flex-col">
        {(order ?? []).map(({ role, name, memberId }, i) => {
          const isScripture = role?.replace(/\s/g, "") === "성경봉독";
          const scripture = isScripture ? parseScriptureRef(name) : null;
          const isSermon = ["설교", "말씀"].includes(role?.replace(/\s/g, ""));
          // "설교" 행의 name은 설교자 이름만 들어와야 하는데, 교회에 따라 "설교 제목 /
          // 설교자"를 통째로 입력해버리기도 한다 — sermon.title이 있으면 그걸 쓰고
          // name에서는 마지막 "/" 뒤쪽(설교자 이름)만 취해 제목이 중복되지 않게 한다.
          const displayName =
            isSermon && sermon?.title
              ? `${sermon.title} / ${name?.includes("/") ? name.split("/").pop().trim() : name}`
              : name;
          return (
            <div
              key={i}
              className="flex-1 flex items-center border-b border-blue-2 last:border-b-0 text-[length:var(--size-10)]"
            >
              <div className="w-16 h-full shrink-0 bg-blue-1 text-grey-8 font-bold flex items-center justify-center text-center">
                {role}
              </div>
              {scripture && !printMode ? (
                <Link
                  to="/말씀/읽기"
                  state={scripture}
                  className="flex-1 flex items-center justify-center text-center whitespace-pre-line px-1 text-blue-6 underline"
                >
                  {name}
                </Link>
              ) : !isSermon && memberId && !printMode ? (
                <MemberNameLink
                  memberId={memberId}
                  name={displayName}
                  className="flex-1 flex items-center justify-center text-center whitespace-pre-line px-1 hover:text-primary transition-colors"
                />
              ) : (
                <div className="flex-1 flex items-center justify-center text-center whitespace-pre-line px-1">
                  {displayName}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function JuboV1Page1({ data }) {
  const { church } = useChurch();
  const printMode = useContext(JuboPrintModeContext);
  const sections = data?.sections;
  const services = sections?.worshipServices ?? [];
  const orderMap = sections?.worshipOrder ?? {};
  const volunteer = sections?.volunteer ?? [];
  const sermon = sections?.sermonNote;
  const mainServices = services.slice(0, 2);

  const founded = church.history?.foundedDate || church.history?.foundedYear;
  const bgImage = church.profile?.representativeImageUrl;

  return (
    <div className="w-full h-full bg-white flex flex-col overflow-hidden">
      {/* 표지 배너 — 대비를 낮춘 흑백 예배 사진 위에 표어/말씀, 없으면 배경색 */}
      <div className="relative h-[var(--size-190)] shrink-0 overflow-hidden flex flex-col items-center justify-center text-center text-white px-6 py-4 gap-1.5 bg-primary-darker">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={
            bgImage
              ? { backgroundImage: `url('${bgImage}')`, filter: "grayscale(100%) contrast(70%)" }
              : undefined
          }
        />
        <div className="absolute inset-0 bg-blue-10/50" />
        <div className="absolute top-0 inset-x-0 flex items-center justify-between px-4 py-2 text-[length:var(--size-10)] opacity-90">
          <span>{founded ? `SINCE ${founded}` : ""}</span>
          <span>{data?.dateLabel ? `주후 ${data.dateLabel}` : ""}</span>
        </div>
        <p className="relative text-[length:var(--size-11)] tracking-widest opacity-80">
          {church.denomination} · {church.name}
        </p>
        <p
          className="relative text-2xl font-semibold whitespace-pre-line leading-snug"
          style={{ fontFamily: '"Gowun Batang", serif' }}
        >
          {sermon?.title || "설교 제목"}
        </p>
        <p className="relative -mt-2 text-[length:var(--size-10)] leading-relaxed opacity-90 whitespace-pre-line">
          {sermon?.scripture || ""}
        </p>
        {church.slogan?.title && (
          <p className="relative text-[length:var(--size-15)] font-semibold mt-1.5">
            {church.slogan.title}
          </p>
        )}
        {church.slogan?.scripture && (
          <p className="px-18 relative text-[length:var(--size-11)] leading-relaxed opacity-90">
            {church.slogan.scripture}
          </p>
        )}
      </div>

      <div className="flex-1 min-h-0 flex flex-col px-5 pt-3 pb-4 gap-3">
        <JuboV1SectionBar
          title="주일예배"
          right="하나님은 영이시니 예배하는 자가 영과 진리로 예배할지니라 (요4:24)"
        />
        {mainServices.length === 0 ? (
          <p className="flex-[8] min-h-0 flex items-center justify-center text-xs text-grey-6 border border-blue-3">
            정보 없음
          </p>
        ) : (
          <div className="flex-[9] min-h-0 flex gap-2 overflow-hidden text-[length:var(--size-10)]">
            {mainServices.map((s) => (
              <OrderColumn
                key={s.label}
                label={s.label}
                order={orderMap[s.label]}
                sermon={sermon}
              />
            ))}
          </div>
        )}
        <p className="shrink-0 text-[length:var(--size-9)] text-grey-6">* 표는 일어서서</p>

        <JuboV1SectionBar title="다음주 예배위원" />
        {volunteer.length === 0 ? (
          <p className="flex-[1] min-h-0 flex items-center justify-center text-xs text-grey-6 border border-blue-3">
            정보 없음
          </p>
        ) : (
          <div className="flex-[1] min-h-0 overflow-hidden flex border border-blue-3 text-[length:var(--size-10)]">
            {volunteer.map(({ role, part2, part2MemberId }) => (
              <div
                key={role}
                className="flex-1 flex flex-col border-r border-blue-2 last:border-r-0"
              >
                <div className="shrink-0 bg-blue-1 text-grey-8 font-bold text-center py-1">
                  {role}
                </div>
                {part2MemberId && !printMode ? (
                  <MemberNameLink
                    memberId={part2MemberId}
                    name={part2 || "-"}
                    className="flex-1 flex items-center justify-center text-center truncate px-0.5 hover:text-primary transition-colors"
                  />
                ) : (
                  <div className="flex-1 flex items-center justify-center text-center truncate px-0.5">
                    {part2 || "-"}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <JuboV1Footer church={church} />
    </div>
  );
}
