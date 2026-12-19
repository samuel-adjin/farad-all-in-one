import { describe, expect, it } from "vitest";
import {
  commit,
  describeRedaction,
  EMPTY_HISTORY,
  hasMatch,
  pagesWithRedactions,
  rectsByPage,
  redo,
  removeRedaction,
  searchTerms,
  undo,
  updateBox,
  type Redaction,
} from "./redactions";

const rect = { x: 10, y: 20, width: 30, height: 12 };
const box: Redaction = { kind: "box", id: "b1", pageIndex: 0, rect };
const match = (id: string, pageIndex: number, term: string, matchCase = false): Redaction => ({
  kind: "match",
  id,
  pageIndex,
  rect: { ...rect, x: rect.x + pageIndex },
  term,
  options: { matchCase, wholeWord: false },
  text: term,
});

describe("history", () => {
  it("undoes and redoes", () => {
    const one = commit(EMPTY_HISTORY, [box]);
    const two = commit(one, []);
    expect(undo(two).present).toEqual([box]);
    expect(redo(undo(two)).present).toEqual([]);
    expect(undo(EMPTY_HISTORY)).toBe(EMPTY_HISTORY);
    expect(redo(two)).toBe(two);
  });

  it("drops redo after a new change", () => {
    const undone = undo(commit(EMPTY_HISTORY, [box]));
    expect(commit(undone, []).future).toEqual([]);
  });
});

describe("list operations", () => {
  const list = [box, match("m1", 1, "Jane"), match("m2", 1, "Jane"), match("m3", 2, "jane", true)];

  it("removes and updates", () => {
    expect(removeRedaction(list, "b1")).toHaveLength(3);
    const moved = updateBox(list, "b1", { ...rect, x: 99 });
    expect(moved[0]?.rect.x).toBe(99);
    // Matches can't be moved.
    expect(updateBox(list, "m1", { ...rect, x: 99 })[1]?.rect.x).toBe(11);
  });

  it("groups by page", () => {
    expect([...pagesWithRedactions(list)]).toEqual([0, 1, 2]);
    expect(rectsByPage(list).get(1)).toHaveLength(2);
  });

  it("lists distinct searches with their options", () => {
    expect(searchTerms(list)).toEqual([
      { term: "Jane", options: { matchCase: false, wholeWord: false } },
      { term: "jane", options: { matchCase: true, wholeWord: false } },
    ]);
  });

  it("detects a match that is already marked", () => {
    expect(hasMatch(list, 0, { ...rect, x: 10.2 })).toBe(true);
    expect(hasMatch(list, 0, { ...rect, x: 12 })).toBe(false);
    expect(hasMatch(list, 3, rect)).toBe(false);
  });

  it("describes redactions for screen readers", () => {
    expect(describeRedaction(box)).toBe("Box");
    expect(describeRedaction(match("m", 0, "Jane"))).toBe("“Jane”");
  });
});
