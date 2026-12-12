import { describe, it, expect, vi, beforeEach } from "vite-plus/test";
import { screen } from "@testing-library/react";
import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import KakaoAddressSearchModal from "./KakaoAddressSearchModal";

const PLACE = {
  id: "1",
  place_name: "신림역",
  road_address_name: "서울 관악구 신림로 300",
  address_name: "서울 관악구 신림동 300",
  x: "126.9291",
  y: "37.4847",
};

function mockKakao(status = "OK", data = [PLACE]) {
  // 카카오 SDK의 Places 생성자 모양을 흉내낸 목이지, React 컴포넌트가 아니다.
  function Places() {
    // oxlint-disable-next-line no-this-in-sfc
    this.keywordSearch = (q, cb) => cb(data, status);
  }
  window.kakao = {
    maps: {
      load: (cb) => cb(),
      services: {
        Places,
        Status: { OK: "OK" },
      },
    },
  };
}

describe("KakaoAddressSearchModal", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    delete window.kakao;
  });

  it("검색하면 결과 목록을 보여주고, 고르면 좌표와 함께 onConfirm을 호출한다", async () => {
    mockKakao();
    const onConfirm = vi.fn();
    const user = userEvent.setup();
    render(<KakaoAddressSearchModal onConfirm={onConfirm} onCancel={vi.fn()} />);

    await user.type(screen.getByPlaceholderText("장소명 또는 주소를 입력하세요"), "신림역");
    await user.click(screen.getByRole("button", { name: "검색" }));

    expect(await screen.findByText("신림역")).toBeInTheDocument();
    await user.click(screen.getByText("신림역"));

    expect(onConfirm).toHaveBeenCalledWith({
      label: "신림역",
      lat: 37.4847,
      lng: 126.9291,
    });
  });

  it("검색 결과가 없으면 안내 문구를 보여준다", async () => {
    mockKakao("ZERO_RESULT", []);
    const user = userEvent.setup();
    render(<KakaoAddressSearchModal onConfirm={vi.fn()} onCancel={vi.fn()} />);

    await user.type(screen.getByPlaceholderText("장소명 또는 주소를 입력하세요"), "존재하지않는곳");
    await user.click(screen.getByRole("button", { name: "검색" }));

    expect(await screen.findByText("검색 결과가 없습니다.")).toBeInTheDocument();
  });

  it("취소를 누르면 onCancel을 호출한다", async () => {
    const onCancel = vi.fn();
    const user = userEvent.setup();
    render(<KakaoAddressSearchModal onConfirm={vi.fn()} onCancel={onCancel} />);

    await user.click(screen.getByRole("button", { name: "취소" }));
    expect(onCancel).toHaveBeenCalled();
  });
});
