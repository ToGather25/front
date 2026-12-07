import togatherLogo from "@/assets/logo/ToGather_logo.png";
import ChurchLogo from "./ChurchLogo";
import { useFetch } from "@/hooks/useFetch";
import { getBuildCommit } from "@/services/versionService";

export default function SplashScreen({ show }) {
  const { data: commit } = useFetch(getBuildCommit, [], null);

  return (
    <div
      className={`fixed inset-0 z-[9999] flex flex-col items-center bg-grey-1 md:hidden transition-opacity duration-500 ease-out ${
        show ? "opacity-100" : "opacity-0 pointer-events-none"
      }`}
      aria-hidden={!show}
    >
      <div className="flex-[1.2]" />
      <ChurchLogo variant="vertical" className="w-28" />
      <p className="mt-5 text-center text-body-4 text-grey-6 leading-relaxed">
        같이, 가치있는
        <br />
        신앙생활
      </p>
      <div className="flex-[2]" />
      <div className="mb-10 flex flex-col items-center">
        <img src={togatherLogo} alt="ToGather" className="w-28 opacity-40" />
        {commit && <p className="mt-1 text-caption text-grey-4">{commit}</p>}
      </div>
    </div>
  );
}
