import { useEffect, useRef } from "react";
import MemberPicker from "@/components/admin/common/MemberPicker";

const inputCls =
  "w-full border border-grey-3 rounded-xl px-4 py-2.5 text-body-4 text-grey-10 focus:outline-none focus:border-primary transition-colors";

/**
 * 평평한(flat) 텍스트 필드로만 이루어진 반복 입력 리스트 — 대중교통/주차 상세/연혁/구역모임 등
 * "같은 모양의 행이 여러 개"인 섹션에서 공통으로 쓴다. 사진이 포함된 목록(교역자/장로/선교사/
 * 층별안내)은 레이아웃이 달라 ImageFormRows를 쓴다.
 * 삭제(X) 버튼은 다른 반복 입력 UI와 통일되도록 카드 오른쪽 위에 고정한다.
 *
 * @param {{key:string, placeholder:string, type?:string, memberIdKey?:string}[]} fields - type 생략 시
 *   "text"(예: type:"number"로 숫자만 입력, type:"member"로 교적부 검색 — 이땐 memberIdKey에 고른
 *   사람의 memberId를 같이 저장하고, churchId prop이 필요하다)
 * @param {boolean} [reorderable] - true면 각 행에 ↑/↓ 버튼을 붙여 순서를 바꿀 수 있게 한다(기본 false)
 * @param {string} [churchId] - fields에 type:"member"가 있을 때만 필요(MemberPicker에 전달)
 */
export default function RepeatableFieldRows({
  rows,
  onChange,
  fields,
  addLabel,
  emptyRow,
  reorderable = false,
  churchId,
}) {
  const update = (i, key, val) => onChange(rows.map((r, idx) => (idx === i ? { ...r, [key]: val } : r)));
  const remove = (i) => onChange(rows.filter((_, idx) => idx !== i));
  const move = (i, dir) => {
    const j = i + dir;
    if (j < 0 || j >= rows.length) return;
    const next = [...rows];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };

  // "+추가" 버튼을 눌렀을 때만 스크롤한다 — rows.length가 늘어났는지로 판단하면(이전
  // 방식) 데이터 로드로 rows가 빈 배열에서 채워질 때(예: 탭을 열 때마다 0→N으로
  // 바뀜)도 "추가됐다"로 오판해서, 탭을 바꿀 때마다 맨 아래로 스크롤되는 버그가 있었다.
  const shouldScrollRef = useRef(false);
  const lastRowRef = useRef(null);
  const add = () => {
    shouldScrollRef.current = true;
    onChange([...rows, emptyRow]);
  };
  useEffect(() => {
    if (shouldScrollRef.current) {
      shouldScrollRef.current = false;
      lastRowRef.current?.scrollIntoView?.({ behavior: "smooth", block: "center" });
    }
  }, [rows.length]);

  return (
    <div className="flex flex-col gap-3">
      {rows.map((row, i) => (
        <div
          key={i}
          ref={i === rows.length - 1 ? lastRowRef : undefined}
          className="relative border border-grey-2 rounded-xl p-3 pt-9"
        >
          <div className="absolute top-2.5 right-2.5 flex items-center gap-1">
            {reorderable && (
              <>
                <button
                  type="button"
                  onClick={() => move(i, -1)}
                  disabled={i === 0}
                  aria-label={`${addLabel} ${i + 1} 위로 이동`}
                  className="w-7 h-7 flex items-center justify-center rounded-lg text-grey-5 hover:bg-grey-1 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                >
                  ↑
                </button>
                <button
                  type="button"
                  onClick={() => move(i, 1)}
                  disabled={i === rows.length - 1}
                  aria-label={`${addLabel} ${i + 1} 아래로 이동`}
                  className="w-7 h-7 flex items-center justify-center rounded-lg text-grey-5 hover:bg-grey-1 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                >
                  ↓
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => remove(i)}
              aria-label={`${addLabel} ${i + 1} 삭제`}
              className="w-7 h-7 flex items-center justify-center rounded-lg text-grey-5 hover:bg-grey-1 hover:text-red-500 transition-colors"
            >
              <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>
          <div
            className="grid grid-cols-1 md:[grid-template-columns:var(--row-cols)] gap-3 items-start"
            style={{ "--row-cols": fields.map(() => "1fr").join(" ") }}
          >
            {fields.map((f) =>
              f.type === "member" ? (
                <MemberPicker
                  key={f.key}
                  churchId={churchId}
                  label={f.placeholder}
                  value={row[f.key] ?? ""}
                  onChange={(name, memberId) =>
                    onChange(
                      rows.map((r, idx) =>
                        idx === i ? { ...r, [f.key]: name, [f.memberIdKey]: memberId } : r,
                      ),
                    )
                  }
                />
              ) : (
                <input
                  key={f.key}
                  type={f.type ?? "text"}
                  inputMode={f.type === "number" ? "numeric" : undefined}
                  min={f.type === "number" ? 0 : undefined}
                  className={inputCls}
                  value={row[f.key] ?? ""}
                  placeholder={f.placeholder}
                  onChange={(e) => update(i, f.key, e.target.value)}
                  aria-label={`${addLabel} ${i + 1} ${f.placeholder}`}
                />
              ),
            )}
          </div>
        </div>
      ))}
      <button
        type="button"
        onClick={add}
        className="mt-1 flex items-center gap-2 text-body-4 text-primary font-medium hover:underline w-fit"
      >
        <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
          <line x1="12" y1="5" x2="12" y2="19" />
          <line x1="5" y1="12" x2="19" y2="12" />
        </svg>
        {addLabel} 추가
      </button>
    </div>
  );
}
