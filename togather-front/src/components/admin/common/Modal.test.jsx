import { describe, it, expect, vi } from "vite-plus/test";
import { render, screen, fireEvent } from "@testing-library/react";
import Modal from "./Modal";

describe("Modal", () => {
  it("제목과 본문을 보여주고, 닫기(X) 버튼과 배경 클릭·ESC로 onClose를 호출한다", () => {
    const onClose = vi.fn();
    const { container } = render(
      <Modal title="테스트 팝업" onClose={onClose}>
        <p>본문 내용</p>
      </Modal>,
    );

    expect(screen.getByText("테스트 팝업")).toBeInTheDocument();
    expect(screen.getByText("본문 내용")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "닫기" }));
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(2);

    // 카드 안쪽 클릭은 onClose를 호출하지 않아야 한다(배경 클릭만 닫힘).
    fireEvent.click(screen.getByText("본문 내용"));
    expect(onClose).toHaveBeenCalledTimes(2);
    expect(container.firstChild).toHaveStyle({ background: "rgba(0,0,0,.45)" });
  });

  it("footer를 넘기면 바닥글 영역에 렌더링하고, 생략하면 렌더링되지 않는다", () => {
    const { rerender } = render(
      <Modal title="t" onClose={vi.fn()} footer={<button>저장</button>}>
        본문
      </Modal>,
    );
    expect(screen.getByRole("button", { name: "저장" })).toBeInTheDocument();

    rerender(
      <Modal title="t" onClose={vi.fn()}>
        본문
      </Modal>,
    );
    expect(screen.queryByRole("button", { name: "저장" })).not.toBeInTheDocument();
  });
});
