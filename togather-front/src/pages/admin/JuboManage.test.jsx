import { describe, it, expect, vi, beforeEach } from "vite-plus/test";
import { screen, waitFor, act, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useNavigate } from "react-router";
import { renderWithChurch } from "@/test/renderWithChurch";
import JuboManage from "./JuboManage";

/** 브라우저의 "뒤로가기"를 테스트에서 흉내낸다 — JuboManage와 같은 라우터 아래 렌더해
 * navigate(-1)로 직전 history 엔트리로 돌아간다(useBlocker가 가로채면 확인 모달이 먼저 뜬다). */
function TestBackButton() {
  const navigate = useNavigate();
  return (
    <button type="button" onClick={() => navigate(-1)}>
      테스트용 브라우저 뒤로가기
    </button>
  );
}

vi.mock("@/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}));

import api from "@/services/api";

function mockPrefillGets() {
  api.get.mockImplementation((url) => {
    if (url === "/church/admin/jubo") {
      return Promise.resolve({ data: { data: [] } });
    }
    if (url.includes("/draft")) {
      return Promise.reject({ response: { status: 404 } });
    }
    if (url.includes("/settings")) {
      return Promise.resolve({ data: { data: { juboTemplateVersion: "v1" } } });
    }
    if (url.includes("worship-services")) {
      return Promise.resolve({ data: { data: [{ label: "주일 오전예배", time: "오전 9:00" }] } });
    }
    if (url.includes("worship-order")) {
      return Promise.resolve({
        data: { data: { "주일 오전예배": [{ role: "예배 부름", name: "성가대" }] } },
      });
    }
    if (url.includes("volunteer")) {
      return Promise.resolve({
        data: { data: [{ role: "대표기도", part1: "000", part2: "000" }] },
      });
    }
    if (url.includes("offering")) {
      return Promise.resolve({ data: { data: [{ title: "십일조", items: ["OOO 외 00명"] }] } });
    }
    if (url.includes("support")) {
      return Promise.resolve({
        data: { data: [{ organization: "베트남", target: "선교사님", region: "구역명" }] },
      });
    }
    if (url.includes("districts")) {
      return Promise.resolve({
        data: { data: [{ name: "1구역", location: "장소", time: "시간", leader: "OOO 집사" }] },
      });
    }
    if (url.includes("ministers")) {
      return Promise.resolve({ data: { data: [{ title: "교역자", items: ["담임목사 | OOO"] }] } });
    }
    if (url.includes("cover")) {
      return Promise.resolve({
        data: { data: { photos: { church: "https://example.com/church.jpg" } } },
      });
    }
    if (url.includes("news")) {
      return Promise.resolve({
        data: { data: [{ title: "정기모임", items: ["금요기도회"] }] },
      });
    }
    if (url.includes("prayer-topics")) {
      return Promise.resolve({
        data: {
          data: [{ title: "다음 세대를 위한 기도", subtitle: "교사 헌신자", category: "사역" }],
        },
      });
    }
    if (url.includes("sermon-note")) {
      return Promise.resolve({
        data: {
          data: { title: "은혜 위에 은혜러라", scripture: "요한복음 1장 16절", outline: [] },
        },
      });
    }
    return Promise.reject(new Error(`unexpected GET url: ${url}`));
  });
}

const SECTION_URL_FRAGMENTS = [
  "worship-services",
  "worship-order",
  "volunteer",
  "offering",
  "support",
  "districts",
  "ministers",
  "cover",
  "news",
  "prayer-topics",
  "sermon-note",
];

/** 섹션 10개의 직전 발행본 조회가 전부 실패하는 상황을 흉내낸다 — 섹션마다 중복
 * 안내가 뜨지 않고 토스트 하나만 뜨는지 확인하기 위함. */
function mockPrefillGetsAllFail() {
  api.get.mockImplementation((url) => {
    if (url === "/church/admin/jubo") return Promise.resolve({ data: { data: [] } });
    if (url.includes("/draft")) return Promise.reject({ response: { status: 404 } });
    if (url.includes("/settings"))
      return Promise.resolve({ data: { data: { juboTemplateVersion: "v1" } } });
    if (SECTION_URL_FRAGMENTS.some((frag) => url.includes(frag))) {
      return Promise.reject(new Error("network error"));
    }
    return Promise.reject(new Error(`unexpected GET url: ${url}`));
  });
}

/** DatePicker(커스텀 캘린더)에서 특정 날짜를 고른다 — 연/월 드롭다운으로 바로 이동한 뒤
 * 날짜 숫자를 클릭한다. */
async function pickDate(user, label, iso) {
  const [y, m, d] = iso.split("-").map(Number);
  await user.click(screen.getByLabelText(label));
  const popover = within(screen.getByTestId("date-picker-popover"));
  await user.selectOptions(popover.getByLabelText("연도 선택"), String(y));
  await user.selectOptions(popover.getByLabelText("월 선택"), String(m - 1));
  await user.click(popover.getByText(String(d), { exact: true }));
}

function mockCreateOnce() {
  api.post.mockResolvedValueOnce({
    data: { data: { id: 42, issueNo: "제10-8", juboDate: "2026-06-01", published: false } },
  });
}

async function createIssue(user) {
  await user.click(await screen.findByRole("button", { name: "새 주보 발행" }));
  await user.type(screen.getByLabelText("호수"), "제10-8");
  await pickDate(user, "날짜", "2026-06-01");
  await user.click(screen.getByRole("button", { name: "작성 시작" }));
  await screen.findByRole("button", { name: "완료" });
}

describe("JuboManage — 주보 관리", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mockPrefillGets();
  });

  it("호수/날짜를 입력해 작성 시작하면 createJuboIssue를 호출하고 섹션 에디터가 나타난다", async () => {
    mockCreateOnce();
    const user = userEvent.setup();
    renderWithChurch(<JuboManage />, { withRouter: true });

    await createIssue(user);

    expect(api.post).toHaveBeenCalledWith("/church/admin/jubo", {
      issueNo: "제10-8",
      juboDate: "2026-06-01",
      juboTemplateVersion: "v1",
    });
    expect(screen.getByText("예배")).toBeInTheDocument();
    expect(screen.getByText("봉사")).toBeInTheDocument();
  });

  it("섹션 10개의 직전 발행본 조회가 전부 실패해도 안내는 한 번만 뜬다", async () => {
    mockPrefillGetsAllFail();
    mockCreateOnce();
    const user = userEvent.setup();
    renderWithChurch(<JuboManage />, { withRouter: true });

    await createIssue(user);

    expect(
      await screen.findAllByText("직전 발행본을 불러오지 못했습니다. 다시 시도해 주세요."),
    ).toHaveLength(1);
  });

  it("미발행 초안이 있으면 새로고침 후에도 작성 폼 대신 같은 초안의 섹션 에디터를 바로 보여준다", async () => {
    api.get.mockImplementation((url) => {
      if (url === "/church/admin/jubo") return Promise.resolve({ data: { data: [] } });
      if (url.includes("/draft")) {
        return Promise.resolve({
          data: { data: { id: 99, issueNo: "제10-9", juboDate: "2026-07-01", published: false } },
        });
      }
      if (url.includes("/settings")) {
        return Promise.resolve({ data: { data: { juboTemplateVersion: "v1" } } });
      }
      return Promise.resolve({ data: { data: [] } });
    });
    renderWithChurch(<JuboManage />, { withRouter: true });

    expect(await screen.findByText("예배")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "작성 시작" })).not.toBeInTheDocument();
  });

  it("자동 복원된 초안에서 취소를 확인하면 목록으로 돌아가고, 다시 자동으로 열리지 않는다", async () => {
    // mockPrefillGets()로 섹션 10개의 직전 발행본 모양을 전부 정상 세팅해두고, /draft
    // 응답만 "미발행 초안이 있음"으로 덮어쓴다 — 그래야 각 SectionEditor가 엉뚱한
    // 모양의 응답을 받아 렌더 중 터지지 않는다.
    mockPrefillGets();
    const defaultImpl = api.get.getMockImplementation();
    api.get.mockImplementation((url) => {
      if (url.includes("/draft")) {
        return Promise.resolve({
          data: { data: { id: 99, issueNo: "제10-9", juboDate: "2026-07-01", published: false } },
        });
      }
      return defaultImpl(url);
    });
    const user = userEvent.setup();
    renderWithChurch(<JuboManage />, { withRouter: true });
    await screen.findByText("예배");

    await user.click(screen.getByRole("button", { name: "취소" }));
    await user.click(screen.getByRole("button", { name: "저장 안 하고 나가기" }));

    // draft 조회 응답은 그대로 남아있어도(같은 juboId=99), 한 번 취소한 뒤에는
    // useEffect가 다시 자동으로 열어버리면 안 된다 — 목록으로 완전히 빠져나와야 한다.
    expect(await screen.findByRole("button", { name: "새 주보 발행" })).toBeInTheDocument();
    expect(screen.queryByText("예배")).not.toBeInTheDocument();
  });

  it("초안에 저장된 섹션 본문이 있으면 공개 발행본 조회 없이 그 내용으로 복원한다(발행본이 아예 없어 404여도)", async () => {
    api.get.mockImplementation((url) => {
      if (url === "/church/admin/jubo") return Promise.resolve({ data: { data: [] } });
      if (url.includes("/draft")) {
        return Promise.resolve({
          data: {
            data: {
              id: 99,
              issueNo: "제10-9",
              juboDate: "2026-07-01",
              published: false,
              juboTemplateVersion: "v2",
              sections: {
                WORSHIP_SERVICES: [{ label: "새벽예배", time: "오전 5:00" }],
                WORSHIP_ORDER: { 새벽예배: [{ role: "기도", name: "김집사" }] },
                DISTRICTS: [
                  { name: "3구역", location: "경로당", time: "저녁 7시", leader: "박집사" },
                ],
                VOLUNTEER: [],
                OFFERING: [],
                SUPPORT: [],
                MINISTERS: [],
                COVER: { photos: {} },
                NEWS: [],
                PRAYER_TOPICS: [],
                SERMON_NOTE: { title: "", scripture: "", outline: [] },
              },
            },
          },
        });
      }
      if (url.includes("/settings")) {
        return Promise.resolve({ data: { data: { juboTemplateVersion: "v1" } } });
      }
      // 운영에 발행본이 아예 없는 상황 — 공개 섹션 조회는 전부 404.
      if (SECTION_URL_FRAGMENTS.some((frag) => url.includes(frag))) {
        return Promise.reject({ response: { status: 404 } });
      }
      return Promise.reject(new Error(`unexpected GET url: ${url}`));
    });
    renderWithChurch(<JuboManage />, { withRouter: true });

    expect(await screen.findByDisplayValue("새벽예배")).toBeInTheDocument();
    expect(screen.getByDisplayValue("오전 5:00")).toBeInTheDocument();
    expect(screen.getByDisplayValue("기도")).toBeInTheDocument();
    expect(screen.getByDisplayValue("3구역")).toBeInTheDocument();
    expect(screen.getByDisplayValue("박집사")).toBeInTheDocument();
    // 섹션 공개 조회가 전부 404였지만, 초안 복원이라 그 실패 안내는 뜨지 않는다.
    expect(
      screen.queryByText("직전 발행본을 불러오지 못했습니다. 다시 시도해 주세요."),
    ).not.toBeInTheDocument();
  });

  it("교회 기본 버전 조회가 늦게 와도 이미 복원된 초안의 버전을 바꾸지 않는다", async () => {
    let resolveSettings;
    api.get.mockImplementation((url) => {
      if (url === "/church/admin/jubo") return Promise.resolve({ data: { data: [] } });
      if (url.includes("/draft")) {
        return Promise.resolve({
          data: {
            data: {
              id: 99,
              issueNo: "제10-9",
              juboDate: "2026-07-01",
              published: false,
              juboTemplateVersion: "v2",
              sections: {},
            },
          },
        });
      }
      if (url.includes("/settings")) {
        return new Promise((resolve) => {
          resolveSettings = () => resolve({ data: { data: { juboTemplateVersion: "v1" } } });
        });
      }
      return Promise.reject({ response: { status: 404 } });
    });
    api.put.mockResolvedValue({ data: null });
    const user = userEvent.setup();
    renderWithChurch(<JuboManage />, { withRouter: true });
    await screen.findByText("예배");

    // 교회 기본 버전(v1) 응답이 초안 복원보다 늦게 도착한다 — 그래도 이 호의 버전(v2)을
    // 덮어쓰면 안 된다.
    resolveSettings();
    await new Promise((r) => setTimeout(r, 0));

    await user.click(screen.getByRole("button", { name: "임시저장" }));

    await waitFor(() =>
      expect(api.put).toHaveBeenCalledWith(
        "/church/admin/jubo/99/draft",
        expect.objectContaining({ juboTemplateVersion: "v2" }),
      ),
    );
  });

  it("주보 생성이 실패하면 에러 메시지를 보여준다", async () => {
    api.post.mockRejectedValueOnce(new Error("network error"));
    const user = userEvent.setup();
    renderWithChurch(<JuboManage />, { withRouter: true });

    await user.click(await screen.findByRole("button", { name: "새 주보 발행" }));
    await user.type(screen.getByLabelText("호수"), "제10-8");
    await pickDate(user, "날짜", "2026-06-01");
    await user.click(screen.getByRole("button", { name: "작성 시작" }));

    expect(
      await screen.findByText("주보 생성에 실패했습니다. 다시 시도해 주세요."),
    ).toBeInTheDocument();
  });

  it("우측 하단 임시저장 버튼을 누르면 전체 호를 한 번에 저장하고 이 기기에도 백업한다", async () => {
    localStorage.removeItem("jubo-draft-42");
    mockCreateOnce();
    api.put.mockResolvedValue({ data: null });
    const user = userEvent.setup();
    renderWithChurch(<JuboManage />, { withRouter: true });
    await createIssue(user);
    await waitFor(() =>
      expect(document.querySelector('img[src="https://example.com/church.jpg"]')).toBeTruthy(),
    );

    await user.click(screen.getByRole("button", { name: "임시저장" }));

    await waitFor(() =>
      expect(api.put).toHaveBeenCalledWith(
        "/church/admin/jubo/42/draft",
        expect.objectContaining({
          issueNo: "제10-8",
          juboDate: "2026-06-01",
          sections: expect.objectContaining({
            COVER: expect.any(Object),
            WORSHIP_SERVICES: expect.any(Array),
            DISTRICTS: expect.any(Array),
          }),
        }),
      ),
    );
    expect(await screen.findByText("임시저장 완료")).toBeInTheDocument();

    const local = JSON.parse(localStorage.getItem("jubo-draft-42"));
    expect(local.issueNo).toBe("제10-8");
    expect(local.sections.COVER).toBeTruthy();
  });

  it("임시저장 API가 실패해도 이 기기에는 백업하고 실패를 토스트로 알린다", async () => {
    localStorage.removeItem("jubo-draft-42");
    mockCreateOnce();
    api.put.mockRejectedValueOnce(new Error("network error"));
    const user = userEvent.setup();
    renderWithChurch(<JuboManage />, { withRouter: true });
    await createIssue(user);
    await waitFor(() =>
      expect(document.querySelector('img[src="https://example.com/church.jpg"]')).toBeTruthy(),
    );

    await user.click(screen.getByRole("button", { name: "임시저장" }));

    expect(
      await screen.findByText("임시저장 실패 — 이 기기에는 백업해 두었습니다"),
    ).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem("jubo-draft-42")).issueNo).toBe("제10-8");
  });

  it("5분(300초) 카운트다운이 끝나면 임시저장이 자동으로 실행되고, 다음 5분으로 리셋된다", async () => {
    mockCreateOnce();
    const setIntervalSpy = vi.spyOn(window, "setInterval");
    const user = userEvent.setup();
    renderWithChurch(<JuboManage />, { withRouter: true });
    await createIssue(user);

    expect(setIntervalSpy).toHaveBeenCalledWith(expect.any(Function), 1000);
    expect(screen.getByText("05:00")).toBeInTheDocument();

    // 등록된 1초 틱 콜백을 300번 직접 호출해 카운트다운이 0에 도달하는 상황을 재현한다.
    api.put.mockResolvedValue({ data: null });
    api.put.mockClear();
    const [tickCallback] = setIntervalSpy.mock.calls.find(([, ms]) => ms === 1000);
    act(() => {
      for (let i = 0; i < 300; i++) tickCallback();
    });

    await waitFor(() =>
      expect(api.put).toHaveBeenCalledWith("/church/admin/jubo/42/draft", expect.any(Object)),
    );
    expect(screen.getByText("05:00")).toBeInTheDocument();
  });

  it("상단 경고 문구 없이 완료 옆에 취소 버튼이 있고, 누르면 유실 경고 후 확인해야 닫힌다", async () => {
    mockCreateOnce();
    const user = userEvent.setup();
    renderWithChurch(<JuboManage />, { withRouter: true });
    await createIssue(user);

    expect(
      screen.queryByText("작성 중 새로고침하면 저장하지 않은 내용은 유실됩니다."),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "취소" }));
    expect(await screen.findByText("저장하지 않은 변경사항이 있습니다")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "계속 편집하기" }));
    // 계속 편집하기를 눌렀으므로 섹션 에디터가 그대로 남아있어야 한다.
    expect(screen.getByText("예배")).toBeInTheDocument();
  });

  it("완료를 누르면 확인 후 publishJubo를 호출하고 완료됨 상태가 된다", async () => {
    mockCreateOnce();
    api.post.mockResolvedValueOnce({
      data: { data: { id: 42, issueNo: "제10-8", juboDate: "2026-06-01", published: true } },
    });
    vi.spyOn(window, "confirm").mockReturnValue(true);
    const user = userEvent.setup();
    renderWithChurch(<JuboManage />, { withRouter: true });
    await createIssue(user);

    await user.click(screen.getByRole("button", { name: "완료" }));

    expect(window.confirm).toHaveBeenCalledWith(
      "주보를 발행하시겠습니까? 발행 즉시 공개 화면에 반영됩니다.",
    );
    await waitFor(() => expect(api.post).toHaveBeenCalledWith("/church/admin/jubo/42/publish"));
    expect(await screen.findByRole("button", { name: "완료됨" })).toBeInTheDocument();
  });

  it("작성 취소를 확인하면 목록 화면으로 돌아간다", async () => {
    mockCreateOnce();
    const user = userEvent.setup();
    renderWithChurch(<JuboManage />, { withRouter: true });
    await createIssue(user);

    await user.click(screen.getByRole("button", { name: "취소" }));
    await user.click(screen.getByRole("button", { name: "저장 안 하고 나가기" }));

    expect(await screen.findByRole("button", { name: "새 주보 발행" })).toBeInTheDocument();
    expect(screen.queryByText("예배")).not.toBeInTheDocument();
  });

  it("발행 확인을 취소하면 publishJubo를 호출하지 않는다", async () => {
    mockCreateOnce();
    vi.spyOn(window, "confirm").mockReturnValue(false);
    const user = userEvent.setup();
    renderWithChurch(<JuboManage />, { withRouter: true });
    await createIssue(user);

    await user.click(screen.getByRole("button", { name: "완료" }));

    expect(window.confirm).toHaveBeenCalled();
    expect(api.post).not.toHaveBeenCalledWith("/church/admin/jubo/42/publish");
    expect(screen.getByRole("button", { name: "완료" })).toBeInTheDocument();
  });

  it("작성 중인 초안을 삭제하면 deleteJuboIssue를 호출하고 목록으로 돌아간다", async () => {
    mockCreateOnce();
    api.delete.mockResolvedValue({ data: null });
    vi.spyOn(window, "confirm").mockReturnValue(true);
    const user = userEvent.setup();
    renderWithChurch(<JuboManage />, { withRouter: true });
    await createIssue(user);

    // 섹션 에디터 안의 행별 "삭제" 버튼과 겹치니(같은 이름) 하단 액션 바로 범위를 좁힌다.
    await user.click(
      within(screen.getByTestId("jubo-action-bar")).getByRole("button", { name: "삭제" }),
    );

    expect(window.confirm).toHaveBeenCalledWith(
      "이 주보를 완전히 삭제하시겠습니까? 작성한 내용이 모두 사라지고 되돌릴 수 없습니다.",
    );
    await waitFor(() => expect(api.delete).toHaveBeenCalledWith("/church/admin/jubo/42"));
    expect(await screen.findByText("삭제되었습니다")).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: "새 주보 발행" })).toBeInTheDocument();
    expect(screen.queryByText("예배")).not.toBeInTheDocument();
  });

  it("삭제 확인을 취소하면 deleteJuboIssue를 호출하지 않는다", async () => {
    mockCreateOnce();
    vi.spyOn(window, "confirm").mockReturnValue(false);
    const user = userEvent.setup();
    renderWithChurch(<JuboManage />, { withRouter: true });
    await createIssue(user);

    await user.click(
      within(screen.getByTestId("jubo-action-bar")).getByRole("button", { name: "삭제" }),
    );

    expect(api.delete).not.toHaveBeenCalled();
    expect(screen.getByText("예배")).toBeInTheDocument();
  });
});

describe("JuboManage — 이전 주보 목록 / 재수정", () => {
  function mockIssueListAndDetail() {
    api.get.mockImplementation((url) => {
      if (url === "/church/admin/jubo") {
        return Promise.resolve({
          data: {
            data: [
              {
                id: 42,
                issueNo: "제10-8",
                juboDate: "2026-06-01",
                published: true,
                coverImageUrl: null,
                juboTemplateVersion: "v1",
              },
            ],
          },
        });
      }
      if (url === "/church/admin/jubo/42") {
        return Promise.resolve({
          data: {
            data: {
              id: 42,
              issueNo: "제10-8",
              juboDate: "2026-06-01",
              coverImageUrl: null,
              juboTemplateVersion: "v1",
              sections: {
                WORSHIP_SERVICES: [{ label: "새벽예배", time: "오전 5:00" }],
                WORSHIP_ORDER: {},
                VOLUNTEER: [],
                OFFERING: [],
                SUPPORT: [],
                DISTRICTS: [],
                MINISTERS: [],
                COVER: { photos: {} },
                NEWS: [],
                PRAYER_TOPICS: [],
                SERMON_NOTE: { title: "", scripture: "", outline: [] },
              },
            },
          },
        });
      }
      if (url.includes("/draft")) return Promise.reject({ response: { status: 404 } });
      if (url.includes("/settings")) {
        return Promise.resolve({ data: { data: { juboTemplateVersion: "v1" } } });
      }
      return Promise.reject(new Error(`unexpected GET url: ${url}`));
    });
  }

  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("기본 화면은 작성 폼이 아니라 주보 목록(표)이고, 발행본 중 최신 호를 '현재 발행중'으로 표시한다", async () => {
    mockIssueListAndDetail();
    renderWithChurch(<JuboManage />, { withRouter: true });

    const table = within(await screen.findByTestId("jubo-desktop-table"));
    expect(table.getByText("제10-8")).toBeInTheDocument();
    expect(table.getByText("현재 발행중")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "작성 시작" })).not.toBeInTheDocument();
  });

  it("주보 목록이 10개를 넘으면 10개씩 페이지로 나뉘고, 다음 페이지에서 나머지가 보인다", async () => {
    const issues = Array.from({ length: 11 }, (_, i) => ({
      id: i + 1,
      issueNo: `제10-${i + 1}`,
      juboDate: `2026-06-${String(i + 1).padStart(2, "0")}`,
      published: false,
      coverImageUrl: null,
      juboTemplateVersion: "v1",
    }));
    api.get.mockImplementation((url) => {
      if (url === "/church/admin/jubo") return Promise.resolve({ data: { data: issues } });
      if (url.includes("/draft")) return Promise.reject({ response: { status: 404 } });
      return Promise.reject(new Error(`unexpected GET url: ${url}`));
    });
    const user = userEvent.setup();
    renderWithChurch(<JuboManage />, { withRouter: true });

    const table = within(await screen.findByTestId("jubo-desktop-table"));
    table.getByText("제10-1");
    expect(table.queryByText("제10-11")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "2" }));

    expect(table.queryByText("제10-1")).not.toBeInTheDocument();
    expect(table.getByText("제10-11")).toBeInTheDocument();
  });

  it("목록에서 호를 클릭하면 그 호의 섹션 내용을 그대로 불러온 수정 화면이 뜬다", async () => {
    mockIssueListAndDetail();
    const user = userEvent.setup();
    renderWithChurch(<JuboManage />, { withRouter: true });
    const table = within(await screen.findByTestId("jubo-desktop-table"));

    await user.click(table.getByRole("button", { name: "수정" }));

    expect(await screen.findByDisplayValue("새벽예배")).toBeInTheDocument();
    expect(
      screen.getByText(
        "이미 발행된 주보를 수정하는 중입니다. 저장하면 공개 화면에 바로 반영됩니다.",
      ),
    ).toBeInTheDocument();
  });

  it("이미 발행된 호를 수정하고 저장하면 완료 대신, 메타는 PATCH로 섹션은 upsertSection으로 각각 저장한다", async () => {
    mockIssueListAndDetail();
    api.patch.mockResolvedValue({ data: null });
    api.put.mockResolvedValue({ data: null });
    const user = userEvent.setup();
    renderWithChurch(<JuboManage />, { withRouter: true });
    const table = within(await screen.findByTestId("jubo-desktop-table"));
    await user.click(table.getByRole("button", { name: "수정" }));
    await screen.findByDisplayValue("새벽예배");

    // 발행된 호를 재수정 중이어도 임시저장(이 기기 백업)은 그대로 쓸 수 있다 — 다만
    // "완료"는 발행 자체가 이미 끝난 상태라 없다.
    expect(screen.getByRole("button", { name: "임시저장" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "완료" })).not.toBeInTheDocument();
    // 이미 발행된 호는 삭제할 수 없으니(백엔드 409) 하단 액션 바에 삭제 버튼 자체를
    // 숨긴다 — "삭제"라는 이름의 버튼은 섹션 에디터 안의 행 삭제 버튼에도 있으니
    // 액션 바로 범위를 좁혀서 확인한다.
    expect(
      within(screen.getByTestId("jubo-action-bar")).queryByRole("button", { name: "삭제" }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "저장" }));

    await waitFor(() =>
      expect(api.patch).toHaveBeenCalledWith(
        "/church/admin/jubo/42",
        expect.objectContaining({ issueNo: "제10-8", juboDate: "2026-06-01" }),
      ),
    );
    await waitFor(() =>
      expect(api.put).toHaveBeenCalledWith(
        "/church/admin/jubo/42/sections/WORSHIP_SERVICES",
        expect.any(Array),
      ),
    );
    expect(await screen.findByText("저장되었습니다")).toBeInTheDocument();
  });

  it("발행된 호를 재수정하다가 임시저장을 누르면 서버 호출 없이 이 기기에만 백업한다", async () => {
    mockIssueListAndDetail();
    const user = userEvent.setup();
    renderWithChurch(<JuboManage />, { withRouter: true });
    const table = within(await screen.findByTestId("jubo-desktop-table"));
    await user.click(table.getByRole("button", { name: "수정" }));
    await screen.findByDisplayValue("새벽예배");

    await user.click(screen.getByRole("button", { name: "임시저장" }));

    // 일반 임시저장과 같은 "임시저장 완료" 문구를 쓰면 서버에 반영된 것으로 착각하기
    // 쉬워, 공개 화면엔 반영 안 됐다는 걸 명시한 문구를 따로 쓴다.
    expect(
      await screen.findByText(
        "임시 저장되었습니다. 사이트에 공개하려면 '저장' 버튼을 눌러주세요",
      ),
    ).toBeInTheDocument();
    // 발행된 호는 백엔드 임시저장 엔드포인트(PUT .../draft)가 400으로 거부하므로
    // 아예 호출하지 않는다 — 이 기기 백업(localStorage)만으로 끝난다.
    expect(api.put).not.toHaveBeenCalledWith(
      expect.stringContaining("/draft"),
      expect.anything(),
    );
  });

  it("발행된 호를 재수정하다가 아무것도 안 고치고 취소하면 확인 없이 바로 목록으로 돌아간다", async () => {
    mockIssueListAndDetail();
    const user = userEvent.setup();
    renderWithChurch(<JuboManage />, { withRouter: true });
    const table = within(await screen.findByTestId("jubo-desktop-table"));
    await user.click(table.getByRole("button", { name: "수정" }));
    await screen.findByDisplayValue("새벽예배");

    await user.click(screen.getByRole("button", { name: "취소" }));

    // 이미 발행된 호는 서버에 안전하게 저장돼 있고 아무것도 안 고쳤으므로, "저장하지
    // 않은 변경사항" 확인 없이 바로 나가진다.
    expect(screen.queryByText("저장하지 않은 변경사항이 있습니다")).not.toBeInTheDocument();
    expect(await screen.findByRole("button", { name: "새 주보 발행" })).toBeInTheDocument();
    expect(screen.queryByDisplayValue("새벽예배")).not.toBeInTheDocument();
  });

  it("발행된 호를 재수정하다가 아무것도 안 고치고 브라우저 뒤로가기를 누르면 확인 없이 바로 주보 목록으로 돌아간다", async () => {
    mockIssueListAndDetail();
    const user = userEvent.setup();
    renderWithChurch(
      <>
        <JuboManage />
        <TestBackButton />
      </>,
      { withRouter: true },
    );
    const table = within(await screen.findByTestId("jubo-desktop-table"));
    await user.click(table.getByRole("button", { name: "수정" }));
    await screen.findByDisplayValue("새벽예배");

    await user.click(screen.getByRole("button", { name: "테스트용 브라우저 뒤로가기" }));

    // 브라우저 history상 진짜 이전 페이지로 나가버리는 게 아니라, 이 페이지(주보 관리)
    // 안의 목록 화면으로 돌아와야 한다 — 아무것도 안 고쳤으므로 확인 모달 없이 바로.
    expect(screen.queryByText("저장하지 않은 변경사항이 있습니다")).not.toBeInTheDocument();
    expect(await screen.findByRole("button", { name: "새 주보 발행" })).toBeInTheDocument();
    expect(screen.queryByDisplayValue("새벽예배")).not.toBeInTheDocument();
  });

  it("목록에서 '현재 발행중'인 호도 삭제할 수 있고, 경고 문구가 더 강하다", async () => {
    mockIssueListAndDetail();
    api.delete.mockResolvedValue({ data: null });
    vi.spyOn(window, "confirm").mockReturnValue(true);
    const user = userEvent.setup();
    renderWithChurch(<JuboManage />, { withRouter: true });
    const table = within(await screen.findByTestId("jubo-desktop-table"));

    await user.click(table.getByRole("button", { name: "삭제" }));

    expect(window.confirm).toHaveBeenCalledWith(
      '"제10-8"는 지금 공개 사이트에 노출 중인 주보입니다. 삭제하면 당장 공개 화면에서 사라지고(연결된 설교가 있으면 연결만 해제됩니다), 되돌릴 수 없습니다. 정말 삭제하시겠습니까?',
    );
    await waitFor(() => expect(api.delete).toHaveBeenCalledWith("/church/admin/jubo/42"));
    expect(await screen.findByText("삭제되었습니다")).toBeInTheDocument();
  });
});
