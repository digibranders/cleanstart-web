import { describe, expect, it } from "vitest";

import { buildAdvisoryFeed } from "./advisory-feed";
import type { AdvisoryFeedRow } from "./advisory";

const node: AdvisoryFeedRow = {
  id: "2",
  title: "Node.js Brotli decoder out-of-bounds write",
  slug: "cve-2026-111497-nodejs-brotli",
  technology: "Node.js",
  cves: ["CVE-2026-111497"],
  cvssScore: 9.2,
  fixStatus: "fixed",
  abstract: "A crafted Brotli stream <script> & friends.",
  publishedAt: "2026-10-26T00:00:00.000Z",
  displayPublishedAt: "2026-10-26T00:00:00.000Z",
  body: {
    root: {
      type: "root",
      children: [
        { type: "heading", tag: "h2", children: [{ type: "text", text: "Overview" }] },
        { type: "paragraph", children: [{ type: "text", text: "First paragraph & detail." }] },
        { type: "paragraph", children: [{ type: "text", text: "Second paragraph." }] },
      ],
    },
  } as NonNullable<AdvisoryFeedRow["body"]>,
};

describe("buildAdvisoryFeed", () => {
  const xml = buildAdvisoryFeed([node], "https://www.cleanstart.com");

  it("is an RSS 2.0 channel that points at itself", () => {
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(xml).toContain(
      '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:cs="https://www.cleanstart.com/ns/advisory">',
    );
    expect(xml).toContain(
      '<atom:link href="https://www.cleanstart.com/advisories/feed.xml" rel="self" type="application/rss+xml"/>',
    );
  });

  it("headlines each item with the alert prefix and the advisory name, and links to the advisory", () => {
    expect(xml).toContain("<title>\u{1F6A8} Security Alert: Node.js Brotli decoder out-of-bounds write</title>");
    expect(xml).toContain(
      "<link>https://www.cleanstart.com/advisories/cve-2026-111497-nodejs-brotli</link>",
    );
    expect(xml).toContain(
      '<guid isPermaLink="true">https://www.cleanstart.com/advisories/cve-2026-111497-nodejs-brotli</guid>',
    );
    expect(xml).toContain("<category>Node.js</category>");
  });

  it("dates items and the channel in RFC 822", () => {
    expect(xml).toContain("<pubDate>Mon, 26 Oct 2026 00:00:00 GMT</pubDate>");
    expect(xml).toContain("<lastBuildDate>Mon, 26 Oct 2026 00:00:00 GMT</lastBuildDate>");
  });

  it("gives each field its own element, with the plain title kept in cs:title", () => {
    expect(xml).toContain(
      "<description><![CDATA[<p>A crafted Brotli stream &lt;script&gt; &amp; friends.</p><p>First paragraph &amp; detail.</p>]]></description>",
    );
    expect(xml).toContain("<dc:creator>CVSS 9.2 (Critical) \u00B7 Fixed</dc:creator>");
    expect(xml).toContain("<author>CVSS 9.2 (Critical) \u00B7 Fixed</author>");
    expect(xml).toContain("<cs:title>Node.js Brotli decoder out-of-bounds write</cs:title>");
    expect(xml).not.toContain("cs:subject");
    expect(xml).toContain("<cs:cvssScore>9.2</cs:cvssScore>");
    expect(xml).toContain("<cs:status>Fixed</cs:status>");
    expect(xml).toContain("<cs:description>First paragraph &amp; detail.</cs:description>");
    expect(xml).not.toContain("Second paragraph");
  });

  it("stays valid with no advisories", () => {
    const empty = buildAdvisoryFeed([], "https://www.cleanstart.com");
    expect(empty).toContain("<channel>");
    expect(empty).not.toContain("<item>");
    expect(empty).not.toContain("<lastBuildDate>");
  });
});
