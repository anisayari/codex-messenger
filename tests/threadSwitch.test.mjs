import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

// Run the production handler with a local IPC stand-in. No Electron process
// or Codex session is opened by this test.
const main = (await readFile(new URL("../electron/main.js", import.meta.url), "utf8")).replace(/\r\n/g, "\n");
const loadStart = main.indexOf('ipcMain.handle("conversation:load-thread"');
const loadEnd = main.indexOf("\n});", loadStart);
const sendStart = main.indexOf("async function performConversationSend(");
const sendEnd = main.indexOf("\n}\n", sendStart);
assert.ok(loadStart >= 0 && loadEnd > loadStart && sendStart >= 0 && sendEnd > sendStart);

function fixture(failure) {
  const threadByContact = new Map([["project", "A"]]);
  const contactByThread = new Map([["A", "project"]]);
  const sent = [];
  const step = (phase, value) => {
    if (failure === phase) throw new Error(phase);
    return value;
  };
  let load;
  const context = vm.createContext({
    ipcMain: { handle: (_, handler) => { load = handler; } },
    threadByContact, contactByThread, codexHistoryPageSize: 50, activeTurnByThread: new Map(),
    revealThreadInTabs: async () => ({}), codexOptionsForContact: () => ({}),
    contactFor: id => ({ id, kind: "project" }),
    isDemoSeedThreadId: () => false,
    threadHistoryPageFromServer: async id => step("history", { messages: [id] }),
    ensureLoadedThread: async () => step("resume"),
    retargetChatWindow: () => step("window", {}),
    conversationBrowser: async () => step("list", { projects: [] }),
    normalizeConversationInputs: items => items, loadSettings: async () => ({}),
    ensureThread: async id => threadByContact.get(id),
    logDebug() {}, clearUnread() {}, sendToChat() {}, trackActiveTurn() {}, noteTurnActivity() {},
    codex: {
      getObservedCollaborationMode: () => null,
      startTurn: async id => { sent.push(id); return { turn: { id: "turn" } }; },
      steerTurn: async id => { sent.push(id); }
    }
  });
  vm.runInContext(main.slice(loadStart, loadEnd + 4) + "\n" + main.slice(sendStart, sendEnd + 3), context);
  return {
    contactByThread, sent,
    open: () => load({}, { contactId: "project", threadId: "B" }),
    send: () => context.performConversationSend("project", [{ type: "text", text: "test" }])
  };
}

for (const stage of ["history", "resume", "window", "list"]) {
  test("a failed thread switch keeps the previous send target after " + stage + " failure", async () => {
    const chat = fixture(stage);
    await assert.rejects(chat.open(), new RegExp(stage));
    assert.equal(chat.contactByThread.has("B"), false);
    assert.equal((await chat.send()).ok, true);
    assert.deepEqual(chat.sent, ["A"]);
  });
}

test("a successful thread switch publishes the new send target", async () => {
  const chat = fixture();
  assert.equal((await chat.open()).contact.threadId, "B");
  assert.equal(chat.contactByThread.get("B"), "project");
  assert.equal((await chat.send()).ok, true);
  assert.deepEqual(chat.sent, ["B"]);
});

test("an accepted turn stays acknowledged if refreshing the tab list fails", async () => {
  const chat = fixture("list");
  const started = await chat.send();
  assert.equal(started.ok, true);
  assert.equal((await chat.send()).steered, true);
  assert.deepEqual(chat.sent, ["A", "A"]);
});
