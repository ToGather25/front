import togatherLogo from "@/assets/logo/ToGather_logo.png";
import ChurchLogo from "./ChurchLogo";
import { useChurch } from "@/contexts/ChurchContext";
import { useFetch } from "@/hooks/useFetch";
import { getBuildCommit } from "@/services/versionService";

export default function SplashScreen({ show }) {
  const { data: commit } = useFetch(getBuildCommit, [], null);
  // 교회 데이터가 아직 로딩 중일 때는 church.config.js의 기본값(placeholder 문구 포함)이
  // 노출되는 구간이다 — 실제 교회 데이터가 도착하기 전까진 로고/이름 자리를 비워 둔다.
  const { loading } = useChurch();

  return (
    <div
      className={`fixed inset-0 z-[9999] flex flex-col items-center bg-grey-1 md:hidden transition-opacity duration-500 ease-out ${
        show ? "opacity-100" : "opacity-0 pointer-events-none"
      }`}
      aria-hidden={!show}
    >
      <div className="flex-[1.2]" />
      {!loading && (
        <>
          <ChurchLogo variant="vertical" className="w-28" />
          <p 
            className="mt-5 text-center text-body-4 text-grey-6 leading-relaxed"
            style={{ fontFamily: '"Gowun Batang", serif' }}
          >
            같이, 가치있는
            <br />
            신앙생활
          </p>
        </>
      )}
      <div className="flex-[2]" />
      <div className="mb-10 flex flex-col items-center">
        <img src={togatherLogo} alt="ToGather" className="w-28 opacity-40" />
        {commit && <p className="mt-1 text-caption-smaller text-bluegrey-3">{commit}</p>}
      </div>
    </div>
  );
}
