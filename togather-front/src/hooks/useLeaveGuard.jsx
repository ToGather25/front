import { useContext, useEffect, useState } from "react";
import { UNSAFE_DataRouterContext } from "react-router";
import LeaveConfirmModal from "@/components/admin/LeaveConfirmModal";
import BlockerModal from "./BlockerModal";

/**
 * isDirty가 true인 동안 이 화면을 떠나려는 모든 시도를 막는다.
 * - 브라우저 탭 닫기/새로고침/주소창 직접 이동: 네이티브 beforeunload 경고(브라우저 기본
 *   문구라 스타일을 바꿀 수 없다 — 브라우저 보안 정책).
 * - 앱 내부 라우팅(사이드바 메뉴 클릭, 다른 탭으로 전환, 브라우저 뒤로/앞으로가기 등):
 *   react-router의 useBlocker로 가로채 앱 디자인에 맞춘 커스텀 확인 모달을 보여준다.
 *
 * 반환값을 JSX 트리 아무 곳에나 렌더링하면 된다(blocked 상태가 아니면 null).
 */
export function useLeaveGuard(isDirty) {
  useEffect(() => {
    if (!isDirty) return;
    function handleBeforeUnload(e) {
      e.preventDefault();
      e.returnValue = "";
    }
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);

  // 실제 앱(App.jsx)은 항상 데이터 라우터를 쓰므로 운영 환경에서는 늘 true다. 컴포넌트를
  // 단독으로 렌더링하는 테스트(라우터로 감싸지 않는 경우가 흔하다)에서까지 매번 라우터를
  // 요구하지 않도록, 데이터 라우터 컨텍스트가 없으면 조용히 건너뛴다.
  const hasDataRouter = useContext(UNSAFE_DataRouterContext) != null;
  return hasDataRouter ? <BlockerModal isDirty={isDirty} /> : null;
}

/**
 * 생성/수정 모달 전용 — 모달은 라우트가 아니라 "취소"/닫기 버튼으로 닫히므로
 * useLeaveGuard(라우트 이동·탭 닫기만 가로챔)만으로는 부족하다. isDirty일 때 onClose를
 * 바로 부르지 않고 확인 모달을 먼저 띄우는 requestClose를 함께 돌려준다.
 * 사용법: onClose={requestClose}로 취소/닫기 버튼을 바꾸고, {leaveGuardModal}을 렌더링한다.
 */
export function useModalLeaveGuard(isDirty, onClose) {
  const [confirming, setConfirming] = useState(false);
  const routeGuardModal = useLeaveGuard(isDirty);

  function requestClose() {
    if (isDirty) setConfirming(true);
    else onClose();
  }

  const leaveGuardModal = confirming ? (
    <LeaveConfirmModal onStay={() => setConfirming(false)} onLeave={onClose} />
  ) : (
    routeGuardModal
  );

  return { requestClose, leaveGuardModal };
}
