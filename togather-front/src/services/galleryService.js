/**
 * @typedef {{ id:number, name:string, desc:string }} Community
 * @typedef {{ id:number, communityId:number, title:string, date:string,
 *   desc:string, imageUrl:string|null }} Photo
 */

import api from "./api";

/**
 * 공동체 목록 조회
 * @param {string} churchId
 * @returns {Promise<Community[]>}
 */
export async function getCommunities(churchId) {
  const res = await api.get(`/churches/${churchId}/communities`);
  return res.data.data;
}

/**
 * 갤러리 사진 목록 조회
 * @param {string} churchId
 * @param {{ communityId?:number, page?:number, limit?:number }} params
 *   - page: 백엔드는 0-based. 이 함수는 변환 없이 그대로 전달한다(noticeService/memberService의 1-based 변환과 다름).
 * @returns {Promise<Photo[]>}
 */
export async function getPhotos(churchId, params = {}) {
  const res = await api.get(`/churches/${churchId}/gallery`, { params });
  return res.data.data;
}

/**
 * 공동체 등록 (관리자)
 * @param {string} churchId
 * @param {{ name:string, desc?:string }} payload
 * @returns {Promise<Community>}
 */
export async function createCommunity(churchId, payload) {
  const res = await api.post(`/church/admin/communities`, payload);
  return res.data.data;
}

/**
 * 사진 등록 (관리자) — 응답이 {id,communityId,title}뿐이라 제출 폼 값과 합쳐 반환한다.
 * @param {string} churchId
 * @param {{ communityId:number, title:string, date?:string, desc?:string, imageUrl?:string }} payload
 * @returns {Promise<Photo>}
 */
export async function createPhoto(churchId, payload) {
  const res = await api.post(`/church/admin/gallery`, payload);
  return { ...payload, id: res.data.data.id };
}

/**
 * 사진 삭제 (관리자)
 * @param {string} churchId
 * @param {number} photoId
 */
export async function deletePhoto(churchId, photoId) {
  await api.delete(`/church/admin/gallery/${photoId}`);
}

/**
 * 사진 각각이 title+date를 갖는 평면 데이터라, 같은 title+date를 공유하는 사진들을
 * 한 게시물(여러 장 캐러셀)로 묶는다 — 관리자가 한 행사 사진을 같은 제목/날짜로 여러 장
 * 올리면 자연스럽게 한 앨범 글로 보인다. 웹/모바일 갤러리가 공유한다.
 * @param {Photo[]} photos
 * @returns {{key:string, title:string, date:string, desc:string, communityId:number, photos:Photo[]}[]}
 */
export function groupIntoPosts(photos) {
  const map = new Map();
  for (const photo of photos) {
    const key = `${photo.title}__${photo.date}`;
    if (!map.has(key)) {
      map.set(key, {
        key,
        title: photo.title,
        date: photo.date,
        desc: photo.desc,
        communityId: photo.communityId,
        photos: [],
      });
    }
    map.get(key).photos.push(photo);
  }
  return [...map.values()];
}
