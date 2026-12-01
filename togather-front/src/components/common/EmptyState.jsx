export default function EmptyState({ message, className = "" }) {
  return (
    <div
      className={`flex items-center justify-center min-h-40 rounded-xl border border-bluegrey-2 bg-white text-center text-body-5 text-grey-5 ${className}`}
    >
      {message}
    </div>
  );
}
