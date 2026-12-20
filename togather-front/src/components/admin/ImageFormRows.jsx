import { useEffect, useRef } from "react";
import ImageUploadField from "./ImageUploadField";
import MemberPicker from "./common/MemberPicker";

const inputCls =
  "w-full border border-grey-3 rounded-xl px-3.5 py-2.5 text-body-4 text-grey-10 focus:outline-none focus:border-primary transition-colors";

/**
 * 사진 + 텍스트 필드 여러 개로 이루어진 반복 입력 행 — 섬기는 사람들(교역자/장로/선교사),
 * 층별안내(도면 이미지)처럼 "사진이 핵심인 목록"에서 공통으로 쓴다.
 * 사진을 왼쪽에 크게(비압축 ImageUploadField), 나머지 텍스트 필드를 오른쪽 2열 그리드로 배치하고
 * 삭제(X) 버튼은 카드 오른쪽 위에 고정한다. 이미지 필드가 여러 개면(예: 선교사의 인물
 * 사진 + 선교 카드 배경 사진) 나란히 보여주고 각각에 라벨을 붙인다.
 * 필드에 `type: "member"`(+ `memberIdKey`)를 주면 일반 입력 대신 교적부 연결용
 * MemberPicker를 렌더한다(섬기는 사람들의 이름 필드).
 */
export default function ImageFormRows({ rows, onChange, fields, addLabel, emptyRow, churchId }) {
  const imageFields = fields.filter((f) => f.type === "image");
  const memberFields = fields.filter((f) => f.type === "member");
  const textFields = fields.filter((f) => f.type !== "image" && f.type !== "member");
  const update = (i, key, val) =>
    onChange(rows.map((r, idx) => (idx === i ? { ...r, [key]: val } : r)));
  // 직분/연락처 칸이 있으면(STAFF_FIELDS처럼 role/tel이라는 key로 선언된 경우) 교적부에서
  // 고른 사람의 직분/연락처로 같이 채운다 — 이미 값이 있어도 새로 고른 사람 기준으로
  // 덮어쓴다(교적부 값이 최신이라고 보고, 필요하면 그 다음에 직접 고쳐 쓰면 된다).
  const updateMember = (i, f, name, memberId, extras) =>
    onChange(
      rows.map((r, idx) => {
        if (idx !== i) return r;
        const next = { ...r, [f.key]: name, [f.memberIdKey]: memberId };
        if (extras) {
          if (fields.some((ff) => ff.key === "role") && extras.role) next.role = extras.role;
          if (fields.some((ff) => ff.key === "tel") && extras.phone) next.tel = extras.phone;
        }
        return next;
      }),
    );
  const remove = (i) => onChange(rows.filter((_, idx) => idx !== i));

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
    <div className="flex flex-col gap-4">
      {rows.map((row, i) => (
        <div
          key={i}
          ref={i === rows.length - 1 ? lastRowRef : undefined}
          className="relative border border-grey-2 rounded-xl p-4 pt-9"
        >
          <button
            type="button"
            onClick={() => remove(i)}
            aria-label={`${addLabel} ${i + 1} 삭제`}
            className="absolute top-2.5 right-2.5 w-7 h-7 flex items-center justify-center rounded-lg text-grey-5 hover:bg-grey-1 hover:text-red-500 transition-colors"
          >
            <svg
              width="16"
              height="16"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              viewBox="0 0 24 24"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
          <div className="flex flex-col lg:flex-row gap-4">
            {imageFields.length > 0 && (
              <div className="flex flex-col xs:flex-row gap-3 shrink-0">
                {imageFields.map((imgField) => (
                  <div key={imgField.key} className="w-full lg:w-40 shrink-0">
                    <ImageUploadField
                      label={imageFields.length > 1 ? imgField.placeholder : undefined}
                      aspect={imgField.aspect ?? 1}
                      value={row[imgField.key] ?? ""}
                      onChange={(url) => update(i, imgField.key, url)}
                      ariaLabel={`${addLabel} ${i + 1} ${imgField.placeholder}`}
                    />
                  </div>
                ))}
              </div>
            )}
            <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 gap-3">
              {memberFields.map((f) => (
                <MemberPicker
                  key={f.key}
                  churchId={churchId}
                  label={f.placeholder}
                  value={row[f.key] ?? ""}
                  onChange={(name, memberId, extras) => updateMember(i, f, name, memberId, extras)}
                />
              ))}
              {textFields.map((f) => (
                <input
                  key={f.key}
                  className={inputCls}
                  value={row[f.key] ?? ""}
                  placeholder={f.placeholder}
                  onChange={(e) => update(i, f.key, e.target.value)}
                  aria-label={`${addLabel} ${i + 1} ${f.placeholder}`}
                />
              ))}
            </div>
          </div>
        </div>
      ))}
      <button
        type="button"
        onClick={add}
        className="flex items-center gap-2 text-body-4 text-primary font-medium hover:underline w-fit"
      >
        <svg
          width="16"
          height="16"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          viewBox="0 0 24 24"
        >
          <line x1="12" y1="5" x2="12" y2="19" />
          <line x1="5" y1="12" x2="19" y2="12" />
        </svg>
        {addLabel} 추가
      </button>
    </div>
  );
}
