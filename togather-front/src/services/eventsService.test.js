import { describe, it, expect, vi, beforeEach } from "vite-plus/test";

vi.mock("@/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
  isDummy: () => false,
}));

import api from "@/services/api";
import {
  createEvent,
  updateEvent,
  deleteEvent,
  searchEvents,
  getRecentEvents,
  registerForEvent,
  getEventRegistrations,
} from "./eventsService";

const EVENTS = [
  {
    id: 1,
    title: "여름 수련회",
    department: "청년부",
    date: "2026-01-10",
    startTime: null,
    endTime: null,
    location: "본당",
    description: "청년부 여름 수련회 안내",
    imageUrl: null,
    canRegister: true,
    createdAt: "2026-01-01T00:00:00",
  },
  {
    id: 2,
    title: "가을 바자회",
    department: "여전도회",
    date: "2026-02-05",
    startTime: null,
    endTime: null,
    location: "교육관",
    description: "알뜰 바자회",
    imageUrl: null,
    canRegister: false,
    createdAt: "2026-01-05T00:00:00",
  },
];

describe("eventsService — 실 API 경로", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("createEvent는 POST /church/admin/events를 정확한 payload로 호출한다", async () => {
    const payload = { title: "새 행사", date: "2026-03-01" };
    api.post.mockResolvedValue({ data: { data: { id: 3, ...payload } } });

    const result = await createEvent("1", payload);

    expect(api.post).toHaveBeenCalledWith("/church/admin/events", payload);
    expect(result).toEqual({ id: 3, ...payload });
  });

  it("updateEvent는 PATCH /church/admin/events/{eventId}를 호출한다", async () => {
    const payload = { title: "수정된 제목" };
    api.patch.mockResolvedValue({ data: { data: { id: 1, ...payload } } });

    const result = await updateEvent("1", 1, payload);

    expect(api.patch).toHaveBeenCalledWith("/church/admin/events/1", payload);
    expect(result).toEqual({ id: 1, ...payload });
  });

  it("deleteEvent는 DELETE /church/admin/events/{eventId}를 호출한다", async () => {
    api.delete.mockResolvedValue({ data: { success: true } });

    const result = await deleteEvent("1", 1);

    expect(api.delete).toHaveBeenCalledWith("/church/admin/events/1");
    expect(result).toEqual({ success: true });
  });

  it("searchEvents는 keyword 파라미터로 백엔드 검색 API를 호출한다", async () => {
    api.get.mockResolvedValue({ data: { data: [EVENTS[1]] } });

    const result = await searchEvents("1", { q: "바자회", sort: "date" });

    expect(api.get).toHaveBeenCalledWith("/churches/1/events", { params: { keyword: "바자회" } });
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe(2);
  });

  it("searchEvents는 검색어가 없으면 keyword 없이 전체 목록을 정렬만 해서 반환한다", async () => {
    api.get.mockResolvedValue({ data: { data: EVENTS } });

    const result = await searchEvents("1", { q: "", sort: "date" });

    expect(api.get).toHaveBeenCalledWith("/churches/1/events", { params: {} });
    expect(result).toHaveLength(2);
  });

  it("getRecentEvents는 전체 목록을 createdAt 내림차순으로 정렬해 limit만큼 반환한다", async () => {
    api.get.mockResolvedValue({ data: { data: EVENTS } });

    const result = await getRecentEvents("1", 1);

    expect(api.get).toHaveBeenCalledWith("/churches/1/events");
    expect(result).toHaveLength(1);
    // createdAt이 더 늦은(=더 나중에 등록된) 이벤트가 먼저 와야 한다
    expect(result[0].id).toBe(2);
  });

  it("registerForEvent는 payload 없이 POST /churches/{churchId}/events/{eventId}/register를 호출한다", async () => {
    api.post.mockResolvedValue({ data: { registered: true } });

    const result = await registerForEvent("1", 1);

    expect(api.post).toHaveBeenCalledWith("/churches/1/events/1/register");
    expect(result).toEqual({ registered: true });
  });

  it("getEventRegistrations는 GET /church/admin/events/{eventId}/registrations를 호출한다", async () => {
    const registrations = [{ name: "홍길동", phone: "010-1234-5678" }];
    api.get.mockResolvedValue({ data: { data: registrations } });

    const result = await getEventRegistrations("1", 1);

    expect(api.get).toHaveBeenCalledWith("/church/admin/events/1/registrations");
    expect(result).toEqual(registrations);
  });
});
