import { describe, it, expect, vi } from "vite-plus/test";
import { screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithChurch } from "@/test/renderWithChurch";
import churchConfig from "@/config/church.config";
import Direction from "./Direction";

const SINGLE_LOT_CHURCH = {
  ...churchConfig,
  parking: {
    lots: [{ name: "교회 주차장", details: [{ label: "요금", value: "무료" }] }],
  },
};

const MULTI_LOT_CHURCH = {
  ...churchConfig,
  parking: {
    lots: [
      { name: "본당 주차장", details: [{ label: "요금", value: "무료" }] },
      { name: "제2 주차장", details: [{ label: "요금", value: "유료" }] },
    ],
  },
};

describe("Direction", () => {
  it("주차장이 한 곳이면 선택 select 없이 표를 바로 보여준다", () => {
    renderWithChurch(<Direction />, { church: SINGLE_LOT_CHURCH });
    const row = screen.getByText("요금").closest("tr");
    expect(row).toHaveTextContent("무료");
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
  });

  it("주차장이 여러 곳이면 select로 표를 전환한다", () => {
    renderWithChurch(<Direction />, { church: MULTI_LOT_CHURCH });

    expect(screen.getByText("본당 주차장")).toBeInTheDocument();
    expect(screen.getByText("제2 주차장")).toBeInTheDocument();
    expect(screen.getByText("무료")).toBeInTheDocument();
    expect(screen.queryByText("유료")).not.toBeInTheDocument();

    fireEvent.change(screen.getByRole("combobox"), { target: { value: "1" } });

    expect(screen.getByText("유료")).toBeInTheDocument();
    expect(screen.queryByText("무료")).not.toBeInTheDocument();
  });

  it("지도 영역에 KakaoMap을 렌더한다(주소는 SDK의 인포윈도우로만 표시되어 jsdom에서는 보이지 않는다)", () => {
    renderWithChurch(<Direction />);
    // window.kakao SDK가 없는 테스트 환경에서는 KakaoMap이 에러 폴백을 보여준다 —
    // 주소 텍스트 자체는 React가 아니라 카카오맵 SDK가 인포윈도우 DOM에 직접 주입하므로
    // jsdom에서는 검증할 수 없다.
    expect(screen.getByText("카카오맵 SDK를 불러올 수 없습니다.")).toBeInTheDocument();
  });

  it("대중교통 경로(구간)를 모두 렌더한다 — 구간 수가 교회마다 달라도 된다", () => {
    const church = {
      ...churchConfig,
      publicTransit: [
        { legs: [{ label: "1호선 역곡역" }, { label: "19번 버스" }, { label: "LH 8단지 하차" }] },
        { legs: [{ label: "150번 버스" }, { label: "본당 앞 하차" }] }, // 구간 2개뿐인 노선도 있다
      ],
    };
    renderWithChurch(<Direction />, { church });

    expect(screen.getByText("1호선 역곡역")).toBeInTheDocument();
    expect(screen.getByText("19번 버스")).toBeInTheDocument();
    expect(screen.getByText("LH 8단지 하차")).toBeInTheDocument();
    expect(screen.getByText("150번 버스")).toBeInTheDocument();
    expect(screen.getByText("본당 앞 하차")).toBeInTheDocument();
  });

  it("과거 고정 3칸(subway/bus/dropoff) 데이터도 재저장 없이 그대로 렌더한다", () => {
    const church = {
      ...churchConfig,
      publicTransit: [{ subway: "1호선 역곡역", bus: "19번 버스", dropoff: "LH 8단지 하차" }],
    };
    renderWithChurch(<Direction />, { church });

    expect(screen.getByText("1호선 역곡역")).toBeInTheDocument();
    expect(screen.getByText("19번 버스")).toBeInTheDocument();
    expect(screen.getByText("LH 8단지 하차")).toBeInTheDocument();
  });

  it("복사 버튼을 누르면 주소가 클립보드에 복사된다", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });

    renderWithChurch(<Direction />);

    await userEvent.click(screen.getByRole("button", { name: "주소 복사" }));
    expect(writeText).toHaveBeenCalledWith(churchConfig.address);
    expect(await screen.findByText("주소가 복사되었습니다")).toBeInTheDocument();
  });

  it("대중교통 구간을 누르면 좌표가 있으면 좌표로, 없으면 지명 검색으로 카카오맵이 열린다", () => {
    const church = {
      ...churchConfig,
      publicTransit: [
        {
          legs: [
            { label: "LH 8단지", lat: 37.1, lng: 126.1 },
            { label: "옥길단독2블록", lat: null, lng: null },
          ],
        },
      ],
    };
    renderWithChurch(<Direction />, { church });

    expect(screen.getByRole("link", { name: /LH 8단지/ })).toHaveAttribute(
      "href",
      `https://map.kakao.com/link/map/${encodeURIComponent("LH 8단지")},37.1,126.1`,
    );
    expect(screen.getByRole("link", { name: /옥길단독2블록/ })).toHaveAttribute(
      "href",
      `https://map.kakao.com/link/search/${encodeURIComponent("옥길단독2블록")}`,
    );
  });

  it("카카오맵 링크는 교회 이름+주소로 검색하는 외부 URL을 새 탭으로 연다", () => {
    renderWithChurch(<Direction />);
    const link = screen.getByRole("link", { name: "카카오맵에서 보기" });
    expect(link).toHaveAttribute(
      "href",
      `https://map.kakao.com/link/search/${encodeURIComponent(`${churchConfig.name} ${churchConfig.address}`)}`,
    );
    expect(link).toHaveAttribute("target", "_blank");
  });
});
