import { describe, it, expect, vi, beforeEach } from "vite-plus/test";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithChurch } from "@/test/renderWithChurch";
import GalleryManage from "./GalleryManage";

vi.mock("@/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}));

import api from "@/services/api";

const COMMUNITIES = [{ id: 1, name: "청년부", desc: "청년들의 모임" }];
const PHOTOS = [{ id: 10, communityId: 1, title: "여름 수련회", date: "2026년 8월 1일", desc: "", imageUrl: null }];

describe("GalleryManage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.get.mockImplementation((url) => {
      if (url === "/churches/1/communities") {
        return Promise.resolve({ data: { data: COMMUNITIES } });
      }
      return Promise.resolve({ data: { data: PHOTOS } });
    });
  });

  it("공동체 목록을 불러와 렌더링한다", async () => {
    renderWithChurch(<GalleryManage />);
    expect(await screen.findByText("청년부")).toBeInTheDocument();
  });

  it("공동체를 등록하면 createCommunity를 호출하고 목록에 추가된다", async () => {
    api.post.mockResolvedValue({ data: { data: { id: 2, name: "새가족부", desc: "" } } });
    const user = userEvent.setup();
    renderWithChurch(<GalleryManage />);
    await screen.findByText("청년부");

    await user.click(screen.getByRole("button", { name: "공동체 등록" }));
    await user.type(screen.getByPlaceholderText("예) 청년부"), "새가족부");
    await user.click(screen.getByRole("button", { name: "등록" }));

    expect(await screen.findByText("새가족부")).toBeInTheDocument();
    expect(api.post).toHaveBeenCalledWith(
      "/church/admin/communities",
      expect.objectContaining({ name: "새가족부" }),
    );
  });

  it("공동체를 선택하면 해당 사진만 조회한다", async () => {
    const user = userEvent.setup();
    renderWithChurch(<GalleryManage />);
    await screen.findByText("청년부");

    await user.click(screen.getByText("청년부"));

    expect(await screen.findByText("여름 수련회")).toBeInTheDocument();
    expect(api.get).toHaveBeenCalledWith("/churches/1/gallery", {
      params: { communityId: 1, limit: 200 },
    });
  });

  it("사진을 등록하면 createPhoto를 호출하고 그리드에 추가된다", async () => {
    api.post.mockImplementation((url) => {
      if (url === "/church/admin/uploads") {
        return Promise.resolve({ data: { data: { url: "https://cdn.test/photo.jpg" } } });
      }
      return Promise.resolve({ data: { data: { id: 11, communityId: 1, title: "가을 야유회" } } });
    });
    const user = userEvent.setup();
    renderWithChurch(<GalleryManage />);
    await screen.findByText("청년부");
    await user.click(screen.getByText("청년부"));
    await screen.findByText("여름 수련회");

    await user.click(screen.getByRole("button", { name: "사진 등록" }));
    await user.type(screen.getByPlaceholderText("예) 여름 수련회"), "가을 야유회");
    const file = new File(["img"], "photo.jpg", { type: "image/jpeg" });
    await user.upload(screen.getByLabelText("이미지 선택"), file);
    await waitFor(() => expect(screen.getByRole("button", { name: /^등록/ })).not.toBeDisabled());
    await user.click(screen.getByRole("button", { name: /^등록/ }));

    expect(await screen.findByText("가을 야유회")).toBeInTheDocument();
    expect(api.post).toHaveBeenCalledWith(
      "/church/admin/gallery",
      expect.objectContaining({ communityId: 1, title: "가을 야유회", imageUrl: "https://cdn.test/photo.jpg" }),
    );
  });

  it("사진을 여러 장 고르면 같은 제목/날짜로 장 수만큼 createPhoto를 호출한다", async () => {
    let uploadCount = 0;
    api.post.mockImplementation((url) => {
      if (url === "/church/admin/uploads") {
        uploadCount += 1;
        return Promise.resolve({ data: { data: { url: `https://cdn.test/photo-${uploadCount}.jpg` } } });
      }
      return Promise.resolve({ data: { data: { id: 100 + uploadCount, communityId: 1, title: "가을 야유회" } } });
    });
    const user = userEvent.setup();
    renderWithChurch(<GalleryManage />);
    await screen.findByText("청년부");
    await user.click(screen.getByText("청년부"));
    await screen.findByText("여름 수련회");

    await user.click(screen.getByRole("button", { name: "사진 등록" }));
    await user.type(screen.getByPlaceholderText("예) 여름 수련회"), "가을 야유회");
    const files = [
      new File(["a"], "a.jpg", { type: "image/jpeg" }),
      new File(["b"], "b.jpg", { type: "image/jpeg" }),
    ];
    await user.upload(screen.getByLabelText("이미지 선택"), files);
    await waitFor(() => expect(screen.getByRole("button", { name: /^등록 \(2장\)/ })).not.toBeDisabled());
    await user.click(screen.getByRole("button", { name: /^등록 \(2장\)/ }));

    await waitFor(() => {
      const galleryCalls = api.post.mock.calls.filter(([url]) => url === "/church/admin/gallery");
      expect(galleryCalls).toHaveLength(2);
    });
    const galleryCalls = api.post.mock.calls.filter(([url]) => url === "/church/admin/gallery");
    expect(galleryCalls[0][1]).toMatchObject({ title: "가을 야유회", imageUrl: "https://cdn.test/photo-1.jpg" });
    expect(galleryCalls[1][1]).toMatchObject({ title: "가을 야유회", imageUrl: "https://cdn.test/photo-2.jpg" });
  });

  it("사진을 삭제하면 deletePhoto를 호출하고 그리드에서 제거된다", async () => {
    api.delete.mockResolvedValue({ data: null });
    vi.spyOn(window, "confirm").mockReturnValue(true);
    const user = userEvent.setup();
    renderWithChurch(<GalleryManage />);
    await screen.findByText("청년부");
    await user.click(screen.getByText("청년부"));
    await screen.findByText("여름 수련회");

    await user.click(screen.getByRole("button", { name: "삭제" }));

    await waitFor(() => expect(api.delete).toHaveBeenCalledWith("/church/admin/gallery/10"));
    expect(screen.queryByText("여름 수련회")).not.toBeInTheDocument();
  });

  it("사진 등록이 실패하면 모달이 닫히지 않고 인라인 에러 메시지가 뜬다", async () => {
    api.post.mockImplementation((url) => {
      if (url === "/church/admin/uploads") {
        return Promise.resolve({ data: { data: { url: "https://cdn.test/photo.jpg" } } });
      }
      return Promise.reject(new Error("network error"));
    });
    const user = userEvent.setup();
    renderWithChurch(<GalleryManage />);
    await screen.findByText("청년부");
    await user.click(screen.getByText("청년부"));
    await screen.findByText("여름 수련회");

    await user.click(screen.getByRole("button", { name: "사진 등록" }));
    await user.type(screen.getByPlaceholderText("예) 여름 수련회"), "가을 야유회");
    const file = new File(["img"], "photo.jpg", { type: "image/jpeg" });
    await user.upload(screen.getByLabelText("이미지 선택"), file);
    await waitFor(() => expect(screen.getByRole("button", { name: /^등록/ })).not.toBeDisabled());
    await user.click(screen.getByRole("button", { name: /^등록/ }));

    expect(
      await screen.findByText("사진 등록에 실패했습니다. 잠시 후 다시 시도해 주세요."),
    ).toBeInTheDocument();
    expect(screen.getByPlaceholderText("예) 여름 수련회")).toBeInTheDocument();
  });

  it("사진 삭제가 실패하면 인라인 에러 메시지가 뜨고 사진이 그리드에서 사라지지 않는다", async () => {
    api.delete.mockRejectedValue(new Error("network error"));
    vi.spyOn(window, "confirm").mockReturnValue(true);
    const user = userEvent.setup();
    renderWithChurch(<GalleryManage />);
    await screen.findByText("청년부");
    await user.click(screen.getByText("청년부"));
    await screen.findByText("여름 수련회");

    await user.click(screen.getByRole("button", { name: "삭제" }));

    expect(
      await screen.findByText("사진 삭제에 실패했습니다. 잠시 후 다시 시도해 주세요."),
    ).toBeInTheDocument();
    expect(screen.getByText("여름 수련회")).toBeInTheDocument();
  });

  it("삭제 확인 대화상자에서 취소하면 deletePhoto를 호출하지 않는다", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(false);
    const user = userEvent.setup();
    renderWithChurch(<GalleryManage />);
    await screen.findByText("청년부");
    await user.click(screen.getByText("청년부"));
    await screen.findByText("여름 수련회");

    await user.click(screen.getByRole("button", { name: "삭제" }));

    expect(api.delete).not.toHaveBeenCalled();
    expect(screen.getByText("여름 수련회")).toBeInTheDocument();
  });

  it("같은 제목/날짜 사진 여러 장은 그리드에서 캐러셀 한 장으로 묶인다", async () => {
    api.get.mockImplementation((url) => {
      if (url === "/churches/1/communities") {
        return Promise.resolve({ data: { data: COMMUNITIES } });
      }
      return Promise.resolve({
        data: {
          data: [
            { id: 20, communityId: 1, title: "가을 야유회", date: "2026년 9월 1일", desc: "", imageUrl: "a.jpg" },
            { id: 21, communityId: 1, title: "가을 야유회", date: "2026년 9월 1일", desc: "", imageUrl: "b.jpg" },
          ],
        },
      });
    });
    const user = userEvent.setup();
    renderWithChurch(<GalleryManage />);
    await screen.findByText("청년부");
    await user.click(screen.getByText("청년부"));

    expect(await screen.findByText("가을 야유회")).toBeInTheDocument();
    expect(screen.getAllByText("가을 야유회")).toHaveLength(1);
    expect(screen.getByText("1/2")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "다음 사진" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "다음 사진" }));
    expect(screen.getByText("2/2")).toBeInTheDocument();
  });

  it("공동체 조회 실패 시 안내 문구를 보여준다(재시도 버튼 없음)", async () => {
    api.get.mockRejectedValueOnce(new Error("network error"));
    renderWithChurch(<GalleryManage />);

    expect(await screen.findByText("공동체를 불러오지 못했습니다.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "다시 시도" })).not.toBeInTheDocument();
  });
});
