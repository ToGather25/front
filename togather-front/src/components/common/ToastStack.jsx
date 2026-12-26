const ICONS = {
  success: (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <circle cx="10" cy="10" r="10" className="fill-green" />
      <path d="M6 10.5L8.5 13L14 7" stroke="white" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  warning: (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <circle cx="10" cy="10" r="10" className="fill-orange" />
      <rect x="9.15" y="5" width="1.7" height="6" rx="0.85" fill="white" />
      <circle cx="10" cy="14" r="1" fill="white" />
    </svg>
  ),
  error: (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <circle cx="10" cy="10" r="10" className="fill-red-500" />
      <path d="M7 7L13 13M13 7L7 13" stroke="white" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  ),
  info: (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <circle cx="10" cy="10" r="10" className="fill-blue" />
      <rect x="9.15" y="8.5" width="1.7" height="5.5" rx="0.85" fill="white" />
      <circle cx="10" cy="6" r="1" fill="white" />
    </svg>
  ),
};

/** useToast()의 toasts를 화면 하단 중앙에 쌓아 보여준다. ToastProvider 내부 전용. */
export default function ToastStack({ toasts }) {
  if (toasts.length === 0) return null;
  return (
    <div className="fixed top-6 left-1/2 -translate-x-1/2 z-[300] flex flex-col items-center gap-2 pointer-events-none px-2 md:px-4">
      {toasts.map((t) => (
        <div
          key={t.id}
          role="status"
          className="flex items-start gap-1.5 md:gap-2 w-[78vw] md:w-auto md:max-w-md px-3 py-2.5 md:px-4 md:py-3 rounded-xl md:rounded-2xl bg-grey-11 text-white text-body-5 md:text-body-4 font-medium shadow-lg animate-fadeIn"
        >
          <span className="shrink-0 w-4 h-4 md:w-5 md:h-5 mt-0.5">{ICONS[t.tone] ?? ICONS.success}</span>
          <span className="text-left whitespace-pre-line">{t.message}</span>
        </div>
      ))}
    </div>
  );
}
