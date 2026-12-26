import { describe, it, expect, vi, beforeEach } from "vite-plus/test";
import { render as rtlRender, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ToastProvider } from "@/contexts/ToastContext";
import KakaoAddressSearchModal from "./KakaoAddressSearchModal";

// 에러를 공통 토스트로 띄우므로(useToast) ToastProvider가 필요하다.
function render(ui) {
  return rtlRender(<ToastProvider>{ui}</ToastProvider>);
}

const PLACE = {
  id: "1",
  place_name: "신림역",
  road_address_name: "서울 관악구 신림로 300",
  address_name: "서울 관악구 신림동 300",
  x: "126.9291",
  y: "37.4847",
};

function mockKakao(status = "OK", data = [PLACE]) {
  function Places() {
    // oxlint-disable-next-line no-this-in-sfc
    this.keywordSearch = (q, cb) => cb(data, status);
  }
  window.kakao = {
    maps: {
      load: (cb) => cb(),
      services: { Places, Status: { OK: "OK" } },
    },
  };
}

describe("KakaoAddressSearchModal", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    delete window.kakao;
  });

  it("검색 전에는 검색 팁을 보여준다", () => {
    render(<KakaoAddressSearchModal onConfirm={vi.fn()} onCancel={vi.fn()} />);
    expect(screen.getByText("검색 Tip")).toBeInTheDocument();
    expect(screen.getByText(/도로명 \+ 건물번호/)).toBeInTheDocument();
  });

  it("검색하면 팁이 사라지고 결과 목록(도로명 배지 포함)을 보여주며, 고르면 좌표와 함께 onConfirm을 호출한다", async () => {
    mockKakao();
    const onConfirm = vi.fn();
    const user = userEvent.setup();
    render(<KakaoAddressSearchModal onConfirm={onConfirm} onCancel={vi.fn()} />);

    await user.type(
      screen.getByPlaceholderText("도로명, 지번 주소 또는 건물·장소명을 입력하세요"),
      "신림역",
    );
    await user.click(screen.getByRole("button", { name: "검색" }));

    expect(await screen.findByText("신림역")).toBeInTheDocument();
    expect(screen.getByText("도로명")).toBeInTheDocument();
    expect(screen.queryByText("검색 Tip")).not.toBeInTheDocument();

    await user.click(screen.getByText("신림역"));

    expect(onConfirm).toHaveBeenCalledWith({
      label: "신림역",
      lat: 37.4847,
      lng: 126.9291,
    });
  });

  it("검색 결과가 없으면 토스트로 안내한다", async () => {
    mockKakao("ZERO_RESULT", []);
    const user = userEvent.setup();
    render(<KakaoAddressSearchModal onConfirm={vi.fn()} onCancel={vi.fn()} />);

    await user.type(
      screen.getByPlaceholderText("도로명, 지번 주소 또는 건물·장소명을 입력하세요"),
      "존재하지않는곳",
    );
    await user.click(screen.getByRole("button", { name: "검색" }));

    expect(
      await screen.findByText("검색 결과가 없습니다. 다른 검색어로 다시 시도해 주세요."),
    ).toBeInTheDocument();
  });

  it("데스크톱 닫기(X) 버튼을 누르면 onCancel을 호출한다", async () => {
    const onCancel = vi.fn();
    const user = userEvent.setup();
    render(<KakaoAddressSearchModal onConfirm={vi.fn()} onCancel={onCancel} />);

    await user.click(screen.getByRole("button", { name: "닫기" }));
    expect(onCancel).toHaveBeenCalled();
  });

  it("ESC를 누르면 onCancel을 호출한다", () => {
    const onCancel = vi.fn();
    render(<KakaoAddressSearchModal onConfirm={vi.fn()} onCancel={onCancel} />);

    fireEvent.keyDown(document, { key: "Escape" });
    expect(onCancel).toHaveBeenCalled();
  });

  it("타이틀을 넘기면 그대로 보여준다", () => {
    render(<KakaoAddressSearchModal title="경유지 주소 검색" onConfirm={vi.fn()} onCancel={vi.fn()} />);
    expect(screen.getAllByText("경유지 주소 검색").length).toBeGreaterThan(0);
  });
});
