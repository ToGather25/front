import { describe, it, expect, vi, beforeEach } from "vite-plus/test";
import { render } from "@testing-library/react";
import KakaoAddressSearchModal from "./KakaoAddressSearchModal";

function mockDaumPostcode(impl) {
  window.daum = { Postcode: vi.fn(impl) };
}

function mockKakaoGeocoder(status = "OK", result = [{ x: "126.9291", y: "37.4847" }]) {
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

describe("KakaoAddressSearchModal", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    delete window.daum;
    delete window.kakao;
  });

  it("마운트되면 바로 daum.Postcode 팝업을 연다", () => {
    const open = vi.fn();
    mockDaumPostcode(function () {
      // oxlint-disable-next-line no-this-in-sfc
      this.open = open;
    });
    render(<KakaoAddressSearchModal onConfirm={vi.fn()} onCancel={vi.fn()} />);
    expect(window.daum.Postcode).toHaveBeenCalled();
    expect(open).toHaveBeenCalled();
  });

  it("주소를 고르면 좌표를 변환해 onConfirm을 호출한다", () => {
    mockKakaoGeocoder();
    let oncomplete;
    mockDaumPostcode(function ({ oncomplete: fn }) {
      oncomplete = fn;
      // oxlint-disable-next-line no-this-in-sfc
      this.open = vi.fn();
    });
    const onConfirm = vi.fn();
    render(<KakaoAddressSearchModal onConfirm={onConfirm} onCancel={vi.fn()} />);

    oncomplete({ roadAddress: "서울 관악구 신림로 300", jibunAddress: "", address: "" });

    expect(onConfirm).toHaveBeenCalledWith({
      label: "서울 관악구 신림로 300",
      lat: 37.4847,
      lng: 126.9291,
    });
  });

  it("좌표 변환에 실패해도 주소만으로 onConfirm을 호출한다", () => {
    mockKakaoGeocoder("ZERO_RESULT", []);
    let oncomplete;
    mockDaumPostcode(function ({ oncomplete: fn }) {
      oncomplete = fn;
      // oxlint-disable-next-line no-this-in-sfc
      this.open = vi.fn();
    });
    const onConfirm = vi.fn();
    render(<KakaoAddressSearchModal onConfirm={onConfirm} onCancel={vi.fn()} />);

    oncomplete({ roadAddress: "", jibunAddress: "서울 관악구 신림동 300", address: "" });

    expect(onConfirm).toHaveBeenCalledWith({
      label: "서울 관악구 신림동 300",
      lat: null,
      lng: null,
    });
  });

  it("사용자가 팝업을 닫기 버튼으로 직접 닫으면 onCancel을 호출한다", () => {
    let onclose;
    mockDaumPostcode(function ({ onclose: fn }) {
      onclose = fn;
      // oxlint-disable-next-line no-this-in-sfc
      this.open = vi.fn();
    });
    const onCancel = vi.fn();
    render(<KakaoAddressSearchModal onConfirm={vi.fn()} onCancel={onCancel} />);

    onclose("FORCE_CLOSE");
    expect(onCancel).toHaveBeenCalled();
  });

  it("카카오 우편번호 스크립트가 없으면 onCancel을 호출한다", () => {
    const onCancel = vi.fn();
    render(<KakaoAddressSearchModal onConfirm={vi.fn()} onCancel={onCancel} />);
    expect(onCancel).toHaveBeenCalled();
  });
});
