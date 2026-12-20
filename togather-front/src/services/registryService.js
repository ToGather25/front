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
  mergeFamily: (source, targetFamilyId) =>
    api.post(`${admin}/families/${source}/merge`, { targetFamilyId }).then(unwrap),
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
  changes: (status) =>
    api.get(`${admin}/profile-change-requests`, { params: { status } }).then(unwrap),
  approve: (id) => api.post(`${admin}/profile-change-requests/${id}/approve`).then(unwrap),
  reject: (id, reason) =>
    api.post(`${admin}/profile-change-requests/${id}/reject`, { reason }).then(unwrap),
  export: (params) =>
    api
      .get(`${admin}/registry/members/export.xlsx`, { params, responseType: "blob" })
      .then((r) => r.data),
  me: () => api.get("/my/registry").then(unwrap),
  myFamily: () => api.get("/my/registry/family").then(unwrap),
  myChanges: () => api.get("/my/registry/change-requests").then(unwrap),
  requestChange: (body) => api.post("/my/registry/change-requests", body).then(unwrap),
  visibility: (body) => api.put("/my/registry/visibility", body).then(unwrap),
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
