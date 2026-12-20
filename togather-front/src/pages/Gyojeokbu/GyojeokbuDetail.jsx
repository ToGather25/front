import { useParams, useNavigate, Link } from "react-router";
import { useAuth } from "@/contexts/auth";
import { useChurch } from "@/contexts/ChurchContext";
import { useFetch } from "@/hooks/useFetch";
import { getDirectoryMember } from "@/services/memberService";
import LoginRequiredModal from "@/components/common/LoginRequiredModal";
import BubbleLoader from "@/components/common/BubbleLoader";
import GyojeokbuMemberDetail from "./GyojeokbuMemberDetail";

export default function GyojeokbuDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { church } = useChurch();

  const { data: member, loading, error, refetch } = useFetch(
    () => currentUser ? getDirectoryMember(id) : Promise.resolve(null),
    [church.id,id,!!currentUser],null,
  );

  if (!currentUser) {
    return (
      <LoginRequiredModal
        message="교적부를 이용하려면 로그인해 주세요."
        onCancel={() => navigate("/")}
      />
    );
  }

  if (loading) {
    return (
      <div className="bg-white min-h-screen flex items-center justify-center py-24">
        <BubbleLoader size="sm" />
      </div>
    );
  }

  const m = member;

  if (!m) {
    return (
      <div className="bg-white min-h-screen flex flex-col items-center justify-center gap-4 py-24">
        <p className="text-body-2 text-grey-6">교인 정보를 찾을 수 없습니다.</p>
        {error && error.response?.status !== 404 && <button onClick={refetch}>다시 시도</button>}
        <Link to="/교적부" className="text-blue-6 font-semibold hover:underline">
          교적부로 돌아가기
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-white min-h-screen">
      <GyojeokbuMemberDetail
        member={m}
        index={0}
        total={1}
        onBack={() => navigate("/교적부")}
        onPrev={null}
        onNext={null}
      />
    </div>
  );
}
