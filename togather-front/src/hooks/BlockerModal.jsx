import { useBlocker } from "react-router";
import LeaveConfirmModal from "@/components/admin/LeaveConfirmModal";

/** useBlocker는 데이터 라우터(createBrowserRouter/createMemoryRouter) 컨텍스트가 반드시
 * 있어야 호출할 수 있다 — 별도 컴포넌트로 분리해, 데이터 라우터가 있을 때만 이 컴포넌트
 * 자체를 마운트한다(훅을 조건부로 호출하는 게 아니라 컴포넌트를 조건부로 렌더링하는
 * 것이므로 Rules of Hooks를 어기지 않는다). useLeaveGuard.jsx가 훅만 export하도록(Fast
 * Refresh가 컴포넌트/훅 혼재 export를 지원하지 않는다) 컴포넌트를 이 파일로 분리했다. */
export default function BlockerModal({ isDirty }) {
  const blocker = useBlocker(isDirty);
  if (blocker.state !== "blocked") return null;
  return <LeaveConfirmModal onStay={() => blocker.reset()} onLeave={() => blocker.proceed()} />;
}
