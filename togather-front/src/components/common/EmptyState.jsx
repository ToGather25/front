/**
 * 모바일에선 기존처럼 작은 실선 박스, 데스크톱(md:)에선 더 크고 점선 테두리를 보여줘
 * 같은 컴포넌트가 두 환경에서 다르게 보이게 한다 — 데스크톱 화면이 모바일 박스를
 * 그대로 키운 것처럼 허전해 보이지 않게 하기 위함.
 */
export default function EmptyState({ message, className = "" }) {
  return (
    <div
      className={`flex items-center justify-center min-h-40 md:min-h-56 rounded-xl border border-bluegrey-2 text-center px-6 ${className}`}
    >
      <p className="text-body-5 md:text-body-3 text-grey-5">{message}</p>
    </div>
  );
}
