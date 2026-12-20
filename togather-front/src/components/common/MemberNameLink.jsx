import { Link } from "react-router";

/** 사람 이름 표시 공통 컴포넌트 — memberId(교적부 publicId)가 있으면 해당 교적부 상세로
 * 가는 링크로, 없으면(교적부에 없는 사람 — 직접 입력했거나 아직 연결 전 데이터) 평문으로
 * 보여준다. 교적부 상세(/교적부/:id)는 로그인한 교인/관리자만 볼 수 있어 비로그인
 * 방문자는 눌러도 기존 로그인 유도 화면으로 안내된다(이 컴포넌트가 따로 처리하지 않음). */
export default function MemberNameLink({ memberId, name, className }) {
  if (!memberId) return <span className={className}>{name}</span>;
  return (
    <Link to={`/교적부/${encodeURIComponent(memberId)}`} className={`${className || ""} pointer-events-auto`} onClick={(event) => event.stopPropagation()}>
      {name}
    </Link>
  );
}
