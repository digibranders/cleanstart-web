import type { AdvisoryFeedRow } from "./advisory";
import { advisoryStatusLabel, cvssRating } from "./advisory-utils";
import { effectivePublishedAt } from "./published-date";
import { lexicalToPlainText } from "./renderLexical";

export const ADVISORY_FEED_PATH = "/advisories/feed.xml";
/** Prefixed to every item `<title>`, which HubSpot uses as the email subject line. */
export const ADVISORY_ITEM_TITLE_PREFIX = "\u{1F6A8} Security Alert: ";
export const ADVISORY_FEED_NS = "https://www.cleanstart.com/ns/advisory";
export const ADVISORY_FEED_TITLE = "CleanStart Security Advisories";

const escapeXml = (value: string): string =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

/** RFC 822 date, the format RSS 2.0 requires. */
const rfc822 = (iso: string): string => new Date(iso).toUTCString();

/** Plain text of the first non-empty paragraph of an advisory body. */
function firstParagraph(body: AdvisoryFeedRow["body"]): string {
  const root = body?.root;
  if (!root) return "";
  for (const node of root.children ?? []) {
    if (node.type !== "paragraph") continue;
    const text = lexicalToPlainText({ root: { ...root, children: [node] } });
    if (text.trim()) return text.trim();
  }
  return "";
}

/** RSS 2.0 feed of published advisories, newest first as given. */
export function buildAdvisoryFeed(advisories: AdvisoryFeedRow[], siteUrl: string): string {
  const listingUrl = `${siteUrl}/advisories`;
  const items = advisories.map((a) => {
    const url = `${listingUrl}/${a.slug}`;
    const publishedAt = effectivePublishedAt(a);
    const severity = `CVSS ${a.cvssScore.toFixed(1)} (${cvssRating(a.cvssScore)}) \u00B7 ${advisoryStatusLabel(a.fixStatus)}`;
    const paragraphs = [a.abstract?.trim(), firstParagraph(a.body)]
      .filter(Boolean)
      .map((text) => `<p>${escapeXml(text as string)}</p>`)
      .join("");
    return [
      "<item>",
      `<title>${escapeXml(`${ADVISORY_ITEM_TITLE_PREFIX}${a.title}`)}</title>`,
      `<link>${escapeXml(url)}</link>`,
      `<guid isPermaLink="true">${escapeXml(url)}</guid>`,
      publishedAt ? `<pubDate>${rfc822(publishedAt)}</pubDate>` : "",
      a.technology ? `<category>${escapeXml(a.technology.trim())}</category>` : "",
      // HubSpot's RSS email reads only fixed tokens: Author carries CVSS and status,
      // Summary carries the abstract then the first body paragraph.
      `<dc:creator>${escapeXml(severity)}</dc:creator>`,
      `<author>${escapeXml(severity)}</author>`,
      `<description><![CDATA[${paragraphs}]]></description>`,
      `<cs:title>${escapeXml(a.title)}</cs:title>`,
      `<cs:cvssScore>${a.cvssScore.toFixed(1)}</cs:cvssScore>`,
      `<cs:status>${escapeXml(advisoryStatusLabel(a.fixStatus))}</cs:status>`,
      `<cs:description>${escapeXml(firstParagraph(a.body))}</cs:description>`,
      "</item>",
    ]
      .filter(Boolean)
      .join("");
  });
  const newest = advisories[0] ? effectivePublishedAt(advisories[0]) : undefined;

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:cs="${ADVISORY_FEED_NS}">`,
    "<channel>",
    `<title>${ADVISORY_FEED_TITLE}</title>`,
    `<link>${escapeXml(listingUrl)}</link>`,
    "<description>Security advisories from CleanStart: affected versions, CVSS scores and fixes for vulnerabilities in open source runtimes and container images.</description>",
    "<language>en-us</language>",
    newest ? `<lastBuildDate>${rfc822(newest)}</lastBuildDate>` : "",
    `<atom:link href="${escapeXml(`${siteUrl}${ADVISORY_FEED_PATH}`)}" rel="self" type="application/rss+xml"/>`,
    ...items,
    "</channel>",
    "</rss>",
  ]
    .filter(Boolean)
    .join("\n");
}
