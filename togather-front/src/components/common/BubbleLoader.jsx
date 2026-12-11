const SIZE_FONT = {
  sm: "text-[var(--size-6)]",
  md: "text-[var(--size-8)]",
  lg: "text-[var(--size-10)]",
};

export default function BubbleLoader({ size = "md", fullScreen = false, className = "text-primary" }) {
  const loader = <div className={`bubble-spinner ${SIZE_FONT[size]} ${className}`} />;

  if (fullScreen) {
    return (
      <div className="fixed inset-0 bg-white/80 flex items-center justify-center z-50">
        {loader}
      </div>
    );
  }

  return <div className="flex items-center justify-center">{loader}</div>;
}
