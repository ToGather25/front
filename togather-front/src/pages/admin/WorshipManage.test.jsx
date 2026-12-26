import { describe, it, expect, vi, beforeEach } from "vite-plus/test";
import { screen, waitFor, fireEvent, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithChurch } from "@/test/renderWithChurch";
import WorshipManage from "./WorshipManage";

vi.mock("@/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}));

import api from "@/services/api";

function mockEmptyList() {
  api.get.mockResolvedValue({
    data: {
      data: { content: [], pageInfo: { page: 0, size: 200, totalElements: 0, totalPages: 1 } },
    },
  });
}

describe("WorshipManage — 설교 관리자 CRUD", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockEmptyList();
  });

  it("마운트 시 GET /church/admin/sermons로 목록을 조회해 보여준다", async () => {
    api.get.mockResolvedValue({
      data: {
        data: {
          content: [
            {
              id: "s1",
              sermonDate: "2026-05-25",
              worshipType: "주일 1부",
              title: "서버에서 온 설교",
              preacher: "김영수 담임목사",
              scripture: "롬 8:11",
              youtubeVideoId: null,
            },
          ],
          pageInfo: { page: 0, size: 200, totalElements: 1, totalPages: 1 },
        },
      },
    });

    renderWithChurch(<WorshipManage />, { withRouter: true });

    const table = within(await screen.findByTestId("worship-desktop-table"));
    expect(table.getByText("서버에서 온 설교")).toBeInTheDocument();
    expect(api.get).toHaveBeenCalledWith("/church/admin/sermons", {
      params: {
        keyword: undefined,
        worshipType: undefined,
        dateFrom: undefined,
        dateTo: undefined,
        page: 0,
        size: 200,
      },
    });
  });

  it("목록 조회에 실패하면 안내 문구를 보여준다(재시도 버튼 없음)", async () => {
    api.get.mockRejectedValueOnce(new Error("network error"));
    renderWithChurch(<WorshipManage />, { withRouter: true });

    expect(await screen.findByText("설교 목록을 불러오지 못했습니다.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "다시 시도" })).not.toBeInTheDocument();
  });

  it("조회수 컬럼이 없다", async () => {
    renderWithChurch(<WorshipManage />, { withRouter: true });
    await screen.findByText("등록된 설교가 없습니다.");
    expect(screen.queryByText("조회")).not.toBeInTheDocument();
  });

  it("설교 등록 모달에 유튜브 영상 검색/ID 직접 입력 두 방법이 한 섹션에 있다", async () => {
    const user = userEvent.setup();
    renderWithChurch(<WorshipManage />, { withRouter: true });
    await screen.findByText("등록된 설교가 없습니다.");

    await user.click(screen.getByRole("button", { name: "설교 등록" }));
    await user.click(screen.getByRole("button", { name: /^새로 만들기/ }));

    expect(screen.getByText("유튜브 영상")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "유튜브에서 불러오기" })).toBeInTheDocument();
    expect(
      screen.getByPlaceholderText("또는 watch?v= 뒤의 영상 ID를 직접 입력하세요"),
    ).toBeInTheDocument();
  });

  it("설교를 등록하면 createSermon을 호출하고 목록에 추가된다", async () => {
    api.post.mockResolvedValue({
      data: {
        data: {
          id: "s10",
          sermonDate: "2026-06-01",
          worshipType: "주일 1부",
          title: "새 설교",
          preacher: "홍길동 목사",
          scripture: "요 1:1",
          youtubeVideoId: "",
        },
      },
    });
    const user = userEvent.setup();
    const { container } = renderWithChurch(<WorshipManage />, { withRouter: true });
    await screen.findByText("등록된 설교가 없습니다.");

    await user.click(screen.getByRole("button", { name: "설교 등록" }));
    await user.click(screen.getByRole("button", { name: /^새로 만들기/ }));
    await user.type(screen.getByPlaceholderText("설교 제목 입력"), "새 설교");
    fireEvent.change(container.querySelector('input[type="date"]'), {
      target: { value: "2026-06-01" },
    });
    await user.click(screen.getByRole("button", { name: "등록" }));

    const table = within(await screen.findByTestId("worship-desktop-table"));
    expect(table.getByText("새 설교")).toBeInTheDocument();
    expect(api.post).toHaveBeenCalledWith(
      "/church/admin/sermons",
      expect.objectContaining({ title: "새 설교" }),
    );
  });

  it("설교를 삭제하면 deleteSermon을 호출하고 목록에서 사라진다", async () => {
    api.post.mockResolvedValue({
      data: {
        data: {
          id: "s10",
          sermonDate: "2026-06-01",
          worshipType: "주일 1부",
          title: "삭제될 설교",
          preacher: "",
          scripture: "",
          youtubeVideoId: "",
        },
      },
    });
    api.delete.mockResolvedValue({ data: null });
    vi.spyOn(window, "confirm").mockReturnValue(true);
    const user = userEvent.setup();
    const { container } = renderWithChurch(<WorshipManage />, { withRouter: true });
    await screen.findByText("등록된 설교가 없습니다.");

    await user.click(screen.getByRole("button", { name: "설교 등록" }));
    await user.click(screen.getByRole("button", { name: /^새로 만들기/ }));
    await user.type(screen.getByPlaceholderText("설교 제목 입력"), "삭제될 설교");
    fireEvent.change(container.querySelector('input[type="date"]'), {
      target: { value: "2026-06-01" },
    });
    await user.click(screen.getByRole("button", { name: "등록" }));
    const table = within(await screen.findByTestId("worship-desktop-table"));
    table.getByText("삭제될 설교");

    await user.click(table.getByRole("button", { name: "삭제" }));

    await waitFor(() => expect(api.delete).toHaveBeenCalledWith("/church/admin/sermons/s10"));
    expect(screen.queryByText("삭제될 설교")).not.toBeInTheDocument();
  });

  it("방송 버튼을 클릭해 예약하면 상태 배지와 시작 버튼이 나타난다", async () => {
    api.post
      .mockResolvedValueOnce({
        data: {
          data: {
            id: "s10",
            sermonDate: "2026-06-01",
            worshipType: "주일 1부",
            title: "방송용 설교",
            preacher: "",
            scripture: "",
            youtubeVideoId: "",
          },
        },
      })
      .mockResolvedValueOnce({ data: { data: { id: 1, status: "BEFORE" } } });
    const user = userEvent.setup();
    const { container } = renderWithChurch(<WorshipManage />, { withRouter: true });
    await screen.findByText("등록된 설교가 없습니다.");

    await user.click(screen.getByRole("button", { name: "설교 등록" }));
    await user.click(screen.getByRole("button", { name: /^새로 만들기/ }));
    await user.type(screen.getByPlaceholderText("설교 제목 입력"), "방송용 설교");
    fireEvent.change(container.querySelector('input[type="date"]'), {
      target: { value: "2026-06-01" },
    });
    await user.click(screen.getByRole("button", { name: "등록" }));
    const table1 = within(await screen.findByTestId("worship-desktop-table"));
    table1.getByText("방송용 설교");

    await user.click(table1.getByRole("button", { name: "방송" }));
    await user.type(
      screen.getByPlaceholderText("https://youtube.com/live/..."),
      "https://youtube.com/live/xyz",
    );
    await user.type(screen.getByLabelText("예정 시각"), "2026-06-01T09:00");
    await user.click(screen.getByRole("button", { name: "예약" }));

    expect(await screen.findByText("예약됨")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "방송 시작" })).toBeInTheDocument();
  });

  it("설교를 수정하면 updateSermon을 호출하고 목록의 제목이 바뀐다", async () => {
    api.post.mockResolvedValueOnce({
      data: {
        data: {
          id: "s10",
          sermonDate: "2026-06-01",
          worshipType: "주일 1부",
          title: "원래 제목",
          preacher: "홍길동 목사",
          scripture: "요 1:1",
          youtubeVideoId: "",
        },
      },
    });
    api.patch.mockResolvedValueOnce({
      data: {
        data: {
          id: "s10",
          sermonDate: "2026-06-01",
          worshipType: "주일 1부",
          title: "수정된 제목",
          preacher: "홍길동 목사",
          scripture: "요 1:1",
          youtubeVideoId: "",
        },
      },
    });
    const user = userEvent.setup();
    const { container } = renderWithChurch(<WorshipManage />, { withRouter: true });
    await screen.findByText("등록된 설교가 없습니다.");

    await user.click(screen.getByRole("button", { name: "설교 등록" }));
    await user.click(screen.getByRole("button", { name: /^새로 만들기/ }));
    await user.type(screen.getByPlaceholderText("설교 제목 입력"), "원래 제목");
    fireEvent.change(container.querySelector('input[type="date"]'), {
      target: { value: "2026-06-01" },
    });
    await user.click(screen.getByRole("button", { name: "등록" }));
    const editTable = within(await screen.findByTestId("worship-desktop-table"));
    editTable.getByText("원래 제목");

    await user.click(editTable.getByRole("button", { name: "수정" }));

    const titleInput = screen.getByPlaceholderText("설교 제목 입력");
    expect(titleInput).toHaveValue("원래 제목");
    await user.clear(titleInput);
    await user.type(titleInput, "수정된 제목");
    // 모달의 제출 버튼과 목록 행의 "수정" 버튼이 동시에 존재하므로,
    // DOM 순서상 먼저 렌더링되는 모달 쪽(첫 번째)을 선택한다.
    const submitButtons = screen.getAllByRole("button", { name: "수정" });
    await user.click(submitButtons[0]);

    await waitFor(() =>
      expect(api.patch).toHaveBeenCalledWith(
        "/church/admin/sermons/s10",
        expect.objectContaining({ title: "수정된 제목" }),
      ),
    );
    expect(await editTable.findByText("수정된 제목")).toBeInTheDocument();
    expect(screen.queryByText("원래 제목")).not.toBeInTheDocument();
  });

  it("방송 시작 후 종료하면 배지와 버튼이 각 단계에 맞게 바뀐다", async () => {
    api.post
      .mockResolvedValueOnce({
        data: {
          data: {
            id: "s10",
            sermonDate: "2026-06-01",
            worshipType: "주일 1부",
            title: "방송용 설교",
            preacher: "",
            scripture: "",
            youtubeVideoId: "",
          },
        },
      })
      .mockResolvedValueOnce({ data: { data: { id: 1, status: "BEFORE" } } })
      .mockResolvedValueOnce({ data: { data: { id: 1, status: "LIVE" } } })
      .mockResolvedValueOnce({ data: { data: { id: 1, status: "ENDED" } } });
    const user = userEvent.setup();
    const { container } = renderWithChurch(<WorshipManage />, { withRouter: true });
    await screen.findByText("등록된 설교가 없습니다.");

    await user.click(screen.getByRole("button", { name: "설교 등록" }));
    await user.click(screen.getByRole("button", { name: /^새로 만들기/ }));
    await user.type(screen.getByPlaceholderText("설교 제목 입력"), "방송용 설교");
    fireEvent.change(container.querySelector('input[type="date"]'), {
      target: { value: "2026-06-01" },
    });
    await user.click(screen.getByRole("button", { name: "등록" }));
    const broadcastTable = within(await screen.findByTestId("worship-desktop-table"));
    broadcastTable.getByText("방송용 설교");

    await user.click(broadcastTable.getByRole("button", { name: "방송" }));
    await user.type(
      screen.getByPlaceholderText("https://youtube.com/live/..."),
      "https://youtube.com/live/xyz",
    );
    await user.type(screen.getByLabelText("예정 시각"), "2026-06-01T09:00");
    await user.click(screen.getByRole("button", { name: "예약" }));
    await screen.findByText("예약됨");

    await user.click(screen.getByRole("button", { name: "방송 시작" }));

    await waitFor(() => expect(api.post).toHaveBeenCalledWith("/church/admin/broadcasts/1/start"));
    expect(await screen.findByText("방송 중")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "방송 종료" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "방송 종료" }));

    await waitFor(() => expect(api.post).toHaveBeenCalledWith("/church/admin/broadcasts/1/end"));
    expect(await screen.findByText("종료됨")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "방송 종료" })).not.toBeInTheDocument();
  });
});

describe("WorshipManage — 예배 목록 고도화(Phase C)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockEmptyList();
  });

  it("기간 검색(시작일/종료일)을 바꾸면 dateFrom/dateTo 파라미터로 다시 조회한다", async () => {
    renderWithChurch(<WorshipManage />, { withRouter: true });
    await screen.findByText("등록된 설교가 없습니다.");

    fireEvent.change(screen.getByLabelText("검색 시작일"), { target: { value: "2026-06-01" } });

    await waitFor(() =>
      expect(api.get).toHaveBeenLastCalledWith(
        "/church/admin/sermons",
        expect.objectContaining({
          params: expect.objectContaining({ dateFrom: "2026-06-01" }),
        }),
      ),
    );
  });

  it("설교가 10개를 넘으면 10개씩 페이지로 나뉘고, 다음 페이지에서 나머지가 보인다", async () => {
    const sermons = Array.from({ length: 11 }, (_, i) => ({
      id: `s${i + 1}`,
      sermonDate: `2026-06-${String(i + 1).padStart(2, "0")}`,
      worshipType: "주일 1부",
      title: `설교 ${i + 1}`,
      preacher: "",
      scripture: "",
      youtubeVideoId: null,
    }));
    api.get.mockResolvedValue({
      data: {
        data: {
          content: sermons,
          pageInfo: { page: 0, size: 200, totalElements: 11, totalPages: 1 },
        },
      },
    });
    const user = userEvent.setup();
    renderWithChurch(<WorshipManage />, { withRouter: true });
    const table = within(await screen.findByTestId("worship-desktop-table"));
    table.getByText("설교 1");

    expect(table.queryByText("설교 11")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "2" }));

    expect(table.queryByText("설교 1")).not.toBeInTheDocument();
    expect(table.getByText("설교 11")).toBeInTheDocument();
  });

  it("주보 '연결 안됨' 배지를 클릭하면 주보 선택 팝업이 열리고, 후보를 고르면 연결된다", async () => {
    api.get.mockImplementation((url) => {
      if (url === "/church/admin/sermons") {
        return Promise.resolve({
          data: {
            data: {
              content: [
                {
                  id: "s1",
                  sermonDate: "2026-06-14",
                  worshipType: "주일 1부",
                  title: "부활의 능력",
                  preacher: "김영수 목사",
                  scripture: "롬 8:11",
                  youtubeVideoId: null,
                  juboId: null,
                  juboLinkManual: false,
                },
              ],
              pageInfo: { page: 0, size: 200, totalElements: 1, totalPages: 1 },
            },
          },
        });
      }
      if (url === "/church/admin/jubo-candidates") {
        return Promise.resolve({
          data: {
            data: [{ id: 7, issueNo: "제10-7", juboDate: "2026-06-14", matchedLabel: "주일 1부" }],
          },
        });
      }
      return Promise.resolve({ data: { data: [] } });
    });
    api.put.mockResolvedValue({
      data: {
        data: {
          id: "s1",
          sermonDate: "2026-06-14",
          worshipType: "주일 1부",
          title: "부활의 능력",
          preacher: "김영수 목사",
          scripture: "롬 8:11",
          youtubeVideoId: null,
          juboId: 7,
          juboLinkManual: true,
        },
      },
    });
    const user = userEvent.setup();
    renderWithChurch(<WorshipManage />, { withRouter: true });
    const linkTable = within(await screen.findByTestId("worship-desktop-table"));
    linkTable.getByText("부활의 능력");

    await user.click(linkTable.getByRole("button", { name: "연결 안됨" }));

    expect(await screen.findByText("제10-7")).toBeInTheDocument();
    await user.click(screen.getByText("제10-7"));

    await waitFor(() =>
      expect(api.put).toHaveBeenCalledWith("/church/admin/sermons/s1/jubo-link", { juboId: 7 }),
    );
    expect(await linkTable.findByRole("button", { name: "연결됨" })).toBeInTheDocument();
  });

  it("설교 등록 모달에서 설교자를 교적부에서 검색해 고를 수 있다", async () => {
    api.get.mockImplementation((url) => {
      if (url === "/church/admin/sermons") {
        return Promise.resolve({
          data: {
            data: {
              content: [],
              pageInfo: { page: 0, size: 200, totalElements: 0, totalPages: 1 },
            },
          },
        });
      }
      if (url === "/church/admin/members") {
        return Promise.resolve({
          data: {
            data: {
              content: [
                {
                  id: "m1",
                  name: "홍길동",
                  birthDate: "",
                  phone: "",
                  newcomer: false,
                  registeredAt: "",
                },
              ],
              pageInfo: { page: 0, size: 10, totalElements: 1, totalPages: 1 },
            },
          },
        });
      }
      return Promise.resolve({ data: { data: [] } });
    });
    const user = userEvent.setup();
    renderWithChurch(<WorshipManage />, { withRouter: true });
    await screen.findByText("등록된 설교가 없습니다.");

    await user.click(screen.getByRole("button", { name: "설교 등록" }));
    await user.click(screen.getByRole("button", { name: /^새로 만들기/ }));
    await user.click(screen.getByRole("button", { name: "교적부에서 검색" }));
    await user.type(screen.getByPlaceholderText("이름으로 교적부 검색"), "홍길동");
    await user.click(screen.getByRole("button", { name: "검색" }));

    await user.click(await screen.findByRole("button", { name: "홍길동" }));

    expect(screen.getByRole("button", { name: "홍길동" })).toBeInTheDocument();
  });
});

describe("WorshipManage — 탭 전환", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockEmptyList();
  });

  it("'예배 종류 설정' 탭을 누르면 예배 목록 대신 예배 종류 편집 화면이 뜨고, 설교 등록 버튼이 사라진다", async () => {
    const user = userEvent.setup();
    renderWithChurch(<WorshipManage />, { withRouter: true });
    await screen.findByText("등록된 설교가 없습니다.");

    await user.click(screen.getByRole("button", { name: "예배 종류 설정" }));

    expect(await screen.findByRole("heading", { name: "예배 종류 설정" })).toBeInTheDocument();
    expect(screen.getByText("정기 예배")).toBeInTheDocument();
    expect(screen.getByText("부서별 예배")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "설교 등록" })).not.toBeInTheDocument();
  });
});

describe("WorshipManage — 예배 등록 두 갈래 플로우(Phase E)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockEmptyList();
  });

  it("'설교 등록'을 누르면 방법 선택 모달이 뜬다", async () => {
    const user = userEvent.setup();
    renderWithChurch(<WorshipManage />, { withRouter: true });
    await screen.findByText("등록된 설교가 없습니다.");

    await user.click(screen.getByRole("button", { name: "설교 등록" }));

    expect(screen.getByRole("button", { name: /^주보에서 가져오기/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^새로 만들기/ })).toBeInTheDocument();
  });

  it("주보에서 가져오기 → 주보 선택 → 등록하면 설교 생성과 주보 연결이 함께 일어난다", async () => {
    api.get.mockImplementation((url) => {
      if (url === "/church/admin/sermons") {
        return Promise.resolve({
          data: {
            data: {
              content: [],
              pageInfo: { page: 0, size: 200, totalElements: 0, totalPages: 1 },
            },
          },
        });
      }
      if (url.startsWith("/churches/") && url.endsWith("/jubo")) {
        return Promise.resolve({
          data: {
            data: [
              {
                id: 7,
                issueNo: "제10-7",
                juboDate: "2026-06-14",
                title: "부활의 능력",
                scripture: "롬 8:11",
              },
            ],
          },
        });
      }
      if (url.startsWith("/churches/") && url.endsWith("/jubo/current")) {
        return Promise.reject(new Error("no current issue"));
      }
      if (url.startsWith("/churches/") && url.endsWith("/jubo/7")) {
        return Promise.resolve({
          data: {
            data: {
              id: 7,
              issueNo: "제10-7",
              juboDate: "2026-06-14",
              title: "부활의 능력",
              scripture: "롬 8:11",
              sections: {
                WORSHIP_SERVICES: ["주일 1부"],
                WORSHIP_ORDER: { "주일 1부": [{ role: "설교", name: "김영수 목사" }] },
              },
            },
          },
        });
      }
      return Promise.resolve({ data: { data: [] } });
    });
    api.post.mockResolvedValue({
      data: {
        data: {
          id: "s10",
          sermonDate: "2026-06-14",
          worshipType: "주일 1부",
          title: "부활의 능력",
          preacher: "김영수 목사",
          scripture: "롬 8:11",
          youtubeVideoId: "",
        },
      },
    });
    api.put.mockResolvedValue({
      data: {
        data: {
          id: "s10",
          sermonDate: "2026-06-14",
          worshipType: "주일 1부",
          title: "부활의 능력",
          preacher: "김영수 목사",
          scripture: "롬 8:11",
          youtubeVideoId: "",
          juboId: 7,
          juboLinkManual: true,
        },
      },
    });
    const user = userEvent.setup();
    renderWithChurch(<WorshipManage />, { withRouter: true });
    await screen.findByText("등록된 설교가 없습니다.");

    await user.click(screen.getByRole("button", { name: "설교 등록" }));
    await user.click(screen.getByRole("button", { name: /^주보에서 가져오기/ }));
    // 후보 주보가 1건뿐이라 목록 선택 없이 바로 미리보기 폼으로 넘어간다.
    await user.selectOptions(
      await screen.findByRole("combobox", { name: "예배 구분" }),
      "주일 1부",
    );
    await user.click(screen.getByRole("button", { name: "등록" }));

    await waitFor(() =>
      expect(api.post).toHaveBeenCalledWith(
        "/church/admin/sermons",
        expect.objectContaining({ title: "부활의 능력", worshipType: "주일 1부" }),
      ),
    );
    expect(api.put).toHaveBeenCalledWith("/church/admin/sermons/s10/jubo-link", { juboId: 7 });
    const importTable = within(await screen.findByTestId("worship-desktop-table"));
    expect(importTable.getByText("부활의 능력")).toBeInTheDocument();
  });

  it("같은 날짜·구분의 설교가 이미 있으면 등록을 막는다", async () => {
    api.get.mockResolvedValue({
      data: {
        data: {
          content: [
            {
              id: "s1",
              sermonDate: "2026-06-01",
              worshipType: "주일 1부",
              title: "기존 설교",
              preacher: "",
              scripture: "",
              youtubeVideoId: "",
            },
          ],
          pageInfo: { page: 0, size: 200, totalElements: 1, totalPages: 1 },
        },
      },
    });
    const user = userEvent.setup();
    const { container } = renderWithChurch(<WorshipManage />, { withRouter: true });
    await screen.findByTestId("worship-desktop-table");

    await user.click(screen.getByRole("button", { name: "설교 등록" }));
    await user.click(screen.getByRole("button", { name: /^새로 만들기/ }));
    await user.type(screen.getByPlaceholderText("설교 제목 입력"), "중복 시도");
    fireEvent.change(container.querySelector('input[type="date"]'), {
      target: { value: "2026-06-01" },
    });
    await user.click(screen.getByRole("button", { name: "등록" }));

    expect(await screen.findByText("이미 등록된 예배입니다.")).toBeInTheDocument();
    expect(api.post).not.toHaveBeenCalled();
  });
});
