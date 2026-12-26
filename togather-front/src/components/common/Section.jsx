export default function Section({ className = "", children }) {
  return (
    <section className={`w-full ${className}`}>
      <div className="max-w-[var(--size-1400)] mx-auto px-8 lg:px-12 xl:px-16">{children}</div>
    </section>
  );
}
