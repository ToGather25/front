import { render } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { ChurchProvider } from "@/contexts/ChurchContext";
import { AuthProvider } from "@/contexts/auth";
import { ToastProvider } from "@/contexts/ToastContext";
import defaultConfig from "@/config/church.config";

/**
 * withAuth는 내부적으로 useNavigate를 쓰므로 라우터가 필요합니다 —
 * withAuth: true를 넘기면 withRouter를 명시하지 않아도 자동으로 라우터가 씌워집니다.
 * church를 넘기면 ChurchProvider가 기본 church.config.js 대신 이 값을 사용합니다
 * (일부 필드만 넘겨도 되며, 컴포넌트가 실제로 읽는 필드만 채우면 됩니다).
 *
 * church를 넘기지 않으면 defaultConfig를 initialChurch로 주입해 ChurchProvider의
 * /api/tenant fetch 자체를 건너뜁니다 — 이 헬퍼를 쓰는 테스트들은 테넌트 로딩/폴백 흐름을
 * 검증 대상으로 삼지 않으므로(그건 ChurchContext.test.jsx의 몫), 모킹되지 않은 실제
 * 네트워크 호출이 비동기로 지연/실패해 렌더 타이밍이 흔들리는 것을 막기 위함입니다.
 *
 * 라우터는 선언형 <MemoryRouter>가 아니라 createMemoryRouter(데이터 라우터)를 쓴다 —
 * 실제 앱(App.jsx)이 createBrowserRouter를 쓰는 것과 맞추기 위함이며, useBlocker처럼
 * 데이터 라우터 컨텍스트가 반드시 있어야 하는 훅(예: 관리자 화면의 나가기 경고,
 * useLeaveGuard)이 테스트에서도 동작하려면 이 방식이어야 한다. 경로 매칭은 그대로
 * ui가 담당하므로(내부에 <Routes>/<Route>를 둘 수도 있음) "*" 와일드카드 한 경로만
 * 등록해 ui를 바로 렌더링한다.
 */
export function renderWithChurch(
  ui,
  { withRouter = false, initialEntries, withAuth = false, church = defaultConfig } = {},
) {
  let wrapped = withAuth ? <AuthProvider>{ui}</AuthProvider> : ui;
  if (withRouter || initialEntries || withAuth) {
    const router = createMemoryRouter([{ path: "*", element: wrapped }], { initialEntries });
    wrapped = <RouterProvider router={router} />;
  }
  return render(
    <ToastProvider>
      <ChurchProvider initialChurch={church}>{wrapped}</ChurchProvider>
    </ToastProvider>,
  );
}
