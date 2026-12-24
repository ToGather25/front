import { useState, useEffect, forwardRef, useImperativeHandle } from "react";
import BubbleLoader from "@/components/common/BubbleLoader";
import MemberPicker from "@/components/admin/common/MemberPicker";
import { useSectionPrefill } from "@/hooks/useSectionPrefill";
import { getWorshipServices, getWorshipOrder } from "@/services/juboService";
import { BOOK_MAP, OT, NT } from "@/config/bible.config";
import { BOOK_CHAPTER_VERSE_COUNTS } from "@/config/bibleChapterVerseCounts";

const inputCls =
  "w-full border border-grey-3 rounded-xl px-3 py-2 text-body-5 text-grey-10 focus:outline-none focus:border-primary transition-colors";

const BOOKS = [...OT, ...NT].map((abbr) => BOOK_MAP[abbr]);

/** "사회"는 예배 전체에 부여되는 역할일 뿐 순서상 특정 시점에 일어나는 절차가 아니라서
 * (공개 화면 "순서" 목록에는 아예 표시하지 않는다), 순서 목록과 분리된 별도 입력칸으로
 * 둔다 — 항상 존재하고 이동도 안 한다.
 * 그 외 "대표기도"/"설교"/"성경봉독"은 실제로 순서상 한 시점에 일어나는 절차라 모든
 * 예배에 항상 들어가되(역할명 교체는 불가 — 공개 화면의 "설교"/"성경봉독" 특수 처리와
 * 어긋나지 않아야 하므로), 커스텀 순서와 함께 자유롭게 위아래로 옮길 수 있다. */
const HOST_ROLE = "사회";
const LOCKED_SEQUENCE_ROLES = ["대표기도", "설교", "성경봉독"];
/** 사회/대표기도/설교는 특히 매 예배 기본으로 들어가야 하는 핵심 역할이라 — 역할명
 * 고정(LOCKED_SEQUENCE_ROLES)은 성경봉독까지 셋이지만, 색 구분은 이 셋만 한다 —
 * 다른 카드와 구분되게 배경색을 다르게 준다. */
const HIGHLIGHT_ROLES = ["사회", "대표기도", "설교"];

/** 관리자가 직접 입력하지 않아도 되도록 미리 주는 역할 이름 — 실제 주보 양식(1부/2부
 * 순서표)에서 공통으로 쓰이는 이름들. 사회/대표기도/설교/성경봉독은 항상 고정 순서로
 * 따로 보여주므로 이 목록에서는 뺀다. */
const ROLE_PRESETS = [
  "개회송",
  "기원문",
  "신앙고백",
  "성시교독",
  "예배송",
  "기도",
  "찬양",
  "교회소식",
  "헌신송",
  "봉헌",
  "헌금기도",
  "폐회송",
  "축도",
];
const CUSTOM_ROLE_OPTION = "__직접입력__";

function cleanRole(role) {
  return (role ?? "").replace(/\s/g, "");
}

function emptyRowFor(role) {
  return role === "설교"
    ? { role, name: "", memberId: null, sermonTitle: "" }
    : { role, name: "", memberId: null };
}

/** "사회"는 항상 배열 맨 앞에 고정하고(순서 목록에는 안 보이니 위치 자체가 의미 없다),
 * 그 뒤로 "대표기도"/"설교"/"성경봉독"이 전부 존재하도록 보장하되 — 이미 저장된 순서가
 * 있으면 관리자가 바꿔둔 상대 순서를 그대로 존중하고(매번 고정된 기본 순서로 되돌리면
 * 순서 조정 기능이 무의미해진다), 처음 보는(또는 누락된) 역할만 맨 뒤에 기본 순서로
 * 채워 넣는다. 서비스를 새로 추가했을 때나 백엔드에서 받아온 기존 순서를 화면에 띄울 때
 * 공통으로 쓴다. */
function ensureFixedRows(rows) {
  const list = Array.isArray(rows) ? [...rows] : [];
  const hostIdx = list.findIndex((r) => cleanRole(r.role) === HOST_ROLE);
  const host = hostIdx === -1 ? emptyRowFor(HOST_ROLE) : list[hostIdx];
  const rest = list.filter((_, i) => i !== hostIdx);

  const missing = LOCKED_SEQUENCE_ROLES.filter(
    (role) => !rest.some((r) => cleanRole(r.role) === role),
  );
  return [host, ...rest, ...missing.map(emptyRowFor)];
}

/** "성경봉독"의 값은 자유 텍스트가 아니라 책/장/절 select로 받는다 — 공개 화면에서
 * 해당 구절로 바로 이동하는 링크를 만들려면 "책이름 N장 M절" 형식이어야 한다
 * (utils/bibleVerse.js의 parseScriptureRef가 이 형식만 book/chapter로 인식한다).
 * 범위가 장을 넘나드는 경우("로마서 3장 21절 ~ 4장 2절")도 utils/bibleVerse.js가
 * 함께 지원한다. */
function parseScriptureOrderName(name) {
  const m = name?.match(/^(\S+)\s*(\d+)장\s*(\d+)절?(?:\s*[-~]\s*(?:(\d+)장\s*)?(\d+)절?)?$/);
  if (!m) return { book: BOOKS[0], startChapter: "", startVerse: "", endChapter: "", endVerse: "" };
  const [, book, chapter, start, endChapterRaw, endRaw] = m;
  return {
    book: BOOK_MAP[book] ?? book,
    startChapter: chapter,
    startVerse: start,
    endChapter: endChapterRaw ?? chapter,
    endVerse: endRaw ?? start,
  };
}

function composeScriptureOrderName({ book, startChapter, startVerse, endChapter, endVerse }) {
  if (!book || !startChapter || !startVerse) return "";
  const ec = endChapter || startChapter;
  const ev = endVerse || startVerse;
  if (ec === startChapter && ev === startVerse) return `${book} ${startChapter}장 ${startVerse}절`;
  return `${book} ${startChapter}장 ${startVerse}절 ~ ${ec}장 ${ev}절`;
}

/** 성경봉독 전용 책/장/절 선택기 — 책을 고르면 그 책의 장 수만큼, 장을 고르면 그 장의
 * 절 수만큼 select 옵션이 생긴다(BOOK_CHAPTER_VERSE_COUNTS 기준). 시작/끝 장이 달라도
 * 되도록 각각 장+절 한 쌍씩 입력받는다. */
function ScriptureOrderField({ value, onChange }) {
  const [parts, setParts] = useState(() => parseScriptureOrderName(value));

  // value가 바뀔 때마다 다시 파싱하면, 우리가 방금 스스로 만든 값까지 왕복 파싱되면서
  // 중간 상태가 고정돼버릴 수 있다 — 지금 parts로 합친 문자열이 이미 value와 같다면
  // (=내가 만든 변경이면) 다시 파싱하지 않는다.
  useEffect(() => {
    if (composeScriptureOrderName(parts) === value) return;
    setParts(parseScriptureOrderName(value));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  function update(field, v) {
    const next = { ...parts, [field]: v };
    // 책이 바뀌면 장/절 범위 자체가 달라지므로 다시 고르게 한다.
    if (field === "book") {
      next.startChapter = "";
      next.startVerse = "";
      next.endChapter = "";
      next.endVerse = "";
    }
    // 장이 바뀌면 그 장의 절 범위가 달라지므로 절을 다시 고르게 한다.
    if (field === "startChapter") next.startVerse = "";
    if (field === "endChapter") next.endVerse = "";
    setParts(next);
    onChange(composeScriptureOrderName(next));
  }

  const chapterCounts = BOOK_CHAPTER_VERSE_COUNTS[parts.book] ?? [];
  const chapterOptions = chapterCounts.map((_, i) => i + 1);
  const startVerseOptions = parts.startChapter
    ? Array.from({ length: chapterCounts[Number(parts.startChapter) - 1] ?? 0 }, (_, i) => i + 1)
    : [];
  const endVerseOptions = parts.endChapter
    ? Array.from({ length: chapterCounts[Number(parts.endChapter) - 1] ?? 0 }, (_, i) => i + 1)
    : [];

  return (
    <div className="flex flex-col gap-1.5">
      <select
        className={`${inputCls} bg-white px-2`}
        aria-label="성경 책"
        value={parts.book}
        onChange={(e) => update("book", e.target.value)}
      >
        {BOOKS.map((b) => (
          <option key={b}>{b}</option>
        ))}
      </select>
      <div className="flex items-center gap-1.5">
        <span className="shrink-0 text-caption text-grey-5 w-6">시작</span>
        <select
          className={`${inputCls} bg-white px-2 flex-1`}
          aria-label="시작 장"
          value={parts.startChapter}
          onChange={(e) => update("startChapter", e.target.value)}
        >
          <option value="">장</option>
          {chapterOptions.map((c) => (
            <option key={c} value={c}>
              {c}장
            </option>
          ))}
        </select>
        <select
          className={`${inputCls} bg-white px-2 flex-1`}
          aria-label="시작 절"
          value={parts.startVerse}
          disabled={!parts.startChapter}
          onChange={(e) => update("startVerse", e.target.value)}
        >
          <option value="">절</option>
          {startVerseOptions.map((v) => (
            <option key={v} value={v}>
              {v}절
            </option>
          ))}
        </select>
      </div>
      <div className="flex items-center gap-1.5">
        <span className="shrink-0 text-caption text-grey-5 w-6">끝</span>
        <select
          className={`${inputCls} bg-white px-2 flex-1`}
          aria-label="끝 장"
          value={parts.endChapter}
          onChange={(e) => update("endChapter", e.target.value)}
        >
          <option value="">장</option>
          {chapterOptions.map((c) => (
            <option key={c} value={c}>
              {c}장
            </option>
          ))}
        </select>
        <select
          className={`${inputCls} bg-white px-2 flex-1`}
          aria-label="끝 절"
          value={parts.endVerse}
          disabled={!parts.endChapter}
          onChange={(e) => update("endVerse", e.target.value)}
        >
          <option value="">절</option>
          {endVerseOptions.map((v) => (
            <option key={v} value={v}>
              {v}절
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

/** 커스텀 순서의 역할 입력 — 자주 쓰는 이름은 select로 고르고, 목록에 없으면
 * "직접 입력"을 골라 자유 텍스트로 바꿀 수 있다. */
function RoleField({ value, onChange }) {
  const [forceCustom, setForceCustom] = useState(false);
  const isCustom = forceCustom || (value !== "" && !ROLE_PRESETS.includes(value));

  if (isCustom) {
    return (
      <div className="flex items-center gap-1.5 flex-1">
        <input
          className={`${inputCls} flex-1`}
          placeholder="역할 (예: 설교)"
          aria-label="역할"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        <button
          type="button"
          onClick={() => {
            setForceCustom(false);
            onChange("");
          }}
          className="shrink-0 text-caption text-grey-5 hover:text-primary"
        >
          목록에서 선택
        </button>
      </div>
    );
  }

  return (
    <select
      className={`${inputCls} bg-white flex-1`}
      aria-label="역할"
      value={value}
      onChange={(e) => {
        if (e.target.value === CUSTOM_ROLE_OPTION) {
          setForceCustom(true);
          onChange("");
        } else {
          onChange(e.target.value);
        }
      }}
    >
      <option value="">순서 선택</option>
      {ROLE_PRESETS.map((r) => (
        <option key={r} value={r}>
          {r}
        </option>
      ))}
      <option value={CUSTOM_ROLE_OPTION}>직접 입력</option>
    </select>
  );
}

const WorshipSectionEditor = forwardRef(function WorshipSectionEditor(
  { churchId, onPrefillError, initialSections },
  ref,
) {
  const {
    data: initialServices,
    loading: servicesLoading,
    error: servicesError,
  } = useSectionPrefill(() => getWorshipServices(churchId), initialSections?.WORSHIP_SERVICES, [
    churchId,
  ]);
  const {
    data: initialOrderMap,
    loading: orderLoading,
    error: orderError,
  } = useSectionPrefill(() => getWorshipOrder(churchId), initialSections?.WORSHIP_ORDER, [
    churchId,
  ]);
  const prefillLoading = servicesLoading || orderLoading;
  const prefillError = servicesError || orderError;

  useEffect(() => {
    if (prefillError) onPrefillError?.();
  }, [prefillError, onPrefillError]);

  // services는 {id, label, time} — id는 프론트 로컬 전용 키로, 라벨이 비어있거나
  // 중복되는 동안(편집 중)에도 순서표(orderMap)가 서로 덮어쓰지 않도록 라벨 대신 id로 관리한다.
  // 백엔드로 저장할 때만 라벨 기반 모양으로 변환한다(WORSHIP_ORDER는 백엔드 계약상 라벨 키 맵이라).
  const [services, setServices] = useState([]);
  const [orderMap, setOrderMap] = useState({}); // { [id]: [{role,name,memberId,sermonTitle?}] }
  const [selectedId, setSelectedId] = useState(null);

  useEffect(() => {
    if (!initialServices || !initialOrderMap) return;
    const withIds = initialServices.map((s) => ({ id: crypto.randomUUID(), ...s }));
    const map = {};
    withIds.forEach((s) => {
      map[s.id] = ensureFixedRows(initialOrderMap[s.label] ?? []);
    });
    setServices(withIds);
    setOrderMap(map);
    setSelectedId(withIds[0]?.id ?? null);
  }, [initialServices, initialOrderMap]);

  const activeId = selectedId ?? services[0]?.id ?? null;

  function addService() {
    const id = crypto.randomUUID();
    setServices((prev) => [...prev, { id, label: "", time: "" }]);
    setOrderMap((prev) => ({ ...prev, [id]: ensureFixedRows([]) }));
    setSelectedId(id);
  }

  function updateService(id, field, value) {
    setServices((prev) => prev.map((s) => (s.id === id ? { ...s, [field]: value } : s)));
  }

  function removeService(id) {
    setServices((prev) => prev.filter((s) => s.id !== id));
    setOrderMap((prev) => {
      const { [id]: _removed, ...rest } = prev;
      return rest;
    });
    if (selectedId === id) setSelectedId(null);
  }

  const activeRows = activeId ? (orderMap[activeId] ?? []) : [];
  const hostRow = activeRows[0]; // "사회" — 항상 index 0, 순서 목록과 분리된 별도 카드
  const sequenceRows = activeRows.slice(1); // 대표기도/설교/성경봉독 + 커스텀, 실제 순서 그대로

  function updateActiveRows(rows) {
    if (!activeId) return;
    setOrderMap((prev) => ({ ...prev, [activeId]: rows }));
  }

  function addRow() {
    updateActiveRows([...activeRows, { role: "", name: "" }]);
  }

  function updateRow(index, field, value) {
    const next = [...activeRows];
    next[index] = { ...next[index], [field]: value };
    updateActiveRows(next);
  }

  function updateRowMember(index, name, memberId) {
    const next = [...activeRows];
    next[index] = { ...next[index], name, memberId };
    updateActiveRows(next);
  }

  function removeRow(index) {
    updateActiveRows(activeRows.filter((_, i) => i !== index));
  }

  // "사회"(index 0)는 순서 목록이 아니라 자리를 옮기지 않는다 — 옮길 수 있는 범위는
  // index 1(순서 목록 첫 줄)부터 끝까지다.
  function moveRow(index, dir) {
    const target = index + dir;
    if (index < 1 || target < 1 || target >= activeRows.length) return;
    const next = [...activeRows];
    [next[index], next[target]] = [next[target], next[index]];
    updateActiveRows(next);
  }

  useImperativeHandle(ref, () => ({
    getDraft: () => {
      const orderPayload = {};
      services.forEach((s) => {
        orderPayload[s.label] = orderMap[s.id] ?? [];
      });
      return {
        WORSHIP_SERVICES: services.map(({ label, time }) => ({ label, time })),
        WORSHIP_ORDER: orderPayload,
      };
    },
  }));

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-body-3 font-bold text-grey-10">예배 목록</h3>
        <button
          onClick={addService}
          className="text-caption text-primary font-semibold"
          type="button"
        >
          + 예배 추가
        </button>
      </div>
      {prefillLoading && (
        <div className="flex justify-center py-2">
          <BubbleLoader size="sm" />
        </div>
      )}
      <div className="flex flex-col gap-2 mb-6">
        {services.map((s) => (
          <div key={s.id} className="flex flex-col lg:flex-row lg:items-center gap-2 border border-grey-2 rounded-xl p-2.5 lg:border-0 lg:p-0">
            <input
              className={inputCls}
              placeholder="예배명 (예: 주일 오전예배)"
              aria-label="예배명"
              value={s.label}
              onChange={(e) => updateService(s.id, "label", e.target.value)}
            />
            <input
              className={inputCls}
              placeholder="시간 (예: 오전 9:00)"
              aria-label="시간"
              value={s.time}
              onChange={(e) => updateService(s.id, "time", e.target.value)}
            />
            <button
              onClick={() => removeService(s.id)}
              className="shrink-0 self-end lg:self-auto text-caption text-grey-5 hover:text-red-500"
              type="button"
            >
              삭제
            </button>
          </div>
        ))}
        {services.length === 0 && (
          <p className="text-caption text-grey-5">등록된 예배가 없습니다.</p>
        )}
      </div>

      {services.length > 0 && (
        <>
          <div className="flex items-center gap-2 mb-4 flex-wrap">
            {services.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSelectedId(s.id)}
                className={`px-3 py-1.5 rounded-full text-caption border transition-colors ${
                  activeId === s.id
                    ? "bg-primary border-primary text-white font-semibold"
                    : "bg-white border-grey-3 text-grey-7"
                }`}
              >
                {s.label || "(이름 없음)"}
              </button>
            ))}
          </div>

          {/* 사회 — 예배 전체를 맡는 역할이라 순서 목록과는 분리해서 담당자만 받는다.
              공개 화면 "순서" 목록에는 표시되지 않는다(위에 이름만 따로 보여준다). */}
          {hostRow && (
            <div className="mb-4 flex flex-col gap-2 border border-blue-3 bg-bluegrey-1 rounded-xl p-3">
              <span className="text-caption font-bold text-grey-8">사회</span>
              <MemberPicker
                churchId={churchId}
                label="담당자"
                value={hostRow.name}
                onChange={(name, memberId) => updateRowMember(0, name, memberId)}
              />
              <p className="text-caption text-grey-5">
                사회는 예배 순서상 특정 절차가 아니라 예배 전체에 부여된 역할이라, 공개
                화면의 순서 목록에는 표시되지 않습니다.
              </p>
            </div>
          )}

          <div className="flex items-center justify-between mb-3">
            <h4 className="text-body-4 font-semibold text-grey-9">
              {services.find((s) => s.id === activeId)?.label || "예배"} 순서표
            </h4>
            <button
              onClick={addRow}
              className="text-caption text-primary font-semibold"
              type="button"
            >
              + 순서 추가
            </button>
          </div>
          {/* 대표기도/설교/성경봉독(역할명 고정, 삭제 불가)과 커스텀 순서가 한 목록에
              섞여 있고, 전부 ↑/↓로 자유롭게 순서를 바꿀 수 있다 — 실제 주보 양식은
              교회마다 "성경봉독 → 설교"일 수도 "설교 → 성경봉독"일 수도 있어서다. */}
          <div className="flex flex-col gap-3 mb-4">
            {sequenceRows.map((row, j) => {
              const i = j + 1; // activeRows(= 전체 배열) 기준 실제 인덱스
              const isLocked = LOCKED_SEQUENCE_ROLES.includes(row.role);
              const isHighlighted = HIGHLIGHT_ROLES.includes(row.role);
              return (
                <div
                  key={isLocked ? row.role : i}
                  className={`flex flex-col gap-2 rounded-xl p-3 border ${
                    isHighlighted ? "border-blue-3 bg-bluegrey-1" : "border-grey-2"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {isLocked ? (
                      <span className="flex-1 text-caption font-bold text-grey-8">{row.role}</span>
                    ) : (
                      <RoleField value={row.role} onChange={(role) => updateRow(i, "role", role)} />
                    )}
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => moveRow(i, -1)}
                        disabled={j === 0}
                        aria-label={`${row.role || "순서"} 위로 이동`}
                        className="w-7 h-7 flex items-center justify-center rounded-lg text-grey-5 hover:bg-grey-1 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        onClick={() => moveRow(i, 1)}
                        disabled={j === sequenceRows.length - 1}
                        aria-label={`${row.role || "순서"} 아래로 이동`}
                        className="w-7 h-7 flex items-center justify-center rounded-lg text-grey-5 hover:bg-grey-1 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                      >
                        ↓
                      </button>
                      {!isLocked && (
                        <button
                          onClick={() => removeRow(i)}
                          className="shrink-0 text-caption text-grey-5 hover:text-red-500"
                          type="button"
                        >
                          삭제
                        </button>
                      )}
                    </div>
                  </div>
                  {row.role === "성경봉독" ? (
                    <ScriptureOrderField
                      value={row.name}
                      onChange={(name) => updateRow(i, "name", name)}
                    />
                  ) : (
                    <>
                      <MemberPicker
                        churchId={churchId}
                        label={row.role === "설교" ? "설교자" : "담당자"}
                        value={row.name}
                        onChange={(name, memberId) => updateRowMember(i, name, memberId)}
                      />
                      {row.role === "설교" && (
                        <input
                          className={inputCls}
                          placeholder="설교 제목"
                          aria-label="설교 제목"
                          value={row.sermonTitle ?? ""}
                          onChange={(e) => updateRow(i, "sermonTitle", e.target.value)}
                        />
                      )}
                    </>
                  )}
                </div>
              );
            })}
            {sequenceRows.length === 0 && (
              <p className="text-caption text-grey-5">등록된 순서가 없습니다.</p>
            )}
          </div>
        </>
      )}
    </div>
  );
});

export default WorshipSectionEditor;
