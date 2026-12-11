import type { NodeMediaOptions } from "../../types";
import type { CanvasNode, Graph, NodeType } from "./types";

// Pure queries over the node graph: who feeds whom, what a node resolves its
// upstream media to, and whether a new link would form a loop.

//: Duration a new video node starts at when the catalog is not loaded yet. Once the card
//: mounts it adopts the selected model's own `durations_s`, so this only covers the first
//: render. Matches the backend default `VIDEO_DURATION_S` in `src/Workflows/media_options.py`.
const DEFAULT_VIDEO_DURATION_S = 8;

export type SourceResult =
  | { ok: true; url: string | null; urls: string[] }
  | { ok: false; reason: string };

export function getNodeSourceIds(n: CanvasNode): string[] {
  // Which nodes accept MORE than one input is a property of the node, not of the field that
  // happens to hold the list: an image node always takes several reference images, and a
  // video node takes several only in "Thành phần" (its `frames` slot is a single frame).
  // Reading `sourceImageIds` only for image nodes silently dropped every extra reference of a
  // video node: the drawer listed them, while the card, the edges and the run saw just one.
  if (n.type === "image" || isMultiRef(n)) {
    if (Array.isArray(n.sourceImageIds) && n.sourceImageIds.length > 0) {
      return n.sourceImageIds;
    }
    if (n.sourceImageId) {
      return [n.sourceImageId];
    }
    return [];
  }
  return n.sourceImageId ? [n.sourceImageId] : [];
}

/** True for a `ref` node that holds a clip; every earlier ref node is an image. */
export function isVideoRef(n: CanvasNode): boolean {
  return n.type === "ref" && n.mediaKind === "video";
}

/** Node types that take a LIST of reference images rather than one input slot. */
export function isMultiRef(n: CanvasNode): boolean {
  return n.type === "image" || (n.type === "video" && (n.videoSubMode ?? "frames") === "ingredients");
}

/**
 * The clip a video node will mount as its video reference, or `null`.
 *
 * Two ways to name the same thing, and the connected node always wins: it is the one the
 * user can see on the canvas, so silently submitting a different clip would be a bug the
 * screen cannot explain.
 *
 * * `videoReferenceSourceId` — a `ref` node holding an uploaded clip. The bridge uploads the
 *   file into the Flow project, which is the only way to reach `jIps6` from a local file.
 * * `videoReferenceTitle` — the title of a clip **already in the project**, matched in the
 *   picker. Typed by hand, so it cannot point at a file this app owns.
 */
export function resolveVideoReference(
  nodes: CanvasNode[],
  n: CanvasNode,
): { source: "node"; node: CanvasNode } | { source: "title"; title: string } | null {
  if (n.type !== "video") return null;
  const linked = n.videoReferenceSourceId
    ? nodes.find((x) => x.id === n.videoReferenceSourceId)
    : undefined;
  if (linked && isVideoRef(linked)) return { source: "node", node: linked };
  const title = (n.videoReferenceTitle ?? "").trim();
  return title ? { source: "title", title } : null;
}

/** Resolve the upstream media a node should use as reference(s) / start frame / extraction source. */
export function resolveSource(nodes: CanvasNode[], n: CanvasNode, dry: boolean): SourceResult {
  const sids = getNodeSourceIds(n);
  if (sids.length === 0) {
    if (n.type === "last_frame") return { ok: false, reason: "Chưa chọn node video nguồn." };
    return { ok: true, url: null, urls: [] };
  }

  const urls: string[] = [];
  for (const sid of sids) {
    const src = nodes.find((x) => x.id === sid);
    if (!src) continue;

    if (n.type === "last_frame") {
      if (src.type !== "video") return { ok: false, reason: "Nguồn của Frame Cuối phải là node Video." };
      if (dry) return { ok: true, url: null, urls: [] };
      if (src.status === "succeeded" && src.videoUrl) return { ok: true, url: src.videoUrl, urls: [src.videoUrl] };
      return { ok: false, reason: "Node video nguồn chưa có video kết quả — hãy chạy video nguồn trước." };
    }

    if (src.type === "ref") {
      // A clip is not an image ingredient: it takes the whole `jIps6` path and would make
      // the request carry an .mp4 where Flow expects an image chip.
      if (isVideoRef(src)) continue;
      if (!src.fileUrl) return { ok: false, reason: `Node ảnh tham chiếu "${src.fileName ?? src.id}" chưa upload ảnh.` };
      urls.push(src.fileUrl);
      continue;
    }

    if (src.type === "last_frame") {
      if (dry) continue;
      if (src.status === "succeeded" && src.fileUrl) {
        urls.push(src.fileUrl);
        continue;
      }
      return { ok: false, reason: "Node Frame Cuối chưa chạy xong — hãy trích xuất frame trước." };
    }

    if (src.type === "image") {
      if (src.status === "succeeded" && src.fileUrl) {
        urls.push(src.fileUrl);
        continue;
      }
      if (dry) continue;
      return { ok: false, reason: `Node ảnh nguồn "${src.prompt ? src.prompt.slice(0, 20) + "…" : src.id}" chưa có kết quả — hãy chạy trước.` };
    }
  }

  return { ok: true, url: urls[0] ?? null, urls };
}

/** Check if there is any directed dependency path from fromId to toId (cycle detection). */
function hasPath(nodes: CanvasNode[], fromId: string, toId: string, visited = new Set<string>()): boolean {
  if (fromId === toId) return true;
  if (visited.has(fromId)) return false;
  visited.add(fromId);
  const fromNode = nodes.find((x) => x.id === fromId);
  if (!fromNode) return false;
  const sids = getNodeSourceIds(fromNode);
  for (const sid of sids) {
    if (hasPath(nodes, sid, toId, visited)) return true;
  }
  return false;
}

/** True if `candidate` is `id` itself or sits downstream of it (linking would form a loop). */
export function isDownstream(nodes: CanvasNode[], id: string, candidate: string): boolean {
  return hasPath(nodes, candidate, id);
}

/** Number of hops from the root of n's input chain (ref/unlinked = 0). Cycle-safe. */
export function chainDepth(nodes: CanvasNode[], n: CanvasNode, seen = new Set<string>()): number {
  if (seen.has(n.id)) return 0;
  seen.add(n.id);
  const sids = getNodeSourceIds(n);
  if (sids.length === 0) return 0;
  let maxD = 0;
  for (const sid of sids) {
    const parent = nodes.find((x) => x.id === sid);
    if (parent) {
      maxD = Math.max(maxD, 1 + chainDepth(nodes, parent, new Set(seen)));
    }
  }
  return maxD;
}

export function isVideoContinuation(nodes: CanvasNode[], n: CanvasNode): boolean {
  if (n.type !== "video" || !n.sourceImageId) return false;
  const parent = nodes.find((x) => x.id === n.sourceImageId);
  return parent?.type === "last_frame" || parent?.type === "video";
}

/**
 * True when this video node carries a clip reference — either a connected clip node or a
 * handwritten project title. Both make Flow fire `jIps6`, so both take the length from the
 * clip and ignore the duration slider.
 */
export function hasClipReference(n: CanvasNode): boolean {
  return (
    n.type === "video" &&
    (!!n.videoReferenceSourceId || !!(n.videoReferenceTitle ?? "").trim())
  );
}

/** How a link from `src` to `dst` should be applied, or why it cannot be. */
export type LinkVerdict =
  | { kind: "reject"; reason: string }
  | { kind: "clip-reference" }
  | { kind: "sources"; multi: boolean };

/**
 * Decide what connecting `src` to `dst` means.
 *
 * One rule set for both the dot-linking flow and the "Nguồn" selectors, because the same
 * connection means different things depending on node types and the video sub-mode:
 *
 * * a **clip** (`ref` + `mediaKind: "video"`) can only be a video node's clip reference, and
 *   only in "Thành phần" — the one place Flow accepts a video chip (`jIps6`).
 * * a clip may never be an image ingredient, a starting frame, or a last frame.
 * * image nodes accept several ingredients; the frame slots take exactly one.
 */
export function linkVerdict(nodes: CanvasNode[], src: CanvasNode, dst: CanvasNode): LinkVerdict {
  if (src.id === dst.id) return { kind: "reject", reason: "Không thể nối node với chính nó." };
  if (dst.type === "ref") {
    return { kind: "reject", reason: "Node tham chiếu không nhận đầu vào." };
  }
  if (isDownstream(nodes, dst.id, src.id)) {
    return { kind: "reject", reason: "Không thể nối vòng lặp." };
  }

  const clip = isVideoRef(src);

  if (dst.type === "last_frame") {
    if (src.type !== "video") {
      return { kind: "reject", reason: "Node Frame Cuối chỉ nhận đầu vào từ node Video." };
    }
    return { kind: "sources", multi: false };
  }

  if (dst.type === "video") {
    const sub = dst.videoSubMode ?? "frames";
    if (clip) {
      if (sub !== "ingredients") {
        return {
          kind: "reject",
          reason:
            "Clip tham chiếu chỉ gắn được ở chế độ 'Thành phần' — đổi sub-mode của node Video trước.",
        };
      }
      return { kind: "clip-reference" };
    }
    if (src.type === "video") {
      return {
        kind: "reject",
        reason: "Node Video chỉ nối ra node Frame Cuối (để lấy khung nối tiếp).",
      };
    }
    return { kind: "sources", multi: isMultiRef(dst) };
  }

  // image node
  if (clip) {
    return { kind: "reject", reason: "Node Ảnh chỉ nhận ảnh tham chiếu, không nhận clip." };
  }
  return { kind: "sources", multi: true };
}

let seq = Date.now() % 100000;
export const nextId = (type: string) => `${type}_${(seq++).toString(36)}`;

/**
 * Remove `ids` from the graph in one pass.
 *
 * Deleting one node used to be a special case; deleting several (marquee + Del) has to unlink
 * three different places a node id can be stored, and doing that per-node in a loop would leave
 * links pointing at nodes that are already gone. So the whole operation is one pure function
 * over the graph, and the fields it has to rewrite are listed once:
 *
 * * `sourceImageId` / `sourceImageIds` — image ingredients and the "Bắt đầu" frame slot.
 * * `videoLastFrameSourceId` — the "Kết thúc" slot.
 * * `videoReferenceSourceId` — the clip reference.
 *
 * Groups lose the removed members and dissolve when they end up empty.
 */
export function removeNodes(graph: Graph, ids: Iterable<string>): Graph {
  const gone = new Set(ids);
  if (gone.size === 0) return graph;

  const nodes = graph.nodes
    .filter((n) => !gone.has(n.id))
    .map((n) => {
      const before = getNodeSourceIds(n);
      const sids = before.filter((sid) => !gone.has(sid));
      const patch: Partial<CanvasNode> = {};
      if (sids.length !== before.length) {
        patch.sourceImageIds = sids;
        patch.sourceImageId = sids[0] ?? null;
      }
      if (n.videoLastFrameSourceId && gone.has(n.videoLastFrameSourceId)) {
        patch.videoLastFrameSourceId = null;
      }
      if (n.videoReferenceSourceId && gone.has(n.videoReferenceSourceId)) {
        patch.videoReferenceSourceId = null;
      }
      return Object.keys(patch).length > 0 ? { ...n, ...patch } : n;
    });

  return {
    nodes,
    groups: graph.groups
      .map((gr) => ({ ...gr, nodeIds: gr.nodeIds.filter((nid) => !gone.has(nid)) }))
      .filter((gr) => gr.nodeIds.length > 0),
  };
}

export function newNode(type: NodeType, opts: NodeMediaOptions | null, x: number, y: number): CanvasNode {
  const base: CanvasNode = {
    id: nextId(type),
    type,
    x,
    y,
    prompt: "",
    aspectRatio: opts?.image.default_aspect_ratio ?? "16:9",
    seed: null,
    sourceImageId: null,
    sourceImageIds: [],
    videoRatio: opts?.video.default_aspect_ratio ?? "9:16",
    resolution: "1080p",
    imageAspectRatio: "16:9",
    imageModel: opts?.image.default_model ?? "nano_banana_2_1",
    imageCount: opts?.image.default_count ?? 1,
    videoModel: opts?.video.default_model ?? "omni_1_2_flash",
    videoSubMode: opts?.video.default_sub_mode ?? "frames",
    videoCount: opts?.video.default_count ?? 1,
    // Preferred length when creating a node. The model's own `durations_s` wins once the
    // card mounts and the catalog is loaded; this is only the pre-fetch fallback.
    videoDurationS: DEFAULT_VIDEO_DURATION_S,
    videoLastFrameSourceId: null,
    videoReferenceTitle: null,
    videoReferenceSourceId: null,
    agentMode: false,
    autoImagePrompt: "",
    removeWatermark: true,
    jobId: null,
    status: "idle",
    isItem: false,
  };
  return base;
}
