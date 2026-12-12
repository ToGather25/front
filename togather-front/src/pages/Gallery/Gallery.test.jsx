import { describe, it, expect, vi, beforeEach } from "vite-plus/test";
import { screen } from "@testing-library/react";
import { renderWithChurch } from "@/test/renderWithChurch";
import Gallery from "./Gallery";

vi.mock("@/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}));

import api from "@/services/api";

const COMMUNITIES = [{ id: 1, name: "청년부", desc: "청년부 소개" }];

describe("Gallery — ?community= 딥링크", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    api.get.mockImplementation((url) => {
      if (url === "/churches/1/communities") return Promise.resolve({ data: { data: COMMUNITIES } });
      return Promise.resolve({ data: { data: [] } });
    });
  });

  it("로그인하지 않은 상태로 /갤러리?community=로 바로 들어오면 사진 대신 로그인 안내가 뜬다", async () => {
    renderWithChurch(<Gallery />, {
      withAuth: true,
      initialEntries: ["/갤러리?community=청년부"],
    });

    expect(await screen.findByText("갤러리를 이용하려면 로그인해 주세요.")).toBeInTheDocument();
    // 아직 공동체 선택 화면에 머물러 있어야 한다 — 사진 화면(상세 heading)으로 못 들어간다.
    expect(screen.queryByRole("heading", { name: "청년부" })).not.toBeInTheDocument();
  });

  it("로그인한 상태면 /갤러리?community=로 바로 들어와도 해당 공동체 사진 화면으로 들어간다", async () => {
    localStorage.setItem("user", JSON.stringify({ email: "hong@example.com" }));
    renderWithChurch(<Gallery />, {
      withAuth: true,
      initialEntries: ["/갤러리?community=청년부"],
    });

    expect(await screen.findByRole("heading", { name: "청년부" })).toBeInTheDocument();
    expect(screen.queryByText("갤러리를 이용하려면 로그인해 주세요.")).not.toBeInTheDocument();
  });
});
