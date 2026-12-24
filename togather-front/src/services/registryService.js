import api from "./api";

const admin = "/church/admin";
const unwrap = (response) => response.data.data;
export const registryApi = {
  members: (params) => api.get(`${admin}/registry/members`, { params }).then(unwrap),
  member: (id) => api.get(`${admin}/registry/members/${id}`).then(unwrap),
  saveMember: (id, body) =>
    (id
      ? api.patch(`${admin}/registry/members/${id}`, body)
      : api.post(`${admin}/registry/members`, body)
    ).then(unwrap),
  deleteMember: (id) => api.delete(`${admin}/registry/members/${id}`),
  profile: (id, changes, reason) =>
    api.patch(`${admin}/members/${id}/profile`, { changes, reason }).then(unwrap),
  history: (id) => api.get(`${admin}/members/${id}/history`).then(unwrap),
  families: () => api.get(`${admin}/families`).then(unwrap),
  saveFamily: (id, name) =>
    (id
      ? api.patch(`${admin}/families/${id}`, { name })
      : api.post(`${admin}/families`, { name })
    ).then(unwrap),
  addFamilyMember: (family, member, relationship) =>
    api.put(`${admin}/families/${family}/members/${member}`, { relationship }).then(unwrap),
  removeFamilyMember: (family, member) =>
    api.delete(`${admin}/families/${family}/members/${member}`).then(unwrap),
  affiliations: () => api.get(`${admin}/affiliations`).then(unwrap),
  saveAffiliation: (id, body) =>
    (id
      ? api.patch(`${admin}/affiliations/${id}`, body)
      : api.post(`${admin}/affiliations`, body)
    ).then(unwrap),
  deactivateAffiliation: (id) => api.delete(`${admin}/affiliations/${id}`),
  assign: (id, affiliationIds, reason) =>
    api.put(`${admin}/members/${id}/affiliations`, { affiliationIds, reason }).then(unwrap),
  statuses: () => api.get(`${admin}/member-status-settings`).then(unwrap),
  saveStatus: (body) => api.put(`${admin}/member-status-settings`, body).then(unwrap),
  settings: () => api.get(`${admin}/registry/settings`).then(unwrap),
  saveSettings: (body) => api.put(`${admin}/registry/settings`, body).then(unwrap),
  // status가 빈 문자열("전체")이면 쿼리에서 아예 빼야 한다 — 백엔드가 빈 문자열을
  // 유효하지 않은 상태값으로 보고 400을 돌려준다.
  changes: (status) =>
    api
      .get(`${admin}/profile-change-requests`, { params: { status: status || undefined } })
      .then(unwrap),
  approve: (id) => api.post(`${admin}/profile-change-requests/${id}/approve`).then(unwrap),
  reject: (id, reason) =>
    api.post(`${admin}/profile-change-requests/${id}/reject`, { reason }).then(unwrap),
  export: (params) =>
    api
      .get(`${admin}/registry/members/export.xlsx`, { params, responseType: "blob" })
      .then((r) => r.data),
  me: () => api.get("/my/registry").then(unwrap),
  myFamily: () => api.get("/my/registry/family").then(unwrap),
  myAffiliations: () => api.get("/my/registry/affiliations").then(unwrap),
  // 가입 완결(signup/next) 화면 전용 — 로그인 전(토큰만 있는 상태)에도 호출 가능하다.
  registerAffiliations: () => api.get("/auth/register/affiliations").then(unwrap),
  myChanges: () => api.get("/my/registry/change-requests").then(unwrap),
  requestChange: (body) => api.post("/my/registry/change-requests", body).then(unwrap),
  visibility: (body) => api.put("/my/registry/visibility", body).then(unwrap),
};

// 부서/직책(구역·소그룹) 변경 신청 — 교적부 self-service API(SELF_FIELDS)가 아니라
// 옛 member-change-request 시스템을 그대로 쓴다(MyRegistryPanel.jsx의 변경 신청하기 참고).
export const memberChangeRequestApi = {
  list: () => api.get(`${admin}/member-change-requests`).then(unwrap),
  approve: (id, processedBy) =>
    api.post(`${admin}/member-change-requests/${id}/approve`, { processedBy }).then(unwrap),
  reject: (id, reason, processedBy) =>
    api.post(`${admin}/member-change-requests/${id}/reject`, { reason, processedBy }).then(unwrap),
};

export function downloadRegistryFile(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const registryImportApi = {
  fields: () => api.get(`${admin}/registry/imports/fields`).then(unwrap),
  template: () =>
    api.get(`${admin}/registry/imports/template`, { responseType: "blob" }).then((r) => r.data),
  preview: (file, mapping) => {
    const body = new FormData();
    body.append("file", file);
    body.append("mapping", JSON.stringify(mapping));
    return api
      .post(`${admin}/registry/imports/preview`, body, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then(unwrap);
  },
  job: (id) => api.get(`${admin}/registry/imports/${id}`).then(unwrap),
  commit: (id, onlyValid) =>
    api.post(`${admin}/registry/imports/${id}/commit`, { onlyValid }).then(unwrap),
  errors: (id) =>
    api.get(`${admin}/registry/imports/${id}/errors`, { responseType: "blob" }).then((r) => r.data),
};
