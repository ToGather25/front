import { describe, it, expect } from "vite-plus/test";
import { screen } from "@testing-library/react";
import { renderWithChurch } from "@/test/renderWithChurch";
import churchConfig from "@/config/church.config";
import Vision from "./Vision";

describe("Vision", () => {
  it("메인 문구를 렌더한다", () => {
    renderWithChurch(<Vision />);
    // 원문에 개행이 포함돼 있어 기본 정규화(공백 축약)된 DOM 텍스트와 비교하려면
    // 기대값도 같은 방식으로 정규화해야 한다.
    const normalize = (s) => s.replace(/\s+/g, " ").trim();
    expect(screen.getByText(normalize(churchConfig.vision.mainTitle))).toBeInTheDocument();
    expect(screen.getByText(normalize(churchConfig.vision.mainVerse))).toBeInTheDocument();
  });

  it("비전 3항목의 라벨과 설명을 모두 렌더한다", () => {
    renderWithChurch(<Vision />);
    churchConfig.vision.items.forEach(({ title, desc }) => {
      expect(screen.getByText(title)).toBeInTheDocument();
      expect(screen.getByText(desc)).toBeInTheDocument();
    });
  });
});
