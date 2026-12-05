/** 일정/행사 카드에서 공통으로 쓰는 작은 아이콘 모음. */
export function Icon({ d, size = 20, strokeWidth = 1.8, className = "" }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={d} />
    </svg>
  );
}

export function ClockIcon({ size = 14, className = "" }) {
  return <Icon d="M12 7.5V12l3 2M20.5 12a8.5 8.5 0 1 1-17 0 8.5 8.5 0 0 1 17 0Z" size={size} className={className} />;
}

export function LocationIcon({ size = 14, className = "" }) {
  return (
    <Icon d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z" size={size} className={className} />
  );
}

export function MemoIcon({ size = 14, className = "" }) {
  return (
    <Icon
      d="M4.5 4.5h15a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1v-13a1 1 0 0 1 1-1Z M8 9h8M8 13h5"
      size={size}
      className={className}
    />
  );
}
