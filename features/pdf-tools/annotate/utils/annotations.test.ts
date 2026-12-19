import { describe, expect, it } from "vitest";
import {
  commit,
  describeAnnotation,
  EMPTY_HISTORY,
  hexToRgb,
  pagesWithAnnotations,
  redo,
  removeAnnotation,
  undo,
  updateNote,
  type Annotation,
} from "./annotations";

const note: Annotation = { kind: "note", id: "c1", pageIndex: 0, point: { x: 1, y: 2 }, text: "Check this", color: "#ffd400" };
const ink: Annotation = { kind: "ink", id: "d1", pageIndex: 2, strokes: [[{ x: 0, y: 0 }]], color: "#000000", width: 2 };

describe("history", () => {
  it("undoes and redoes, and a new change clears redo", () => {
    let history = commit(EMPTY_HISTORY, [note]);
    history = commit(history, [note, ink]);
    history = undo(history);
    expect(history.present).toEqual([note]);
    history = redo(history);
    expect(history.present).toEqual([note, ink]);
    history = commit(undo(history), []);
    expect(history.future).toEqual([]);
    expect(undo(EMPTY_HISTORY)).toBe(EMPTY_HISTORY);
    expect(redo(EMPTY_HISTORY)).toBe(EMPTY_HISTORY);
  });
});

describe("list helpers", () => {
  it("updates only notes and removes by id", () => {
    expect(updateNote([note, ink], "c1", { text: "Done" })[0]).toMatchObject({ text: "Done" });
    expect(updateNote([ink], "d1", { text: "x" })).toEqual([ink]);
    expect(removeAnnotation([note, ink], "c1")).toEqual([ink]);
  });

  it("lists annotated pages", () => {
    expect([...pagesWithAnnotations([note, ink])]).toEqual([0, 2]);
  });

  it("describes annotations for screen readers", () => {
    expect(describeAnnotation(note)).toBe("Comment: “Check this”");
    expect(describeAnnotation(ink)).toBe("Drawing");
    expect(describeAnnotation({ ...note, text: " " })).toBe("Comment");
  });
});

describe("hexToRgb", () => {
  it("parses colours and falls back to black", () => {
    expect(hexToRgb("#ff0000")).toEqual([1, 0, 0]);
    expect(hexToRgb("red")).toEqual([0, 0, 0]);
  });
});
