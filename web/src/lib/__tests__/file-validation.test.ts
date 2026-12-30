import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildIpfsUploadAuthMessage,
  validateFileMagicBytes,
} from "../file-validation.ts";

describe("file-validation", () => {
  it("accepts valid PDF, PNG, JPEG, DOCX, DOC, and UTF-8 TXT headers", () => {
    assert.equal(
      validateFileMagicBytes("doc.pdf", new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31])).valid,
      true
    );
    assert.equal(
      validateFileMagicBytes(
        "img.png",
        new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
      ).valid,
      true
    );
    assert.equal(
      validateFileMagicBytes("img.jpg", new Uint8Array([0xff, 0xd8, 0xff, 0xe0])).valid,
      true
    );
    assert.equal(
      validateFileMagicBytes("file.docx", new Uint8Array([0x50, 0x4b, 0x03, 0x04])).valid,
      true
    );
    assert.equal(
      validateFileMagicBytes(
        "legacy.doc",
        new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1])
      ).valid,
      true
    );
    assert.equal(
      validateFileMagicBytes("note.txt", new TextEncoder().encode("Public proof text")).valid,
      true
    );
  });

  it("rejects spoofed extensions, empty files, and unsupported types", () => {
    assert.equal(
      validateFileMagicBytes("fake.pdf", new TextEncoder().encode("not a pdf")).valid,
      false
    );
    assert.equal(
      validateFileMagicBytes("binary.txt", new Uint8Array([0x41, 0x00, 0x42])).valid,
      false
    );
    assert.equal(validateFileMagicBytes("empty.txt", new Uint8Array([])).valid, false);
    assert.equal(
      validateFileMagicBytes("script.sh", new TextEncoder().encode("#!/bin/sh")).valid,
      false
    );
  });

  it("builds deterministic auth message", () => {
    const msg = buildIpfsUploadAuthMessage("0xAbCd", "DEADBEEF", 123456);
    assert.equal(
      msg,
      "CivicCommit IPFS Upload\nAddress: 0xabcd\nFile-SHA256: deadbeef\nTimestamp: 123456"
    );
  });
});
