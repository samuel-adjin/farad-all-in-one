import { describe, expect, it } from "vitest";
import {
  commit,
  EMPTY_HISTORY,
  fitContain,
  fitUpright,
  pagesWithEdits,
  putTargetEdit,
  putTextEdit,
  redo,
  removeEdit,
  scaleRect,
  textAddBaseline,
  updateTextAdd,
  textEditFor,
  undo,
  updateAddedRect,
  type Edit,
  type TextEdit,
} from "./edits";

const rect = { x: 0, y: 0, width: 10, height: 10 };
const text = (id: string, runId: string, value: string): TextEdit => ({
  kind: "text",
  id,
  pageIndex: 0,
  runId,
  original: "Old",
  text: value,
  baseline: { x: 0, y: 0 },
  fontSize: 12,
  font: "Helvetica",
  color: "#000000",
  cover: rect,
  coverColor: "#ffffff",
});

describe("history", () => {
  it("undoes and redoes, and a new change clears redo", () => {
    let history = commit(EMPTY_HISTORY, [text("a", "r1", "One")]);
    history = commit(history, [...history.present, text("b", "r2", "Two")]);
    history = undo(history);
    expect(history.present.map((e) => e.id)).toEqual(["a"]);
    history = redo(history);
    expect(history.present.map((e) => e.id)).toEqual(["a", "b"]);
    history = undo(undo(history));
    expect(history.present).toEqual([]);
    expect(undo(history)).toBe(history);
    history = commit(history, [text("c", "r3", "Three")]);
    expect(history.future).toEqual([]);
    expect(redo(history)).toBe(history);
  });
});

describe("edit reducers", () => {
  it("keeps one edit per text run and per image", () => {
    let edits: Edit[] = putTextEdit([], text("a", "r1", "One"));
    edits = putTextEdit(edits, text("a2", "r1", "Uno"));
    expect(edits).toHaveLength(1);
    expect(textEditFor(edits, "r1")?.text).toBe("Uno");

    edits = putTargetEdit(edits, { kind: "image-remove", id: "x", pageIndex: 1, targetId: "i1", rect, coverColor: "#fff" });
    edits = putTargetEdit(edits, { kind: "image-replace", id: "y", pageIndex: 1, targetId: "i1", assetId: "a", rect, coverColor: "#fff" });
    expect(edits.map((e) => e.kind)).toEqual(["text", "image-replace"]);
    expect([...pagesWithEdits(edits)]).toEqual([0, 1]);
    expect(removeEdit(edits, "y")).toHaveLength(1);
  });

  it("moves only added images", () => {
    const moved = { x: 5, y: 5, width: 10, height: 10 };
    const edits = updateAddedRect([{ kind: "image-add", id: "n", pageIndex: 0, assetId: "a", rect }, text("t", "r", "x")], "n", moved);
    expect(edits[0]).toMatchObject({ rect: moved });
    expect(updateAddedRect(edits, "t", rect)[1]).toBe(edits[1]);
  });
});

describe("geometry helpers", () => {
  it("fits an image inside a box, centred", () => {
    expect(fitContain({ x: 0, y: 0, width: 100, height: 100 }, 200, 100)).toEqual({ x: 0, y: 25, width: 100, height: 50 });
    expect(fitUpright({ x: 0, y: 0, width: 100, height: 100 }, 200, 100, 90)).toEqual({ x: 25, y: 0, width: 50, height: 100 });
  });
  it("scales about the centre", () => {
    expect(scaleRect({ x: 10, y: 10, width: 20, height: 10 }, 2)).toEqual({ x: 0, y: 5, width: 40, height: 20 });
  });
});

describe("added text", () => {
  const added: Edit = {
    kind: "text-add",
    id: "n1",
    pageIndex: 0,
    text: "Hello",
    origin: { x: 10, y: 100 },
    fontSize: 20,
    font: "Helvetica",
    color: "#000000",
  };

  it("updates only the matching added text, and undo brings back the old version", () => {
    const image: Edit = { kind: "image-add", id: "i1", pageIndex: 0, assetId: "a", rect: { x: 0, y: 0, width: 1, height: 1 } };
    const start = commit(EMPTY_HISTORY, [added, image]);
    const changed = updateTextAdd(start.present, "n1", { text: "Bye", origin: { x: 5, y: 5 } });
    expect(changed[0]).toMatchObject({ text: "Bye", origin: { x: 5, y: 5 }, fontSize: 20 });
    expect(changed[1]).toBe(image);
    expect(updateTextAdd(changed, "i1", { text: "x" })[1]).toBe(image);
    expect(undo(commit(start, changed)).present[0]).toMatchObject({ text: "Hello" });
    expect(removeEdit(changed, "n1")).toEqual([image]);
    expect(pagesWithEdits(changed)).toEqual(new Set([0]));
  });

  it("starts drawing on the first line's baseline", () => {
    expect(textAddBaseline({ origin: { x: 10, y: 100 }, fontSize: 20 })).toEqual({ x: 10, y: 82 });
  });
});
