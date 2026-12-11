import {
  useCallback,
  useEffect,
  useRef,
  type Dispatch,
  type MutableRefObject,
  type RefObject,
  type SetStateAction,
} from "react";
import { api } from "../../api";
import type { NodeMediaOptions } from "../../types";
import { NODE_W } from "./constants";
import { clientToCanvas, findTargetNodeAt, nodeAnchor } from "./geometry";
import { getNodeSourceIds, linkVerdict, newNode, removeNodes } from "./graph";
import type {
  CanvasNode,
  ContextMenuState,
  Graph,
  LinkingState,
  NodeType,
  ShowToast,
  View,
} from "./types";

/** Video files we can upload as a clip reference (browser `<video>` plays all three). */
const VIDEO_EXT = /\.(mp4|mov|webm|m4v)$/i;

/** A dropped/picked file is a clip, an image, or neither. */
function classifyFile(file: File): "image" | "video" | null {
  // `type` is empty for some OS drags, so the extension is the fallback rather than a guess.
  if (file.type.startsWith("image/")) return "image";
  if (file.type.startsWith("video/") || VIDEO_EXT.test(file.name)) return "video";
  return null;
}

/**
 * Structural edits of the node graph: add / remove nodes, upload & drop
 * reference images, and the drag-to-connect linking flow.
 */
export function useNodeActions(params: {
  nodes: CanvasNode[];
  opts: NodeMediaOptions | null;
  setGraph: Dispatch<SetStateAction<Graph>>;
  patchNode: (id: string, patch: Partial<CanvasNode>) => void;
  showToast: ShowToast;
  viewRef: MutableRefObject<View>;
  viewportRef: RefObject<HTMLDivElement | null>;
  heightRef: MutableRefObject<Record<string, number>>;
  setContextMenu: Dispatch<SetStateAction<ContextMenuState | null>>;
  setSelectedIds: Dispatch<SetStateAction<string[]>>;
  linking: LinkingState | null;
  setLinking: Dispatch<SetStateAction<LinkingState | null>>;
  drawerNodeId: string | null;
  setDrawerNodeId: Dispatch<SetStateAction<string | null>>;
  setCanvasDrag: Dispatch<SetStateAction<boolean>>;
  workspaceProjectId?: string | null;
  onAssetGenerated?: () => void;
}) {
  const {
    nodes,
    opts,
    setGraph,
    patchNode,
    showToast,
    viewRef,
    viewportRef,
    heightRef,
    setContextMenu,
    setSelectedIds,
    linking,
    setLinking,
    drawerNodeId,
    setDrawerNodeId,
    setCanvasDrag,
  } = params;

  // -- node / edge actions ----------------------------------------------------- //
  const addNodeAt = (type: NodeType, cx: number, cy: number) => {
    const node = newNode(type, opts, cx, cy);
    setGraph((g) => ({
      ...g,
      nodes: [...g.nodes, node],
    }));
    setContextMenu(null);
    const label =
      type === "ref"
        ? "Ảnh tham chiếu"
        : type === "image"
          ? "Node Ảnh"
          : type === "video"
            ? "Node Video"
            : "Frame Cuối";
    showToast(`Đã thêm ${label}`, "ok");
  };

  const addNode = (type: NodeType) => {
    const v = viewRef.current;
    const cx = Math.round((-v.x + window.innerWidth / 2 - 140) / v.z);
    const cy = Math.round((-v.y + window.innerHeight / 2 - 100) / v.z);
    addNodeAt(type, cx, cy);
  };

  /** Remove a set of nodes (single card button, or marquee + Del). */
  const removeMany = useCallback(
    (ids: string[]) => {
      if (ids.length === 0) return;
      const gone = new Set(ids);
      setGraph((g) => removeNodes(g, gone));
      setSelectedIds((cur) => cur.filter((nid) => !gone.has(nid)));
      if (linking && gone.has(linking.id)) setLinking(null);
      if (drawerNodeId && gone.has(drawerNodeId)) setDrawerNodeId(null);
    },
    [setGraph, setSelectedIds, linking, setLinking, drawerNodeId, setDrawerNodeId],
  );

  const removeNode = useCallback((id: string) => removeMany([id]), [removeMany]);

  /**
   * Upload a local file into the asset store and return the URL the canvas can serve it from.
   *
   * The destination is decided by media kind, not by the caller: `/api/upload` is the bitmap
   * store (`out/uploads`, what the asset drawer's image picker fills) and rejects clips, while
   * `/api/upload_reference` takes any reference media (`out/references`). Both folders are
   * listed by the asset scanner, so a clip uploaded either way shows up in the drawer.
   */
  const uploadFile = useCallback(
    async (file: File) => {
      const upload = classifyFile(file) === "video" ? api.uploadReference : api.upload;
      const r = await upload(file, params.workspaceProjectId ?? null);
      params.onAssetGenerated?.();
      return r;
    },
    [params.workspaceProjectId, params.onAssetGenerated],
  );

  const uploadRef = useCallback(
    async (id: string, file: File) => {
      const kind = classifyFile(file);
      if (kind === null) {
        showToast("Chỉ nhận file ảnh hoặc video (MP4/MOV/WebM).", "err");
        return;
      }
      patchNode(id, { reason: null, status: "queued" });
      try {
        const r = await uploadFile(file);
        patchNode(id, {
          fileUrl: r.url,
          fileName: file.name,
          mediaKind: kind,
          status: "succeeded",
          reason: null,
        });
      } catch (e) {
        patchNode(id, {
          status: "failed",
          reason: e instanceof Error ? e.message : "Upload thất bại",
        });
        showToast(`Upload ${kind === "video" ? "clip" : "ảnh"} tham chiếu thất bại.`, "err", id);
      }
    },
    [patchNode, showToast, uploadFile],
  );

  const addReferenceNode = useCallback(
    (url: string, fileName?: string, mediaKind: "image" | "video" = "image") => {
      const rect = viewportRef.current?.getBoundingClientRect();
      const v = viewRef.current;
      const w = rect?.width ?? 800;
      const h = rect?.height ?? 600;
      const gx = (w / 2 - v.x) / v.z;
      const gy = (h / 2 - v.y) / v.z;
      const offset = (Math.random() - 0.5) * 60;
      const node = newNode("ref", opts, gx - NODE_W / 2 + offset, gy - 60 + offset);
      node.fileName = fileName || url.split("/").pop() || "Ảnh tham chiếu";
      node.fileUrl = url;
      node.mediaKind = mediaKind;
      node.status = "succeeded";
      setGraph((g) => ({ ...g, nodes: [...g.nodes, node] }));
      showToast(`Đã thêm "${node.fileName}" vào Canvas`, "ok");
    },
    [opts, showToast],
  );

  const dropFiles = (e: React.DragEvent) => {
    e.preventDefault();
    setCanvasDrag(false);
    const { x: gx, y: gy } = clientToCanvas(
      viewportRef.current?.getBoundingClientRect(),
      viewRef.current,
      e.clientX,
      e.clientY,
    );

    const customAsset = e.dataTransfer.getData("application/flow-asset");
    if (customAsset) {
      try {
        const parsed = JSON.parse(customAsset);
        const kind = parsed.category === "video" ? "video" : "image";
        const node = newNode("ref", opts, gx - NODE_W / 2, gy - 40);
        node.fileName = parsed.name || (kind === "video" ? "Clip tham chiếu" : "Ảnh tham chiếu");
        node.fileUrl = parsed.url;
        node.mediaKind = kind;
        node.status = "succeeded";
        setGraph((g) => ({ ...g, nodes: [...g.nodes, node] }));
        showToast(`Đã thêm "${node.fileName}" vào Canvas`, "ok");
        return;
      } catch {
        /* fallback to files */
      }
    }

    // Files dragged straight from the OS file explorer. Images and clips both become `ref`
    // nodes; `mediaKind` is what later decides whether the node can be a clip reference.
    const files = Array.from(e.dataTransfer.files)
      .map((f) => ({ file: f, kind: classifyFile(f) }))
      .filter((x): x is { file: File; kind: "image" | "video" } => x.kind !== null);
    if (files.length === 0) {
      showToast("Chỉ nhận file ảnh hoặc video (MP4/MOV/WebM).", "err");
      return;
    }
    const created = files.map(({ file, kind }, i) => {
      const node = newNode("ref", opts, gx - NODE_W / 2 + i * 30, gy - 40 + i * 30);
      node.fileName = file.name;
      node.mediaKind = kind;
      return { node, file };
    });
    setGraph((g) => ({ ...g, nodes: [...g.nodes, ...created.map((c) => c.node)] }));
    for (const c of created) void uploadRef(c.node.id, c.file);
  };

  const nodesRef = useRef(nodes);
  nodesRef.current = nodes;
  const linkingRef = useRef(linking);
  linkingRef.current = linking;

  const connectNodes = useCallback(
    (allNodes: CanvasNode[], src: CanvasNode, dst: CanvasNode) => {
      const verdict = linkVerdict(allNodes, src, dst);
      if (verdict.kind === "reject") {
        showToast(verdict.reason, "err");
      } else if (verdict.kind === "clip-reference") {
        if (dst.videoReferenceSourceId === src.id) {
          showToast("Node này đã dùng clip đó làm tham chiếu.", "info");
        } else {
          patchNode(dst.id, {
            videoReferenceSourceId: src.id,
            // The clip decides the whole submit; a leftover handwritten title would be a
            // second, contradictory answer to the same question.
            videoReferenceTitle: null,
            status: "idle",
            reason: null,
          });
          showToast(`Đã nối clip tham chiếu "${src.fileName ?? src.id}" → node video.`, "ok");
        }
      } else {
        const currentSids = getNodeSourceIds(dst);
        if (verdict.multi) {
          if (currentSids.includes(src.id)) {
            showToast("Node này đã được nối làm ảnh tham chiếu.", "info");
          } else {
            const nextSids = [...currentSids, src.id];
            patchNode(dst.id, {
              sourceImageIds: nextSids,
              sourceImageId: nextSids[0],
              status: "idle",
              reason: null,
            });
            const typeLabel = dst.type === "image" ? "node ảnh" : "node video (thành phần)";
            showToast(`Đã nối thêm ảnh tham chiếu (${nextSids.length} ảnh) → ${typeLabel}.`, "ok");
          }
        } else {
          patchNode(dst.id, {
            sourceImageId: src.id,
            sourceImageIds: [src.id],
            status: "idle",
            reason: null,
          });
          const dstLabel = dst.type === "video" ? "node video" : "node frame cuối";
          showToast(`Đã nối → ${dstLabel}.`, "ok");
        }
      }
    },
    [patchNode, showToast],
  );

  const connectNodesRef = useRef(connectNodes);
  connectNodesRef.current = connectNodes;

  const beginLinkDrag = (n: CanvasNode, side: "in" | "out", e: React.PointerEvent) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    e.preventDefault();
    const anchor = nodeAnchor(n, side);
    setLinking({ id: n.id, kind: n.type, side, x: anchor.x, y: anchor.y, targetId: null });
  };

  const isLinking = linking !== null;
  useEffect(() => {
    if (!isLinking) return;

    const resolveTargetNode = (
      clientX: number,
      clientY: number,
      cx: number,
      cy: number,
      excludeId: string,
    ): CanvasNode | null => {
      const hit =
        typeof document !== "undefined"
          ? document.elementFromPoint(clientX, clientY)?.closest?.("[data-node-id]")
          : null;
      const domId = (hit as HTMLElement | null)?.dataset?.nodeId;
      if (domId && domId !== excludeId) {
        const found = nodesRef.current.find((x) => x.id === domId);
        if (found) return found;
      }
      return findTargetNodeAt(nodesRef.current, heightRef.current, cx, cy, excludeId);
    };

    const onMove = (e: PointerEvent) => {
      const cur = linkingRef.current;
      if (!cur) return;
      const { x: cx, y: cy } = clientToCanvas(
        viewportRef.current?.getBoundingClientRect(),
        viewRef.current,
        e.clientX,
        e.clientY,
      );
      const target = resolveTargetNode(e.clientX, e.clientY, cx, cy, cur.id);
      setLinking((prev) => (prev ? { ...prev, x: cx, y: cy, targetId: target?.id ?? null } : null));
    };

    const onUp = (e: PointerEvent) => {
      const cur = linkingRef.current;
      if (!cur) return;
      const { x: cx, y: cy } = clientToCanvas(
        viewportRef.current?.getBoundingClientRect(),
        viewRef.current,
        e.clientX,
        e.clientY,
      );
      const target =
        resolveTargetNode(e.clientX, e.clientY, cx, cy, cur.id) ??
        (cur.targetId ? nodesRef.current.find((x) => x.id === cur.targetId) ?? null : null);
      setLinking(null);
      if (target && target.id !== cur.id) {
        const first = nodesRef.current.find((x) => x.id === cur.id);
        if (first) {
          if (cur.side === "out") connectNodesRef.current(nodesRef.current, first, target);
          else connectNodesRef.current(nodesRef.current, target, first);
        }
      }
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, [isLinking, setLinking, viewportRef, viewRef, heightRef]);

  return {
    addNodeAt,
    addNode,
    removeNode,
    removeMany,
    uploadRef,
    addReferenceNode,
    dropFiles,
    beginLinkDrag,
  };
}
