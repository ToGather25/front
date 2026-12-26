import { describe, it, expect, vi, beforeEach, afterEach } from "vite-plus/test";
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

  it("경유지를 클릭하면 카카오맵 주소 검색 팝업이 뜬다", async () => {
    const user = userEvent.setup();
    renderWithChurch(<ShuttleEditor />, { church: CHURCH });

    await user.click(screen.getByText("철산역 7호선 1번출구"));

    expect(screen.getAllByText("경유지 주소 검색").length).toBeGreaterThan(0);
    expect(
      screen.getByPlaceholderText("도로명, 지번 주소 또는 건물·장소명을 입력하세요"),
    ).toBeInTheDocument();
  });

  describe("교회 주소 자동 매핑", () => {
    const CHURCH_WITH_ADDRESS = { ...CHURCH, address: "서울 중구 세종대로 110" };

    function mockKakaoGeocoder(status = "OK", result = [{ x: "126.98", y: "37.56" }]) {
      function Geocoder() {
        // oxlint-disable-next-line no-this-in-sfc
        this.addressSearch = (addr, cb) => cb(result, status);
      }
      window.kakao = {
        maps: {
          load: (cb) => cb(),
          services: { Geocoder, Status: { OK: "OK" } },
        },
      };
    }

    afterEach(() => {
      delete window.kakao;
    });

    it("새 노선을 추가하면 양 끝이 교회 출발/도착으로 자동 채워진다", async () => {
      const user = userEvent.setup();
      renderWithChurch(<ShuttleEditor />, { church: CHURCH_WITH_ADDRESS });

      await user.click(screen.getByRole("button", { name: "+ 노선 추가" }));

      expect(screen.getByRole("button", { name: "교회 출발" })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "교회 도착" })).toBeInTheDocument();
    });

    it("경유지를 추가하면 교회 도착 앞(중간)에 끼워 넣는다", async () => {
      const user = userEvent.setup();
      renderWithChurch(<ShuttleEditor />, { church: CHURCH_WITH_ADDRESS });

      await user.click(screen.getByRole("button", { name: "+ 노선 추가" }));
      // 기존 "철산역 라인"에도 자기 경유지 추가 버튼이 있어 이름만으로는 모호하다 —
      // 방금 추가한(맨 뒤) 노선의 버튼을 고른다.
      await user.click(screen.getAllByRole("button", { name: "경유지 추가" }).at(-1));

      const labels = screen.getAllByRole("button", { name: /교회 출발|교회 도착|주소 검색/ });
      expect(labels.map((b) => b.textContent)).toEqual(["교회 출발", "주소 검색", "교회 도착"]);
    });

    it("교회 주소가 좌표로 변환되면 새 노선의 양 끝에도 반영돼 저장된다", async () => {
      mockKakaoGeocoder();
      api.put.mockResolvedValue({});
      const user = userEvent.setup();
      renderWithChurch(<ShuttleEditor />, { church: CHURCH_WITH_ADDRESS });

      await waitFor(() => expect(window.kakao).toBeDefined());
      await user.click(screen.getByRole("button", { name: "+ 노선 추가" }));
      await user.type(screen.getAllByPlaceholderText("노선 명칭을 입력하세요").at(-1), "셔틀버스");
      await user.click(screen.getByRole("button", { name: "저장" }));

      await waitFor(() => {
        const [, payload] = api.put.mock.calls.at(-1);
        const newRoute = payload.routes.find((r) => r.name === "셔틀버스");
        expect(newRoute.waypoints).toEqual([
          { label: "교회 출발", time: "", lat: 37.56, lng: 126.98 },
          { label: "교회 도착", time: "", lat: 37.56, lng: 126.98 },
        ]);
      });
    });
  });
});
