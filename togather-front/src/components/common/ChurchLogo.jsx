import { useChurch } from "@/contexts/ChurchContext";

/**
 * 교회 로고. church.logos[variant]가 있으면 이미지, 없으면 church.name 텍스트를 보여준다.
 * 특정 이미지 파일을 기본값으로 쓰지 않는다 — 어느 교회에나 적용되는 플랫폼이라
 * 특정 교회의 로고를 다른 교회 화면에 기본으로 노출하면 안 된다.
 * variant로 요청한 이미지가 없으면(예: 다크 배경용 horizontalDark를 아직 안 올린 교회)
 * 기본 horizontal로 폴백하고, 그마저 없으면 텍스트로 폴백한다 — 필터로 색을
 * 강제로 바꾸는 대신 교회가 올린 원본 로고 색을 항상 그대로 보여주기 위함이다.
 * @param {{ variant?: "horizontal"|"vertical"|string, className?: string, alt?: string, style?: object }} props
 */
export default function ChurchLogo({ variant = "horizontal", className = "", alt = "", style }) {
  const { church } = useChurch();
  const src = church.logos?.[variant] ?? church.logos?.horizontal;

  if (src) {
    return <img src={src} alt={alt} className={className} style={style} />;
  }

  return (
    <span
      className={`inline-flex items-center justify-center text-center leading-tight text-grey-5 ${className}`}
      style={style}
    >
      {church.name}
    </span>
  );
}
