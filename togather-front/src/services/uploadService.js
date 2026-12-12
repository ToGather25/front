import api from "./api";

/**
 * 이미지 파일 업로드(관리자 공통) — 홈 배너/행사 대표 이미지/갤러리 사진/섬기는 사람들
 * 사진 등에서 쓴다.
 * api 인스턴스의 기본 10초 타임아웃은 JSON 요청 기준이라 멀티파트 업로드엔 너무
 * 빠듯하다(로컬 개발 서버가 느릴 때 "timeout of 10000ms exceeded"로 실패하는 사례가
 * 있었다) — 업로드만 더 넉넉하게 둔다.
 * @param {File} file
 * @returns {Promise<string>} 업로드된 이미지의 공개 URL
 */
export async function uploadImage(file) {
  const formData = new FormData();
  formData.append("file", file);
  const res = await api.post("/church/admin/uploads", formData, {
    headers: { "Content-Type": "multipart/form-data" },
    timeout: 60_000,
  });
  return res.data.data.url;
}
