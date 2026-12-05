import { createContext, useCallback, useContext, useRef, useState } from "react";
import ToastStack from "@/components/common/ToastStack";

const toastContext = createContext(null);

/** 앱 전역에서 쓰는 비차단 피드백(토스트) 큐. main.jsx에서 한 번만 마운트한다. */
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const idRef = useRef(0);

  const pushToast = useCallback((message, tone = "success", duration = 2200) => {
    const id = ++idRef.current;
    setToasts((prev) => [...prev, { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, duration);
  }, []);

  return (
    <toastContext.Provider value={pushToast}>
      {children}
      <ToastStack toasts={toasts} />
    </toastContext.Provider>
  );
}

/** @returns {(message: string, tone?: "success"|"error"|"warning"|"info", duration?: number) => void} */
export function useToast() {
  const pushToast = useContext(toastContext);
  if (!pushToast) throw new Error("useToast()는 ToastProvider 하위에서만 사용할 수 있습니다.");
  return pushToast;
}
