import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  extractLinkMetadataFromHtml,
  isPrivateIpAddress,
  validatePublicHttpUrl,
} from "../link-preview.ts";

describe("link-preview", () => {
  it("allows public http/https URLs and blocks private/SSRF targets", () => {
    assert.equal(validatePublicHttpUrl("https://example.org/bill-42").valid, true);
    assert.equal(validatePublicHttpUrl("http://news.example.com/post").valid, true);

    assert.equal(validatePublicHttpUrl("javascript:alert(1)").valid, false);
    assert.equal(validatePublicHttpUrl("file:///etc/passwd").valid, false);
    assert.equal(validatePublicHttpUrl("http://localhost:3000/api").valid, false);
    assert.equal(validatePublicHttpUrl("http://127.0.0.1/secret").valid, false);
    assert.equal(validatePublicHttpUrl("http://169.254.169.254/latest").valid, false);
    assert.equal(validatePublicHttpUrl("http://192.168.1.5").valid, false);
    assert.equal(validatePublicHttpUrl("http://user:pass@example.com").valid, false);
    assert.equal(isPrivateIpAddress("10.0.0.1"), true);
    assert.equal(isPrivateIpAddress("172.20.0.1"), true);
    assert.equal(isPrivateIpAddress("::1"), true);
    assert.equal(isPrivateIpAddress("93.184.216.34"), false);
  });

  it("extracts title, description, site name, and highlights from HTML", () => {
    const html = `
      <!doctype html>
      <html>
        <head>
          <title>Fallback Title</title>
          <meta property="og:title" content="Climate Bill Passes Committee &amp; Advances" />
          <meta property="og:description" content="Lawmakers approved the 2030 emissions reduction targets with bipartisan support." />
          <meta property="og:site_name" content="Public Ledger Wire" />
          <meta property="article:published_time" content="2026-12-01" />
        </head>
        <body>
          <nav><a href="/home">Subscribe now to our daily newsletter and cookies</a></nav>
          <article>
            <p>The committee voted 14 to 3 to cut public transit emissions by 45 percent before 2030.</p>
            <li>Funding includes 2.1 billion dedicated to electric regional rail corridors across the state.</li>
            <p>Independent auditors will publish quarterly progress reports open to the public.</p>
          </article>
          <script>var ignored = "should never show up anywhere in extracted points";</script>
        </body>
      </html>
    `;

    const meta = extractLinkMetadataFromHtml(
      html,
      "https://wire.example.org/climate-bill"
    );
    assert.equal(meta.title, "Climate Bill Passes Committee & Advances");
    assert.equal(meta.siteName, "Public Ledger Wire");
    assert.equal(meta.publishedAt, "2026-12-01");
    assert.ok(meta.description.includes("2030 emissions"));
    assert.equal(meta.highlights.length, 3);
    assert.ok(meta.highlights[0].includes("14 to 3"));
  });
});
