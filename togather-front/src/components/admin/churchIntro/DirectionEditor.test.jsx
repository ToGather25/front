import { describe, it, expect, vi, beforeEach } from "vite-plus/test";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithChurch } from "@/test/renderWithChurch";
import DirectionEditor from "./DirectionEditor";

vi.mock("@/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}));

import api from "@/services/api";

// 과거 고정 3칸(subway/bus/dropoff) 데이터 — 마이그레이션이 legs 배열로 잘 바꿔주는지도 검증.
const LEGACY_CHURCH = {
  address: "경기도 부천시",
  location: { level: 3 },
  publicTransit: [{ subway: "1호선 역곡역 1번출구", bus: "19번 버스", dropoff: "LH 8단지 하차" }],
  parking: {
    lots: [{ name: "교회 주차장", details: [{ label: "주차 요금", value: "무료" }] }],
  },
};

describe("DirectionEditor", () => {
  beforeEach(() => vi.clearAllMocks());

  it("과거 고정 3칸(subway/bus/dropoff) 데이터를 구간 입력창 3개로 보여준다", () => {
    renderWithChurch(<DirectionEditor />, { church: LEGACY_CHURCH });
    expect(screen.getByDisplayValue("1호선 역곡역 1번출구")).toBeInTheDocument();
    expect(screen.getByDisplayValue("19번 버스")).toBeInTheDocument();
    expect(screen.getByDisplayValue("LH 8단지 하차")).toBeInTheDocument();
    expect(screen.getByDisplayValue("교회 주차장")).toBeInTheDocument();
  });

  it("구간 사이에 '>' 아이콘이 있고, 구간이 2개뿐이면 아이콘도 1개만 있다", () => {
    renderWithChurch(<DirectionEditor />, {
      church: { ...LEGACY_CHURCH, publicTransit: [{ legs: [{ label: "A" }, { label: "B" }] }] },
    });
    // ChevronIcon은 모든 구간 사이(legs.length - 1개)에만 렌더된다 — svg path "M9 5l7 7-7 7"로 식별.
    const chevronPaths = document.querySelectorAll('path[d="M9 5l7 7-7 7"]');
    expect(chevronPaths).toHaveLength(1);
  });

  it("구간의 주소 검색 아이콘을 누르면 카카오 우편번호 기본 팝업이 뜬다", async () => {
    const open = vi.fn();
    window.daum = { Postcode: vi.fn(function () {
      // oxlint-disable-next-line no-this-in-sfc
      this.open = open;
    }) };
    const user = userEvent.setup();
    renderWithChurch(<DirectionEditor />, { church: LEGACY_CHURCH });

    await user.click(screen.getByLabelText("대중교통 1 구간 3 주소 검색"));

    expect(window.daum.Postcode).toHaveBeenCalled();
    expect(open).toHaveBeenCalled();
    delete window.daum;
  });

  it("+ 버튼으로 구간을 추가하고 입력하면 저장 시 legs에 포함된다", async () => {
    api.put.mockResolvedValue({});
    const user = userEvent.setup();
    renderWithChurch(<DirectionEditor />, { church: LEGACY_CHURCH });

    await user.click(screen.getByLabelText("대중교통 1 구간 추가"));
    await user.type(screen.getByLabelText("대중교통 1 구간 4"), "도보 5분");
    await user.click(screen.getByRole("button", { name: "저장" }));

    await waitFor(() => {
      const [, payload] = api.put.mock.calls.find(([url]) => url === "/church/admin/intro/DIRECTIONS");
      expect(payload[0].legs.map((l) => l.label)).toEqual([
        "1호선 역곡역 1번출구",
        "19번 버스",
        "LH 8단지 하차",
        "도보 5분",
      ]);
    });
  });

  it("구간을 삭제할 수 있고, 마지막 하나는 삭제 버튼 자체가 없다", async () => {
    const user = userEvent.setup();
    renderWithChurch(<DirectionEditor />, {
      church: { ...LEGACY_CHURCH, publicTransit: [{ legs: [{ label: "A" }, { label: "B" }] }] },
    });

    expect(screen.getAllByRole("button", { name: /구간 \d 삭제/ })).toHaveLength(2);
    await user.click(screen.getByLabelText("대중교통 1 구간 2 삭제"));

    expect(screen.queryByDisplayValue("B")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /구간 \d 삭제/ })).not.toBeInTheDocument();
  });

  it("빈 구간은 저장 시 제외되고, 구간이 모두 비면 노선 자체가 빠진다", async () => {
    api.put.mockResolvedValue({});
    const user = userEvent.setup();
    renderWithChurch(<DirectionEditor />, {
      church: { ...LEGACY_CHURCH, publicTransit: [{ legs: [{ label: "" }, { label: "" }] }] },
    });

    await user.click(screen.getByRole("button", { name: "저장" }));

    await waitFor(() => {
      const [, payload] = api.put.mock.calls.find(([url]) => url === "/church/admin/intro/DIRECTIONS");
      expect(payload).toEqual([]);
    });
  });

  it("저장하면 PARKING과 DIRECTIONS 두 섹션을 함께 PUT한다", async () => {
    api.put.mockResolvedValue({});
    const user = userEvent.setup();
    renderWithChurch(<DirectionEditor />, { church: LEGACY_CHURCH });

    await user.click(screen.getByRole("button", { name: "저장" }));

    await waitFor(() => {
      expect(api.put).toHaveBeenCalledWith(
        "/church/admin/intro/DIRECTIONS",
        expect.arrayContaining([
          expect.objectContaining({
            legs: expect.arrayContaining([expect.objectContaining({ label: "1호선 역곡역 1번출구" })]),
          }),
        ]),
      );
      expect(api.put).toHaveBeenCalledWith(
        "/church/admin/intro/PARKING",
        expect.objectContaining({ lots: expect.arrayContaining([expect.objectContaining({ name: "교회 주차장" })]) }),
      );
    });
  });
});
