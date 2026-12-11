import { useEffect, type Dispatch, type MutableRefObject, type SetStateAction } from "react";
import type { ContextMenuState, LinkingState } from "./types";

/**
 * Canvas keyboard shortcuts.
 * - Escape cancels, in order: context menu → linking → drawer → selection.
 * - Delete / Backspace removes the selection.
 * - Ctrl/Cmd+A selects every node.
 * - Ctrl/Cmd+G groups the current selection.
 *
 * Every shortcut is ignored while a text field has focus, and while a modal or the drawer is
 * open: pressing Del inside a prompt must delete a character, not the node the prompt is on.
 */
export function useCanvasKeyboard(params: {
  contextMenu: ContextMenuState | null;
  setContextMenu: Dispatch<SetStateAction<ContextMenuState | null>>;
  linking: LinkingState | null;
  setLinking: Dispatch<SetStateAction<LinkingState | null>>;
  drawerNodeId: string | null;
  setDrawerNodeId: Dispatch<SetStateAction<string | null>>;
  selectedRef: MutableRefObject<string[]>;
  setSelectedIds: Dispatch<SetStateAction<string[]>>;
  onGroupSelection: () => void;
  /** Xóa các node đang chọn (Del / Backspace). */
  onDeleteSelection: () => void;
  /** Id mọi node trên canvas — nguồn cho Ctrl+A. */
  allNodeIds: string[];
  /** Có hộp thoại/modal đang mở ⇒ khóa phím tắt xóa (tránh xóa nhầm khi đang xác nhận chạy). */
  modalOpen: boolean;
}) {
  const {
    contextMenu,
    setContextMenu,
    linking,
    setLinking,
    drawerNodeId,
    setDrawerNodeId,
    selectedRef,
    setSelectedIds,
    onGroupSelection,
    onDeleteSelection,
    allNodeIds,
    modalOpen,
  } = params;

  // -- escape cancels linking, context menu, drawer, or clears the selection --- //
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (contextMenu) setContextMenu(null);
      else if (linking) setLinking(null);
      else if (drawerNodeId) setDrawerNodeId(null);
      else if (selectedRef.current.length > 0) setSelectedIds([]);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [linking, drawerNodeId, contextMenu]);

  // -- Delete / Backspace removes the selection; Ctrl+A selects all ---------- //
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      // A field being edited owns Backspace/Delete outright.
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      if (drawerNodeId || modalOpen) return;

      if (e.key === "Delete" || e.key === "Backspace") {
        if (selectedRef.current.length === 0) return;
        e.preventDefault();
        onDeleteSelection();
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "a") {
        if (allNodeIds.length === 0) return;
        // Prevent the browser from selecting the page text behind the canvas.
        e.preventDefault();
        setSelectedIds([...allNodeIds]);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onDeleteSelection, allNodeIds, drawerNodeId, modalOpen]);

  // -- Ctrl/Cmd+G groups the current selection ------------------------------- //
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "g") {
        e.preventDefault();
        onGroupSelection();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onGroupSelection]);
}
