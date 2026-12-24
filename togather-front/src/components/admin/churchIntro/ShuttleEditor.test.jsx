import { describe, it, expect, vi, beforeEach } from "vite-plus/test";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithChurch } from "@/test/renderWithChurch";
import ShuttleEditor from "./ShuttleEditor";

vi.mock("@/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}));

import api from "@/services/api";

const CHURCH = {
  transportGuide: {
    routes: [
      {
        name: "철산역 라인",
        color: "#3B5280",
        waypoints: [
          { lat: 1, lng: 1, label: "철산역 7호선 1번출구", time: "06:20" },
          { lat: 2, lng: 2, label: "하안동 주민센터", time: "06:30" },
        ],
      },
    ],
    notes: ["차량운행 공지"],
  },
};

describe("ShuttleEditor", () => {
  beforeEach(() => vi.clearAllMocks());

  it("기존 노선/경유지/공지 값을 입력창에 채운다", () => {
    renderWithChurch(<ShuttleEditor />, { church: CHURCH });
    expect(screen.getByDisplayValue("철산역 라인")).toBeInTheDocument();
    expect(screen.getByText("철산역 7호선 1번출구")).toBeInTheDocument();
    expect(screen.getByText("오전 6시 20분")).toBeInTheDocument();
    expect(screen.getByDisplayValue("차량운행 공지")).toBeInTheDocument();
  });

  it("저장하면 기존 위경도를 보존한 채 PUT /church/admin/intro/SHUTTLE을 호출한다", async () => {
    api.put.mockResolvedValue({});
    const user = userEvent.setup();
    renderWithChurch(<ShuttleEditor />, { church: CHURCH });

    await user.click(screen.getByRole("button", { name: "저장" }));

    await waitFor(() =>
      expect(api.put).toHaveBeenCalledWith("/church/admin/intro/SHUTTLE", {
        routes: [
          {
            name: "철산역 라인",
            color: "#3B5280",
            waypoints: [
              { label: "철산역 7호선 1번출구", time: "06:20", lat: 1, lng: 1 },
              { label: "하안동 주민센터", time: "06:30", lat: 2, lng: 2 },
            ],
          },
        ],
        notes: ["차량운행 공지"],
      }),
    );
  });

  it("경유지를 위/아래로 이동하면 그 순서 그대로 저장된다", async () => {
    api.put.mockResolvedValue({});
    const user = userEvent.setup();
    renderWithChurch(<ShuttleEditor />, { church: CHURCH });

    await user.click(screen.getAllByRole("button", { name: "경유지 아래로 이동" })[0]);
    await user.click(screen.getByRole("button", { name: "저장" }));

    await waitFor(() => {
      const [, payload] = api.put.mock.calls[0];
      expect(payload.routes[0].waypoints.map((w) => w.label)).toEqual([
        "하안동 주민센터",
        "철산역 7호선 1번출구",
      ]);
    });
  });

  it("경유지를 클릭하면 카카오 우편번호 기본 팝업이 뜬다", async () => {
    const open = vi.fn();
    window.daum = { Postcode: vi.fn(function () {
      // oxlint-disable-next-line no-this-in-sfc
      this.open = open;
    }) };
    const user = userEvent.setup();
    renderWithChurch(<ShuttleEditor />, { church: CHURCH });

    await user.click(screen.getByText("철산역 7호선 1번출구"));

    expect(window.daum.Postcode).toHaveBeenCalled();
    expect(open).toHaveBeenCalled();
    delete window.daum;
  });
});
