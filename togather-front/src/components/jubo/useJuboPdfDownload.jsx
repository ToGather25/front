import { useCallback, useEffect, useRef, useState } from "react";
import html2canvas from "html2canvas-pro";
import jsPDF from "jspdf";
import { JuboPrintModeContext } from "./juboPrintMode";
import { useToast } from "@/contexts/ToastContext";

// JuboPageSystem 뷰어가 각 페이지를 그리는 기준 스테이지 크기(630x892px, A4 비율) —
// 내부 컴포넌트들이 고정 px 레이아웃을 쓰므로 인쇄용 숨김 영역도 같은 크기를 유지해야
// 내용이 깨지지 않는다.
const STAGE_WIDTH = 630;
const STAGE_HEIGHT = 892;

/** 인쇄 영역 각 페이지가 자체 useFetch로 불러오는 데이터가 끝날 때까지 기다린다 —
 * 캡처 시점에 로딩 스피너(BubbleLoader, `.bubble-spinner`)가 떠 있으면 그대로 캡처돼버린다.
 * 타임아웃이 지나면 로딩 중이어도 일단 진행한다(데이터가 영영 안 끝나는 경우 대비). */
async function waitForPrintDataReady(container, timeoutMs = 8000, pollMs = 150) {
  const start = Date.now();
  while (container.querySelector(".bubble-spinner") && Date.now() - start < timeoutMs) {
    await new Promise((resolve) => setTimeout(resolve, pollMs));
  }
}

/**
 * 주보 PDF 다운로드 — 페이지 이동 없이 호출한 자리에서 바로 파일로 저장된다.
 * 반환된 `PrintArea`를 트리 아무 데나 렌더해 두고 `download(issue)`를 호출하면,
 * issue에 해당하는 페이지들을 화면 밖에 숨겨서 그린 뒤 캡처해 저장하고 치운다.
 *
 * @param {{id:string, Component:Function}[][]} printRows - 가로 A4 한 장에 나란히 들어갈
 *   페이지 쌍의 배열. 중철(saddle-stitch) 제본 순서로 미리 짝지어 와야 한다(juboVersions.js 참고).
 */
export function useJuboPdfDownload(printRows) {
  const [renderIssue, setRenderIssue] = useState(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const wrapperRef = useRef(null);
  const pushToast = useToast();

  const download = useCallback((issue) => {
    if (!issue) return;
    setIsDownloading(true);
    setRenderIssue(issue);
  }, []);

  useEffect(() => {
    if (!renderIssue || !wrapperRef.current) return;
    let cancelled = false;
    const wrapper = wrapperRef.current;

    void (async () => {
      try {
        await waitForPrintDataReady(wrapper);
        if (cancelled) return;

        const rows = wrapper.querySelectorAll(".jubo-print-row");
        const pdf = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });

        for (let i = 0; i < rows.length; i++) {
          const canvas = await html2canvas(rows[i], {
            scale: 2,
            useCORS: true,
            allowTaint: true,
            backgroundColor: "#ffffff",
            logging: false,
          });
          if (cancelled) return;

          const imgData = canvas.toDataURL("image/png");
          if (i > 0) pdf.addPage("a4", "landscape");
          pdf.addImage(imgData, "PNG", 0, 0, 297, 210);
        }

        const issueNo = renderIssue?.issueNo || "주보";
        const date =
          renderIssue?.date?.replace(/-/g, "") || new Date().toISOString().split("T")[0].replace(/-/g, "");
        pdf.save(`${issueNo}_${date}_주보.pdf`);
      } catch (error) {
        console.error("PDF 생성 실패:", error);
        if (!cancelled) pushToast("PDF 생성에 실패했습니다. 다시 시도해 주세요.", "error");
      } finally {
        if (!cancelled) {
          setRenderIssue(null);
          setIsDownloading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [renderIssue, pushToast]);

  const PrintArea = renderIssue ? (
    <div ref={wrapperRef} style={{ position: "absolute", left: "var(--size-neg-9999)", top: 0 }}>
      <JuboPrintModeContext.Provider value={true}>
        {printRows.map(([left, right]) => (
          <div
            key={`${left.id}-${right.id}`}
            className="jubo-print-row"
            style={{ display: "flex", width: STAGE_WIDTH * 2, height: STAGE_HEIGHT }}
          >
            <div style={{ width: STAGE_WIDTH, height: STAGE_HEIGHT, flexShrink: 0 }}>
              <left.Component data={renderIssue} />
            </div>
            <div style={{ width: STAGE_WIDTH, height: STAGE_HEIGHT, flexShrink: 0 }}>
              <right.Component data={renderIssue} />
            </div>
          </div>
        ))}
      </JuboPrintModeContext.Provider>
    </div>
  ) : null;

  return { PrintArea, download, isDownloading };
}
