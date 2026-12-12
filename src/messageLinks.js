export function normalizeMarkdownHref(value) {
  const source = String(value ?? "").trim();
  return source.startsWith("<") && source.endsWith(">") ? source.slice(1, -1).trim() : source;
}

export function localFilePath(value) {
  let source = String(value ?? "");
  if (!source || /[\u0000-\u001f\u007f]/.test(source)) return "";
  if (/^file:/i.test(source)) {
    if (!/^file:\//i.test(source)) return "";
    try {
      const url = new URL(source);
      if (url.hostname && url.hostname !== "localhost") return "";
      source = decodeURIComponent(url.pathname);
      if (/[\u0000-\u001f\u007f]/.test(source)) return "";
      if (/^\/[a-z]:\//i.test(source)) source = source.slice(1);
    } catch {
      return "";
    }
  }
  if (!/^\/(?![\\/])/.test(source) && !/^[a-z]:[\\/]/i.test(source)) return "";
  return source;
}

export function localFilePathForHref(value) {
  return localFilePath(normalizeMarkdownHref(value)).replace(/:\d+(?::\d+)?$/, "");
}

export function localFileUrl(value) {
  const filePath = localFilePath(value);
  if (!filePath) return "";
  try {
    const windows = /^[a-z]:[\\/]/i.test(filePath);
    const normalized = windows ? filePath.replace(/\\/g, "/") : filePath;
    const encoded = encodeURI(normalized).replace(/[#?]/g, (character) => encodeURIComponent(character));
    return (windows ? "file:///" : "file://") + encoded;
  } catch {
    // Invalid UTF-16 in a conversation must not interrupt rendering.
    return "";
  }
}
