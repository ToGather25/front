import { useChurch } from "@/contexts/ChurchContext";
import {
  JuboBookHeader,
  JuboBookFooter,
  JuboSectionTitle,
  JuboGreyBox,
  JuboOrderList,
  JuboWhiteTable,
} from "./shared";

export default function JuboV2Page2({ data }) {
  const { church } = useChurch();
  const services = data?.sections?.worshipServices ?? [];
  const orderMap = data?.sections?.worshipOrder ?? {};

  // 첫 번째 서비스(보통 "주일 오전예배")를 이 페이지의 대표 예배로 삼는다 — 나머지는 JuboPage3에서.
  const mainService = services[0];
  const mainOrder = mainService ? orderMap[mainService.label] : undefined;

  // 교회 설정(worshipSchedule)의 "N부 예배" 항목 수만큼 행을 만든다(예: 1부/2부).
  const parts = (church.worshipSchedule?.regular ?? []).filter((s) => s.name?.includes("부 예배"));

  // "사회"/"대표기도"는 한 서비스 안에서 부별 담당자가 "OOO목사 / OOO목사"처럼 "/"로 나뉜
  // 문자열로 들어올 수 있어 그걸 부 수만큼 쪼갠다(교회가 1부/2부를 같은 서비스 하나로 관리하는
  // 경우). "설교"는 보통 부별 구분이 없어 같은 값을 모든 부에 그대로 쓴다. 값이 비어 있으면
  // splitByPart가 전부 "-"로 채운다.
  const findRole = (roleName) =>
    mainOrder?.find((r) => r.role?.replace(/\s/g, "") === roleName)?.name;
  const splitByPart = (value, count) => {
    if (!value) return Array(count).fill("-");
    const split = value.split("/").map((s) => s.trim());
    return split.length >= count ? split.slice(0, count) : Array(count).fill(split[0]);
  };
  const preacherByPart = splitByPart(findRole("설교"), parts.length);
  const leaderByPart = splitByPart(findRole("사회"), parts.length);
  const prayerByPart = splitByPart(findRole("대표기도"), parts.length);

  const summaryRows = parts.map((p, i) => {
    const label = p.name.match(/^\d+부/)?.[0] ?? p.name;
    const time = p.time?.replace(/^주일\s*/, ""); // "주일 오전 9시" → "오전 9시"
    return {
      part: time ? `${label}(${time})` : label,
      preacher: preacherByPart[i] ?? "-",
      leader: leaderByPart[i] ?? "-",
      prayer: prayerByPart[i] ?? "-",
    };
  });

  return (
    <div className="w-full h-full bg-white flex flex-col overflow-hidden">
      <JuboBookHeader title="예배 안내" dateLabel={data?.dateLabel} />

      <div className="flex-1 overflow-y-auto min-h-0 px-6 pt-4">
        <JuboSectionTitle title={mainService?.label || "주일 예배"} />

        <JuboWhiteTable
          className="mb-3"
          rows={summaryRows}
          rowKey="part"
          columns={[
            { key: "part", header: "" },
            { key: "preacher", header: "설교" },
            { key: "leader", header: "사회" },
            { key: "prayer", header: "대표기도" },
          ]}
        />

        <JuboGreyBox>
          <JuboOrderList order={mainOrder} />
        </JuboGreyBox>
      </div>

      <JuboBookFooter church={church} />
    </div>
  );
}
