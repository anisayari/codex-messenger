import test from "node:test";
import assert from "node:assert/strict";
import { createDraftStore, draftKey } from "../src/threadDrafts.js";

const project = { kind: "project", id: "project:one" };
const first = draftKey(project, "A");
const second = draftKey(project, "B");

test("project threads do not inherit another draft or overwrite legacy text", () => {
  const base = draftKey(project);
  const local = new Map([[base, "earlier draft"]]);
  const storage = () => ({
    getItem: key => local.get(key), setItem: (key, value) => local.set(key, value), removeItem: key => local.delete(key)
  });
  const app = createDraftStore(storage);
  assert.equal(app.read(first), "");
  app.write(first, "one");
  app.write(second, "two");
  app.write(second, "");
  const reloaded = createDraftStore(storage);
  assert.equal(reloaded.read(first), "one");
  assert.equal(reloaded.read(second), "");
  assert.equal(reloaded.read(base), "earlier draft");
  assert.equal(draftKey({ kind: "thread", id: "thread:A" }, "A"), "codexMessenger.draft.thread:A");
});

test("in-memory fallback keeps each draft and supports clearing when storage is denied", () => {
  const app = createDraftStore(() => { throw new Error("storage unavailable"); });
  assert.equal(app.read(first), "");
  assert.equal(app.write(first, "one"), false);
  app.write(second, "two");
  assert.equal(app.read(first), "one");
  app.write(first, "");
  assert.equal(app.read(first), "");
  assert.equal(app.read(second), "two");
});
