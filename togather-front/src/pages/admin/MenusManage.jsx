import { Fragment, useState, useEffect } from "react";
import { useFetch } from "@/hooks/useFetch";
import { getAdminMenus, updateAdminMenus } from "@/services/menuService";
import BubbleLoader from "@/components/common/BubbleLoader";
import { useToast } from "@/contexts/ToastContext";
import { useFormDirty } from "@/hooks/useFormDirty";
import { useLeaveGuard } from "@/hooks/useLeaveGuard";

const inputCls =
  "border border-grey-3 rounded-lg px-3 py-1.5 text-body-5 text-grey-10 disabled:bg-grey-1 disabled:text-grey-6 transition-colors";

// path(인덱스 배열)로 트리의 특정 노드가 담긴 배열과 그 안의 인덱스를 찾는다.
function withNodeList(tree, path, fn) {
  if (path.length === 1) return fn(tree, path[0]);
  const [head, ...rest] = path;
  return tree.map((node, i) =>
    i === head ? { ...node, children: withNodeList(node.children, rest, fn) } : node,
  );
}

function moveAt(tree, path, dir) {
  return withNodeList(tree, path, (list, i) => {
    const j = i + dir;
    if (j < 0 || j >= list.length) return list;
    const next = [...list];
    [next[i], next[j]] = [next[j], next[i]];
    return next;
  });
}

/** 노출을 끄면 하위 메뉴 전부를 같이 끈다(공개 화면에서 어차피 함께 숨겨지므로, 저장되는
 * 값 자체도 일관되게 맞춘다) — 켤 때는 하위 각자의 상태를 건드리지 않는다. */
function applyVisible(node, value) {
  return {
    ...node,
    visible: value,
    children: value ? node.children : (node.children ?? []).map((c) => applyVisible(c, false)),
  };
}

function setVisibleAt(tree, path, value) {
  return withNodeList(tree, path, (list, i) =>
    list.map((n, idx) => (idx === i ? applyVisible(n, value) : n)),
  );
}

/** 저장 직전에만 orderNo를 배열 순서로 매긴다. */
function withOrderNo(nodes) {
  return nodes.map((n, i) => ({ ...n, orderNo: i, children: withOrderNo(n.children ?? []) }));
}

// 트리를 화면에 보일 순서대로 평평하게 편다 — 모든 뎁스의 행을 하나의 grid에 직접 담아야
// code/이름/경로/노출 칸이 뎁스와 무관하게 항상 같은 x 위치에 정렬된다(중첩 div에 각자
// marginLeft만 주면 뎁스가 깊어질수록 박스 자체가 좁아져 줄바꿈이 들쭉날쭉해진다).
function flattenNode(node, path, depth) {
  const children = node.children ?? [];
  return [
    { node, path, depth },
    ...children.flatMap((child, i) => flattenNode(child, [...path, i], depth + 1)),
  ];
}

function MoveButtons({ onMoveUp, onMoveDown }) {
  return (
    <div className="flex items-center gap-1 shrink-0">
      <button
        type="button"
        onClick={onMoveUp}
        aria-label="위로 이동"
        className="w-7 h-7 flex items-center justify-center rounded-lg text-grey-5 hover:bg-grey-2"
      >
        ↑
      </button>
      <button
        type="button"
        onClick={onMoveDown}
        aria-label="아래로 이동"
        className="w-7 h-7 flex items-center justify-center rounded-lg text-grey-5 hover:bg-grey-2"
      >
        ↓
      </button>
    </div>
  );
}

function VisibleToggle({ checked, onChange }) {
  return (
    <label className="flex items-center gap-1.5 text-body-5 text-grey-7 shrink-0">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="w-5 h-5 accent-primary"
      />
      노출
    </label>
  );
}

function MenuSectionMobile({ node, path, onMove, onToggleVisible }) {
  const rows = flattenNode(node, path, 0);
  return (
    <div className="border border-grey-2 rounded-xl p-3 flex flex-col gap-2">
      {rows.map(({ node: n, path: p, depth }) => (
        <div
          key={p.join("-")}
          className="border border-grey-2 rounded-lg p-3 flex flex-col gap-2"
          style={{ marginLeft: depth * 16 }}
        >
          <div className="flex items-center gap-1 min-w-0">
            {depth > 0 && <span className="shrink-0 text-grey-4">└</span>}
            <input
              className={`${inputCls} flex-1 min-w-0`}
              aria-label="메뉴 코드"
              value={n.code}
              disabled
            />
          </div>
          <input className={inputCls} aria-label="메뉴 이름" value={n.label} disabled />
          <input className={inputCls} aria-label="메뉴 경로" value={n.to ?? ""} disabled />
          <div className="flex items-center justify-between gap-2">
            <MoveButtons onMoveUp={() => onMove(p, -1)} onMoveDown={() => onMove(p, 1)} />
            <VisibleToggle checked={n.visible} onChange={(value) => onToggleVisible(p, value)} />
          </div>
        </div>
      ))}
    </div>
  );
}

// 메뉴 이름/경로는 코드 변경이 필요한 영역이라 관리자 화면에서는 건드릴 수 없게 막는다
// (텍스트 입력 disabled, 추가/하위 추가/삭제 버튼 없음). 바꿀 수 있는 건 순서(이동)와
// 노출 여부뿐이다. 코드/이름/경로/이동/노출 칸을 고정폭 grid 하나에 담아, 뎁스와 무관하게
// 항상 같은 x 위치에 정렬한다(중첩 div에 marginLeft만 주면 뎁스가 깊어질수록 박스
// 자체가 좁아져 줄바꿈이 들쭉날쭉해진다).
function MenuSectionDesktop({ node, path, onMove, onToggleVisible }) {
  const rows = flattenNode(node, path, 0);
  return (
    <div className="border border-grey-2 rounded-xl p-3">
      <div
        className="grid items-center gap-x-2 gap-y-2"
        style={{ gridTemplateColumns: "13rem 8rem 1fr auto auto" }}
      >
        {rows.map(({ node: n, path: p, depth }) => (
          <Fragment key={p.join("-")}>
            <div className="flex items-center gap-1 min-w-0">
              <span className="shrink-0" style={{ width: depth * 16 }} />
              {depth > 0 && <span className="shrink-0 text-grey-4">└</span>}
              <input
                className={`${inputCls} flex-1 min-w-0`}
                aria-label="메뉴 코드"
                value={n.code}
                disabled
              />
            </div>
            <input className={inputCls} aria-label="메뉴 이름" value={n.label} disabled />
            <input className={inputCls} aria-label="메뉴 경로" value={n.to ?? ""} disabled />
            <MoveButtons onMoveUp={() => onMove(p, -1)} onMoveDown={() => onMove(p, 1)} />
            <div className="justify-self-end">
              <VisibleToggle
                checked={n.visible}
                onChange={(value) => onToggleVisible(p, value)}
              />
            </div>
          </Fragment>
        ))}
      </div>
    </div>
  );
}

export default function MenusManage() {
  const { data: initial, loading, error, refetch } = useFetch(() => getAdminMenus(), [], null);
  const pushToast = useToast();
  const [tree, setTree] = useState([]);
  const [saving, setSaving] = useState(false);
  const { isDirty, markLoaded, markSaved } = useFormDirty([tree]);
  const leaveGuardModal = useLeaveGuard(isDirty);

  useEffect(() => {
    if (initial) {
      markLoaded();
      setTree(initial);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initial]);

  function move(path, dir) {
    setTree((t) => moveAt(t, path, dir));
  }
  function toggleVisible(path, value) {
    setTree((t) => setVisibleAt(t, path, value));
  }

  async function handleSave() {
    setSaving(true);
    try {
      await updateAdminMenus(withOrderNo(tree));
      markSaved();
      pushToast("저장되었습니다");
    } catch (err) {
      console.error("[MenusManage] 저장 실패:", err);
      pushToast("저장에 실패했습니다. 다시 시도해 주세요.", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="pb-20">
      {leaveGuardModal}
      <div className="mb-6">
        <h1 className="text-sub-tit-4 md:text-headline-5 font-bold text-grey-11">메뉴 관리</h1>
      </div>

      <div className="bg-white rounded-2xl border border-grey-2 p-6">
        <p className="text-body-5 text-grey-5 mb-4">
          메뉴 구조(이름/경로/하위 메뉴 추가·삭제)는 여기서 바꿀 수 없습니다. 순서와 노출
          여부만 바꿀 수 있고, 상위 메뉴의 노출을 끄면 하위 메뉴도 함께 꺼집니다.
        </p>
        {loading ? (
          <div className="flex justify-center py-8">
            <BubbleLoader size="sm" />
          </div>
        ) : error ? (
          <div className="flex items-center gap-2">
            <p className="text-body-5 md:text-body-4 text-grey-5">메뉴를 불러오지 못했습니다.</p>
            <button onClick={refetch} className="text-body-5 text-primary underline">
              다시 시도
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <div className="md:hidden flex flex-col gap-3" data-testid="menus-mobile">
              {tree.map((node, i) => (
                <MenuSectionMobile
                  key={i}
                  node={node}
                  path={[i]}
                  onMove={move}
                  onToggleVisible={toggleVisible}
                />
              ))}
            </div>
            <div className="hidden md:flex flex-col gap-3" data-testid="menus-desktop">
              {tree.map((node, i) => (
                <MenuSectionDesktop
                  key={i}
                  node={node}
                  path={[i]}
                  onMove={move}
                  onToggleVisible={toggleVisible}
                />
              ))}
            </div>
            {tree.length === 0 && (
              <p className="text-body-5 text-grey-5 py-4">등록된 메뉴가 없습니다.</p>
            )}
          </div>
        )}
      </div>

      {/* 액션 바 — 다른 관리자 화면(MainManage, JuboManage, SectionEditorLayout)과 같은
          패턴으로 화면 하단에 고정한다. */}
      <div className="fixed bottom-0 left-0 md:left-[var(--size-220)] right-0 z-40 bg-white border-t border-grey-2 shadow-[var(--shadow-sticky-top-sm)] px-4 md:px-8 py-3 flex items-center justify-end gap-2 flex-wrap">
        <button
          onClick={handleSave}
          disabled={saving || loading}
          className="shrink-0 whitespace-nowrap px-3 md:px-5 py-2 md:py-2.5 rounded-xl bg-primary text-white text-body-5 md:text-body-4 font-semibold disabled:opacity-50 transition-colors"
        >
          {saving ? "저장 중..." : "변경사항 저장"}
        </button>
      </div>
    </div>
  );
}
