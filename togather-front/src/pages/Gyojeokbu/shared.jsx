// 교적부 목록(Gyojeokbu)과 상세 페이지(GyojeokbuDetail)가 함께 쓰는 조각.

export function Avatar({ name, size = "sm",photoUrl }) {
  const dim =
    size === "xl"
      ? "w-24 h-24 text-headline-4"
      : size === "lg"
        ? "w-16 h-16 text-sub-tit-2"
        : "w-9 h-9 text-body-3";
  return (
    <div className={`${dim} rounded-full flex items-center justify-center font-bold shrink-0 bg-blue-3 text-white`}>
      {photoUrl ? <img src={photoUrl} alt={`${name || "교인"} 사진`} className="w-full h-full object-cover rounded-full" onError={(event) => {event.currentTarget.hidden=true;}} /> : (name || "?").slice(0, 1)}
    </div>
  );
}

/** 역할별 파스텔 배지 색 — 정확히 일치하는 역할명이 없으면 부분 문자열로 매칭하고,
 * 그래도 없으면 기본 회색 톤을 쓴다. */
const ROLE_CHIP_STYLES = [
  [/안수집사|집사/, "bg-[#e3f5ea] text-[#2f9e5c]"],
  [/장로|권사/, "bg-[#fff1dd] text-[#c67c1f]"],
  [/청년/, "bg-[#e5f1fb] text-[#2f7bbf]"],
  [/아동|학생|유년|초등|유치/, "bg-[#f3e8fb] text-[#8b5cc9]"],
  [/성도/, "bg-[#fff8e1] text-[#b8941f]"],
];
const DEFAULT_ROLE_CHIP_STYLE = "bg-[#eef1f5] text-[#6b7685]";

function roleChipStyle(role) {
  const match = ROLE_CHIP_STYLES.find(([re]) => re.test(role || ""));
  return match ? match[1] : DEFAULT_ROLE_CHIP_STYLE;
}

export function RoleChip({ role, compact = false }) {
  const displayRole = role || "성도";
  return (
    <span
      className={`inline-flex items-center rounded-md font-medium leading-none whitespace-nowrap ${roleChipStyle(displayRole)} ${
        compact ? "px-1.5 py-1 text-body-6" : "px-3 py-1.5 text-body-5"
      }`}
    >
      {displayRole}
    </span>
  );
}
