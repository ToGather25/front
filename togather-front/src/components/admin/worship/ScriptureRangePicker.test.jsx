import { describe, it, expect, vi } from "vite-plus/test";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ScriptureRangePicker from "./ScriptureRangePicker";

function setup(value = "") {
  const onChange = vi.fn();
  render(<ScriptureRangePicker value={value} onChange={onChange} />);
  return { onChange };
}

describe("ScriptureRangePicker", () => {
  it("장을 고르면 그 장의 절 수만큼 절 옵션이 생긴다", async () => {
    const user = userEvent.setup();
    setup();

    // 창세기 1장은 31절까지 있다.
    await user.selectOptions(screen.getByLabelText("장"), "1");
    expect(screen.getByRole("option", { name: "31절" })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: "32절" })).not.toBeInTheDocument();
  });

  it("시작 절을 고르면 끝 절도 같은 값으로 맞춰 단일 절로 조합한다", async () => {
    const user = userEvent.setup();
    const { onChange } = setup();

    await user.selectOptions(screen.getByLabelText("장"), "1");
    await user.selectOptions(screen.getByLabelText("시작 절"), "3");

    expect(onChange).toHaveBeenLastCalledWith("창세기 1:3");
  });

  it("끝 절을 시작 절보다 크게 고르면 범위로 조합한다", async () => {
    const user = userEvent.setup();
    const { onChange } = setup();

    await user.selectOptions(screen.getByLabelText("장"), "1");
    await user.selectOptions(screen.getByLabelText("시작 절"), "3");
    await user.selectOptions(screen.getByLabelText("끝 절"), "5");

    expect(onChange).toHaveBeenLastCalledWith("창세기 1:3-5");
  });

  it("끝 절 옵션은 시작 절보다 작은 값을 제외한다", async () => {
    const user = userEvent.setup();
    setup();

    await user.selectOptions(screen.getByLabelText("장"), "1");
    await user.selectOptions(screen.getByLabelText("시작 절"), "5");

    const endVerseSelect = screen.getByLabelText("끝 절");
    expect(within(endVerseSelect).queryByRole("option", { name: "4절" })).not.toBeInTheDocument();
    expect(within(endVerseSelect).getByRole("option", { name: "5절" })).toBeInTheDocument();
  });

  it("책을 바꾸면 장/절 선택이 초기화된다", async () => {
    const user = userEvent.setup();
    setup();

    await user.selectOptions(screen.getByLabelText("장"), "1");
    await user.selectOptions(screen.getByLabelText("시작 절"), "3");
    await user.selectOptions(screen.getByLabelText("성경 책"), "출애굽기");

    expect(screen.getByLabelText("장")).toHaveValue("");
    expect(screen.getByLabelText("시작 절")).toBeDisabled();
  });

  it("기존 범위 값을 책/장/절로 분해해서 보여준다", () => {
    setup("요한복음 3:16-18");

    expect(screen.getByLabelText("성경 책")).toHaveValue("요한복음");
    expect(screen.getByLabelText("장")).toHaveValue("3");
    expect(screen.getByLabelText("시작 절")).toHaveValue("16");
    expect(screen.getByLabelText("끝 절")).toHaveValue("18");
  });
});
