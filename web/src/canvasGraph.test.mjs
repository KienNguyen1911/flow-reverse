/**
 * Behaviour tests for the canvas graph rules that both the UI and the runner depend on.
 *
 * These cover the things a user can get wrong faster than anything else — deleting a
 * selection (a marquee + Del can take out a dozen nodes at once) and connecting a node as an
 * input — plus the persistence round-trip, because a link that survives editing but not a
 * reload is worse than no link at all.
 *
 * Run with:  cd web && npx tsc -p tsconfig.test.json && node --test src/canvasGraph.test.mjs
 */
import assert from "node:assert/strict";
import test from "node:test";

import {
  bezierCurve,
  findTargetNodeAt,
  nodeAnchor,
} from "../../.test-dist/components/canvas/geometry.js";
import {
  getNodeSourceIds,
  hasClipReference,
  isMultiRef,
  isVideoRef,
  linkVerdict,
  newNode,
  removeNodes,
  resolveVideoReference,
} from "../../.test-dist/components/canvas/graph.js";
import {
  canvasStateToGraph,
  graphToCanvasState,
} from "../../.test-dist/components/canvas/serialization.js";

// `newNode` needs the catalogue options; these tests only care about the shape it produces.
const node = (type, over = {}) => ({ ...newNode(type, null, 0, 0), ...over });
const clip = (id) => ({ ...node("ref", { id, fileUrl: `/api/uploads/${id}.mp4` }), mediaKind: "video" });
const graph = (nodes, groups = []) => ({ nodes, groups });
const view = { x: 0, y: 0, z: 1 };

// --------------------------------------------------------------------------- //
// Deleting a selection
// ---------------------------------------------------------------------------

test("removing several nodes drops all of them and keeps the rest", () => {
  const a = node("ref", { id: "a" });
  const b = node("image", { id: "b", sourceImageId: "a", sourceImageIds: ["a"] });
  const c = node("video", { id: "c" });
  const g = removeNodes(graph([a, b, c]), ["a", "b"]);
  assert.deepEqual(g.nodes.map((n) => n.id), ["c"]);
});

test("a deleted source leaves no dangling link behind", () => {
  const a = node("ref", { id: "a" });
  const b = node("image", { id: "b", sourceImageId: "a", sourceImageIds: ["a"] });
  const g = removeNodes(graph([a, b]), ["a"]);
  const keep = g.nodes.find((n) => n.id === "b");
  assert.equal(keep.sourceImageId, null, "a link to a removed node would resolve to nothing");
  assert.deepEqual(keep.sourceImageIds, []);
});

test("a multi-source node keeps the links whose sources survived", () => {
  const a = node("ref", { id: "a" });
  const b = node("ref", { id: "b" });
  const c = node("image", { id: "c", sourceImageId: "a", sourceImageIds: ["a", "b"] });
  const g = removeNodes(graph([a, b, c]), ["a"]);
  const keep = g.nodes.find((n) => n.id === "c");
  assert.deepEqual(keep.sourceImageIds, ["b"]);
  assert.equal(keep.sourceImageId, "b", "the primary source falls to the first survivor");
});

test("the \"Kết thúc\" slot is unset when its source is deleted", () => {
  const frame = node("ref", { id: "frame" });
  const vid = node("video", { id: "v", videoLastFrameSourceId: "frame" });
  const g = removeNodes(graph([frame, vid]), ["frame"]);
  assert.equal(g.nodes[0].videoLastFrameSourceId, null);
});

test("the clip-reference slot is unset when its clip is deleted", () => {
  const clip = node("ref", { id: "clip", mediaKind: "video" });
  const vid = node("video", { id: "v", videoReferenceSourceId: "clip" });
  const g = removeNodes(graph([clip, vid]), ["clip"]);
  assert.equal(g.nodes[0].videoReferenceSourceId, null);
});

test("groups lose deleted members and dissolve when emptied", () => {
  const a = node("ref", { id: "a" });
  const b = node("ref", { id: "b" });
  const c = node("ref", { id: "c" });
  const g = removeNodes(
    graph(
      [a, b, c],
      [
        { id: "g1", name: "one", nodeIds: ["a", "b"] },
        { id: "g2", name: "two", nodeIds: ["c"] },
      ],
    ),
    ["b", "c"],
  );
  assert.deepEqual(
    g.groups.map((gr) => [gr.id, gr.nodeIds]),
    [["g1", ["a"]]],
    "a group keeps its survivors; an emptied group is gone, not an empty frame",
  );
});

test("removing nothing returns the same graph, so no needless save is triggered", () => {
  const g = graph([node("ref", { id: "a" })]);
  assert.equal(removeNodes(g, []), g);
});

test("a link to a node outside the graph is left alone", () => {
  // A stale id is not the deleter's business: rewriting it would hide the stale data.
  const b = node("image", { id: "b", sourceImageId: "ghost", sourceImageIds: ["ghost"] });
  const g = removeNodes(graph([b]), ["unrelated"]);
  assert.equal(g.nodes[0].sourceImageId, "ghost");
});

// --------------------------------------------------------------------------- //
// Connecting nodes
// --------------------------------------------------------------------------- //

test("a clip can only become a video node's clip reference", () => {
  const clip = { ...node("ref", { id: "clip" }), mediaKind: "video" };
  const vid = node("video", { id: "v", videoSubMode: "ingredients" });
  assert.deepEqual(linkVerdict([clip, vid], clip, vid), { kind: "clip-reference" });
});

test("a clip is rejected outside \"Thành phần\", where the chip does not exist", () => {
  const clip = { ...node("ref", { id: "clip" }), mediaKind: "video" };
  const frames = node("video", { id: "v", videoSubMode: "frames" });
  const verdict = linkVerdict([clip, frames], clip, frames);
  assert.equal(verdict.kind, "reject");
  assert.match(verdict.reason, /Thành phần/);
});

test("a clip is never an image ingredient", () => {
  const clip = { ...node("ref", { id: "clip" }), mediaKind: "video" };
  const img = node("image", { id: "i" });
  assert.equal(linkVerdict([clip, img], clip, img).kind, "reject");
});

test("an image is still a plain ingredient everywhere it was before", () => {
  const img = node("ref", { id: "img" });
  assert.deepEqual(linkVerdict([img, node("image", { id: "i" })], img, node("image", { id: "i" })), {
    kind: "sources",
    multi: true,
  });
  const vid = node("video", { id: "v", videoSubMode: "ingredients" });
  assert.deepEqual(linkVerdict([img, vid], img, vid), { kind: "sources", multi: true });
  const frames = node("video", { id: "f", videoSubMode: "frames" });
  assert.deepEqual(linkVerdict([img, frames], img, frames), { kind: "sources", multi: false });
});

test("a ref node still accepts no input, and a loop is still refused", () => {
  const a = node("image", { id: "a" });
  const b = node("ref", { id: "b" });
  assert.equal(linkVerdict([a, b], a, b).kind, "reject");

  const parent = node("image", { id: "p" });
  const child = node("image", { id: "c", sourceImageId: "p", sourceImageIds: ["p"] });
  const cycle = linkVerdict([parent, child], child, parent);
  assert.equal(cycle.kind, "reject");
  assert.match(cycle.reason, /vòng lặp/);
});

// --------------------------------------------------------------------------- //
// Which clip a video node actually submits
// --------------------------------------------------------------------------- //

test("a connected clip node is the reference, not the handwritten title", () => {
  const clip = { ...node("ref", { id: "clip" }), mediaKind: "video" };
  const vid = node("video", {
    id: "v",
    videoReferenceSourceId: "clip",
    videoReferenceTitle: "some other clip",
  });
  const res = resolveVideoReference([clip, vid], vid);
  assert.equal(res.source, "node");
  assert.equal(res.node.id, "clip", "the node is what the canvas shows, so it must win");
});

test("a dangling clip id falls back to the title instead of submitting nothing", () => {
  const vid = node("video", { id: "v", videoReferenceSourceId: "gone", videoReferenceTitle: "  Clip A  " });
  assert.deepEqual(resolveVideoReference([vid], vid), { source: "title", title: "Clip A" });
});

test("no clip at all resolves to null", () => {
  const vid = node("video", { id: "v", videoReferenceSourceId: "x", videoReferenceTitle: "   " });
  assert.equal(resolveVideoReference([vid], vid), null);
});

test("only a ref node holding a clip can be a clip reference", () => {
  assert.equal(isVideoRef({ ...node("ref", { id: "a" }), mediaKind: "video" }), true);
  assert.equal(isVideoRef(node("ref", { id: "a" })), false, "older refs are images");
  assert.equal(isVideoRef(node("video", { id: "v" })), false, "a video NODE is not a clip reference");
});

// --------------------------------------------------------------------------- //
// Several reference images — the field a node READS must match what it accepts
// --------------------------------------------------------------------------- //

test("a video node in 'Thành phần' reads every reference image it holds", () => {
  // The regression this pins: `getNodeSourceIds` only consulted `sourceImageIds` for image
  // nodes, so a video node with N ingredients reported 1. The drawer listed them all while the
  // card, the edges and the run saw a single image, which is exactly the wrong picture the user
  // was looking at.
  const vid = node("video", {
    id: "v",
    videoSubMode: "ingredients",
    sourceImageId: "a",
    sourceImageIds: ["a", "b", "c"],
  });
  assert.deepEqual(getNodeSourceIds(vid), ["a", "b", "c"]);
});

test("a video node in 'Khung hình' still reads its single frame slot", () => {
  const vid = node("video", {
    id: "v",
    videoSubMode: "frames",
    sourceImageId: "a",
    sourceImageIds: ["a", "b"],
  });
  assert.deepEqual(getNodeSourceIds(vid), ["a"], "the frame slot is one frame, not a list");
});

test("which nodes take several references is one rule, shared with the UI", () => {
  assert.equal(isMultiRef(node("image", { id: "i" })), true);
  assert.equal(isMultiRef(node("video", { id: "v", videoSubMode: "ingredients" })), true);
  assert.equal(isMultiRef(node("video", { id: "v", videoSubMode: "frames" })), false);
  assert.equal(isMultiRef(node("last_frame", { id: "l" })), false);
});

test("a clip reference counts as a clip reference however it is named", () => {
  assert.equal(hasClipReference(node("video", { id: "v", videoReferenceSourceId: "clip" })), true);
  assert.equal(hasClipReference(node("video", { id: "v", videoReferenceTitle: "Clip A" })), true);
  assert.equal(hasClipReference(node("video", { id: "v", videoReferenceTitle: "   " })), false);
  assert.equal(hasClipReference(node("image", { id: "i" })), false);
});

// --------------------------------------------------------------------------- //
// Persistence: a link that a reload forgets is worse than no link
// --------------------------------------------------------------------------- //

test("a clip reference is saved as an edge, not silently dropped", () => {
  const c = clip("clip");
  const vid = node("video", { id: "v", videoSubMode: "ingredients", videoReferenceSourceId: "clip" });
  const state = graphToCanvasState([c, vid], [], view);
  assert.deepEqual(state.edges.map((e) => [e.source, e.target]), [["clip", "v"]]);
});

test("a reload restores the clip reference from the edge", () => {
  const c = clip("clip");
  // `videoReferenceSourceId` is set here because it is what writes the edge in the first place;
  // the assertions below are about the edge surviving the trip, not about inventing a link.
  const vid = node("video", { id: "v", videoSubMode: "ingredients", videoReferenceSourceId: "clip" });
  const state = graphToCanvasState([c, vid], [], view);
  assert.deepEqual(state.edges.map((e) => [e.source, e.target]), [["clip", "v"]]);
  const restored = canvasStateToGraph(state).graph.nodes.find((n) => n.id === "v");
  assert.equal(restored.videoReferenceSourceId, "clip");
  assert.equal(restored.sourceImageId, null, "a clip must not land in the image-source slot");
});

test("an edge alone is enough to restore the clip link", () => {
  // The node field survives the round-trip, but the edge matters when a state was written by
  // something that only knew about edges (a hand-edited file, an older client).
  const c = clip("clip");
  const vid = node("video", { id: "v", videoSubMode: "ingredients" });
  const state = graphToCanvasState([c, vid], [], view);
  state.edges = [{ id: "e_clip__v", source: "clip", target: "v" }];
  const restored = canvasStateToGraph(state).graph.nodes.find((n) => n.id === "v");
  assert.equal(restored.videoReferenceSourceId, "clip");
  assert.equal(restored.sourceImageId, null);
});

test("a reload keeps the media kind, so the node is still a clip afterwards", () => {
  const c = clip("clip");
  const back = canvasStateToGraph(graphToCanvasState([c], [], view));
  assert.equal(back.graph.nodes[0].mediaKind, "video");
  assert.equal(isVideoRef(back.graph.nodes[0]), true);
});

test("a clip edge never becomes an image ingredient on reload", () => {
  // Defensive: an older/hand-written state may list a clip edge to an image node.
  const c = clip("clip");
  const img = node("image", { id: "i" });
  const state = graphToCanvasState([c, img], [], view);
  const back = canvasStateToGraph(state);
  const restored = back.graph.nodes.find((n) => n.id === "i");
  assert.equal(restored.sourceImageId, null);
  assert.deepEqual(restored.sourceImageIds, undefined);
});

// --------------------------------------------------------------------------- //
// Drag-to-connect geometry helpers
// --------------------------------------------------------------------------- //

test("nodeAnchor returns exact out (right) and in (left) dot coordinates", () => {
  const n = node("image", { id: "n1", x: 100, y: 50 });
  assert.deepEqual(nodeAnchor(n, "in"), { x: 100, y: 72 });
  assert.deepEqual(nodeAnchor(n, "out"), { x: 380, y: 72 });
  assert.match(bezierCurve(380, 72, 500, 120), /^M 380 72 C /);
});

test("findTargetNodeAt matches card body or dot area and excludes the origin node", () => {
  const a = node("ref", { id: "a", x: 0, y: 0 });
  const b = node("image", { id: "b", x: 400, y: 100 });
  const heights = { a: 180, b: 240 };

  // Dropping inside B's card body
  assert.equal(findTargetNodeAt([a, b], heights, 450, 180, "a")?.id, "b");
  // Dropping on B's input dot overhang (left of card edge)
  assert.equal(findTargetNodeAt([a, b], heights, 390, 122, "a")?.id, "b");
  // Dropping on A itself is ignored when A is the origin
  assert.equal(findTargetNodeAt([a, b], heights, 100, 80, "a"), null);
});

test("findTargetNodeAt returns null when dropping on empty canvas space", () => {
  const a = node("ref", { id: "a", x: 0, y: 0 });
  const b = node("image", { id: "b", x: 400, y: 100 });
  assert.equal(findTargetNodeAt([a, b], {}, 320, 150, "a"), null);
});
