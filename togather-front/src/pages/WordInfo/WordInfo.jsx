import WordTabBar from "@/components/word/WordTabBar";
import WorshipInfo from "@/components/church/WorshipInfo";

export default function WordInfo() {
  return (
    <div className="min-h-screen flex flex-col">
      {/* Hero */}
      <div className="relative h-[var(--size-150)] bg-blue-9 flex items-end overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-10/80 via-blue-9/60 to-blue-7/40" />
        <div className="relative max-w-[var(--size-1400)] mx-auto px-4 pb-6 md:px-8 md:pb-8 lg:px-16 xl:px-20 w-full">
          <h1 className="text-headline-4 font-bold text-white">예배·방송</h1>
        </div>
      </div>

      <WordTabBar />

      <div className="flex-1 max-w-[var(--size-1400)] mx-auto px-6 py-10 md:px-12 md:py-12 lg:px-18 xl:px-20 w-full">
        <WorshipInfo />
      </div>
    </div>
  );
}
