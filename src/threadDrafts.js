// Project contacts can display several threads in one window. The previous
// project-wide key is retained for new conversations and explicit recovery.
export function draftKey(contact, threadId = "") {
  const base = "codexMessenger.draft." + contact.id;
  return contact.kind === "project" && threadId ? base + ".thread." + threadId : base;
}

export function createDraftStore(storage = () => window.localStorage) {
  const memory = new Map();
  return {
    read(key) {
      if (memory.has(key)) return memory.get(key);
      try { return storage().getItem(key) || ""; } catch { return ""; }
    },
    write(key, text) {
      try {
        if (text) storage().setItem(key, text);
        else storage().removeItem(key);
        memory.delete(key);
        return true;
      } catch {
        // Keep typing and switching tabs even when browser storage is full.
        memory.set(key, text);
        return false;
      }
    }
  };
}
