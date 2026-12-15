import { describe, it, expect } from "vite-plus/test";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import MemberNameLink from "./MemberNameLink";

describe("MemberNameLink", () => {
  it("memberId가 있으면 /교적부/:id 링크로 보여준다", () => {
    render(
      <MemoryRouter>
        <MemberNameLink memberId="m-public-1" name="홍길동" />
      </MemoryRouter>,
    );
    const link = screen.getByRole("link", { name: "홍길동" });
    expect(link).toHaveAttribute("href", "/교적부/m-public-1");
  });

  it("memberId가 없으면 평문으로 보여준다", () => {
    render(
      <MemoryRouter>
        <MemberNameLink memberId={null} name="김철수" />
      </MemoryRouter>,
    );
    expect(screen.getByText("김철수")).toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
});
