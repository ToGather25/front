import { describe, it, expect, vi, beforeEach } from "vite-plus/test";
import { screen, fireEvent, within } from "@testing-library/react";
import { renderWithChurch } from "@/test/renderWithChurch";
import Worship from "./Worship";

vi.mock("@/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}));

import api from "@/services/api";

// 백엔드는 레이블 문자열만 준다(시간 정보 없음) — juboService.getWorshipServices가 {label,time:""}로 감싼다.
const SERVICES = ["주일 오전예배", "수요예배"];
const ORDER_MAP = {
  "주일 오전예배": [{ role: "예배 부름", name: "성가대" }],
  수요예배: [{ role: "말씀", name: "김영수 목사" }],
};

describe("Worship — 예배", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.get.mockImplementation((url) => {
      if (url.includes("worship-services")) return Promise.resolve({ data: { data: SERVICES } });
      if (url.includes("worship-order")) return Promise.resolve({ data: { data: ORDER_MAP } });
      return Promise.reject(new Error(`unexpected url: ${url}`));
    });
  });

  it("첫 예배의 순서표를 기본으로 렌더한다", async () => {
    renderWithChurch(<Worship />);
    expect(await screen.findByText("예배 부름")).toBeInTheDocument();
    expect(screen.getByText("성가대")).toBeInTheDocument();
  });

  it("사이드바에서 다른 예배를 선택하면 그 예배의 순서표로 바뀐다", async () => {
    renderWithChurch(<Worship />);
    await screen.findByText("예배 부름");

    fireEvent.click(screen.getByRole("button", { name: "수요예배" }));

    expect(await screen.findByText("말씀")).toBeInTheDocument();
    expect(screen.getByText("김영수 목사")).toBeInTheDocument();
    expect(screen.queryByText("예배 부름")).not.toBeInTheDocument();
  });

  it("예배 및 모임 안내 패널에 전체 예배 영상을 렌더한다", async () => {
    renderWithChurch(<Worship />);
    await screen.findByText("예배 부름");
    const panel = screen.getByText("예배 및 모임 안내").closest("div");
    expect(within(panel).getByText("주일 오전예배")).toBeInTheDocument();
    expect(within(panel).getByText("수요예배")).toBeInTheDocument();
  });

  it("조회 실패 시 안내 문구를 보여준다(재시도 버튼 없음)", async () => {
    api.get.mockImplementation(() => Promise.reject(new Error("network error")));
    renderWithChurch(<Worship />);
    expect(await screen.findByText("예배 순서를 불러오지 못했습니다.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "다시 시도" })).not.toBeInTheDocument();
  });

  it("404 응답이면 발행된 주보가 없다는 안내를 보여주고 재시도 버튼은 없다", async () => {
    api.get.mockImplementation(() => Promise.reject({ response: { status: 404 } }));
    renderWithChurch(<Worship />);
    expect(await screen.findByText("아직 발행된 주보가 없습니다.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "다시 시도" })).not.toBeInTheDocument();
  });

  it("담당자에 memberId가 있으면 교적부 상세로 링크된다", async () => {
    api.get.mockImplementation((url) => {
      if (url.includes("worship-services")) return Promise.resolve({ data: { data: SERVICES } });
      if (url.includes("worship-order")) {
        return Promise.resolve({
          data: {
            data: {
              "주일 오전예배": [{ role: "말씀", name: "김영수 목사", memberId: "m-public-1" }],
            },
          },
        });
      }
      return Promise.reject(new Error(`unexpected url: ${url}`));
    });
    renderWithChurch(<Worship />, { withRouter: true });
    expect((await screen.findByText("김영수 목사")).closest("a")).toHaveAttribute(
      "href",
      "/교적부/m-public-1",
    );
  });
});
