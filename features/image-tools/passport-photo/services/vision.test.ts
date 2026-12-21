import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { MEDIAPIPE_VERSION } from "./vision";

describe("vision runtime path", () => {
  it("matches the installed MediaPipe version copied on install", () => {
    const pkg: unknown = JSON.parse(readFileSync("node_modules/@mediapipe/tasks-vision/package.json", "utf8"));
    expect(pkg).toMatchObject({ version: MEDIAPIPE_VERSION });
  });
});
