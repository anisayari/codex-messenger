import test from "node:test";
import assert from "node:assert/strict";
import { localFilePath, localFilePathForHref, localFileUrl, normalizeMarkdownHref } from "../src/messageLinks.js";

test("Codex paths with spaces and source positions open the real local file", () => {
  assert.equal(normalizeMarkdownHref(" < /tmp/rapport avec espaces.txt:12:4 > "), "/tmp/rapport avec espaces.txt:12:4");
  assert.equal(localFilePathForHref("</tmp/rapport avec espaces.txt:12>"), "/tmp/rapport avec espaces.txt");
  assert.equal(localFilePathForHref("file:///tmp/rapport%20avec%20espaces.txt"), "/tmp/rapport avec espaces.txt");
  assert.equal(localFilePathForHref("file:///C:/Users/Anis/rapport.txt:12:4"), "C:/Users/Anis/rapport.txt");
});

test("remote hosts, dangerous schemes, malformed URLs and encoded control characters are not local files", () => {
  for (const href of ["https://example.invalid/file", "javascript:alert(1)", "file://remote.invalid/share/file", "//remote.invalid/file", "file:///tmp/%00report.txt", "file:///tmp/%0Areport.txt", "file:///tmp/%ZZ", "relative/report.txt"]) assert.equal(localFilePathForHref(href), "", href);
});

test("relative file URLs and mixed-separator network shares stay non-local", () => {
  for (const href of ["file:document.txt", "/\\server/share", "file:///%5Cserver/share", "file:///%2Fserver/share"]) {
    assert.equal(localFilePathForHref(href), "", href);
  }
  assert.equal(localFilePathForHref("file:/tmp/local%20file"), "/tmp/local file");
});

test("local image URLs round-trip attachment names on Windows and POSIX without treating # or ? as URL delimiters", () => {
  const posix = "/virtual/été #1? 25%.png";
  const encoded = "file:///virtual/%C3%A9t%C3%A9%20%231%3F%2025%25.png";
  assert.equal(localFileUrl(posix), encoded);
  assert.equal(localFilePath(encoded), posix);
  assert.equal(localFileUrl(encoded), encoded);
  assert.equal(localFileUrl("/virtual/photo\\1.png"), "file:///virtual/photo%5C1.png");
  assert.equal(localFileUrl("C:\\Images\\été #1.png"), "file:///C:/Images/%C3%A9t%C3%A9%20%231.png");
  assert.equal(localFileUrl("file://localhost/virtual/image%201.png"), "file:///virtual/image%201.png");
  assert.equal(localFilePath(localFileUrl("/virtual/report:12")), "/virtual/report:12");
});

test("Markdown images and local attachments reject relative, remote and malformed file URLs", () => {
  for (const source of ["photo.png", "file:photo.png", "file://remote.invalid/share/image.png",
    "//remote.invalid/share/image.png", "/\\server/share", "file:///%5Cserver/share", "file:///virtual/%ZZ",
    "file:///virtual/%00.png", "/virtual/invalid\n.png", "/virtual/\ud800.png"]) {
    assert.equal(localFileUrl(source), "", source);
  }
});
