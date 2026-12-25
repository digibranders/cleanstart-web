import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { LexicalNode, LexicalRoot } from "@/lib/blog";

import {
  embedStyleClass,
  lexicalToPlainText,
  RenderLexical,
  resolveLexicalLink,
} from "./renderLexical";

describe("RenderLexical links", () => {
  const linkDoc = (url: string): LexicalRoot => ({
    root: {
      type: "root",
      direction: null,
      format: "",
      indent: 0,
      version: 1,
      children: [
        {
          type: "paragraph",
          version: 1,
          children: [
            {
              type: "link",
              url,
              version: 1,
              children: [{ type: "text", text: "Explore", format: 0, version: 1 }],
            },
          ],
        },
      ],
    },
  });

  const render = (url: string): string =>
    renderToStaticMarkup(createElement(RenderLexical, { content: linkDoc(url) }));

  // An inline colour beats every stylesheet rule, which left links unreadable
  // where CSS recolours them, such as a table's dark header band.
  it("styles internal links with a class, not an inline style", () => {
    const html = render("/cleanstart-images");
    expect(html).toMatch(/<a[^>]*class="article-link"[^>]*href="\/cleanstart-images"/);
    expect(html).not.toMatch(/<a[^>]*style=/);
  });

  it("styles external links with a class, not an inline style", () => {
    const html = render("https://kubernetes.io/docs");
    expect(html).toMatch(/<a[^>]*class="article-link"/);
    expect(html).not.toMatch(/<a[^>]*style=/);
  });
});

describe("RenderLexical numbered lists", () => {
  const listDoc = (start?: number): LexicalRoot => ({
    root: {
      type: "root",
      direction: null,
      format: "",
      indent: 0,
      version: 1,
      children: [
        {
          type: "list",
          listType: "number",
          start,
          version: 1,
          children: [
            {
              type: "listitem",
              value: start ?? 1,
              version: 1,
              children: [{ type: "text", text: "Section", format: 0, version: 1 }],
            },
          ],
        },
      ],
    },
  });

  const render = (start?: number): string =>
    renderToStaticMarkup(createElement(RenderLexical, { content: listDoc(start) }));

  // Legal docs split "1. DEFINITIONS", "2. ..." into one list per heading.
  it("continues numbering from the list's start value", () => {
    expect(render(2)).toMatch(/<ol[^>]*start="2"/);
  });

  it("omits start when the list has none", () => {
    expect(render()).not.toMatch(/start=/);
  });
});

describe("resolveLexicalLink", () => {
  it("treats www.cleanstart.com absolute URLs as internal and strips to a path", () => {
    const r = resolveLexicalLink("https://www.cleanstart.com/guide/container-runtime");
    expect(r).toEqual({
      href: "/guide/container-runtime",
      external: false,
      specialScheme: false,
    });
  });

  it("treats the apex cleanstart.com host as internal", () => {
    const r = resolveLexicalLink("https://cleanstart.com/book-a-demo");
    expect(r.external).toBe(false);
    expect(r.href).toBe("/book-a-demo");
  });

  it("keeps sibling subdomains (images./cms.) external", () => {
    expect(resolveLexicalLink("https://images.cleanstart.com/").external).toBe(true);
    expect(resolveLexicalLink("https://cms.cleanstart.com/admin").external).toBe(true);
  });

  it("keeps third-party origins external", () => {
    const r = resolveLexicalLink("https://kubernetes.io/docs");
    expect(r).toEqual({
      href: "https://kubernetes.io/docs",
      external: true,
      specialScheme: false,
    });
  });

  it("strips zero-width characters that break the path", () => {
    // trailing U+200B (zero-width space) — the exact shape seen in prod content
    const r = resolveLexicalLink(
      "https://www.cleanstart.com/guide/vulnerability-remediation\u200B",
    );
    expect(r.external).toBe(false);
    expect(r.href).toBe("/guide/vulnerability-remediation");
  });

  it("preserves query and hash when internalising", () => {
    const r = resolveLexicalLink("https://www.cleanstart.com/news?page=2#latest");
    expect(r.href).toBe("/news?page=2#latest");
    expect(r.external).toBe(false);
  });

  it("classifies root-relative paths, anchors and queries as internal", () => {
    expect(resolveLexicalLink("/about-us").external).toBe(false);
    expect(resolveLexicalLink("#section").external).toBe(false);
    expect(resolveLexicalLink("?q=1").external).toBe(false);
  });

  it("flags mailto:/tel: as external special schemes (no new tab)", () => {
    expect(resolveLexicalLink("mailto:hi@cleanstart.com")).toEqual({
      href: "mailto:hi@cleanstart.com",
      external: true,
      specialScheme: true,
    });
    expect(resolveLexicalLink("tel:+1234567890").specialScheme).toBe(true);
  });

  it("falls back to '#' for empty/whitespace hrefs", () => {
    expect(resolveLexicalLink(undefined).href).toBe("#");
    expect(resolveLexicalLink("   ").href).toBe("#");
  });
});

describe("lexicalToPlainText", () => {
  const text = (value: string): LexicalNode => ({
    type: "text",
    text: value,
    format: 0,
    version: 1,
  });

  const paragraph = (...children: LexicalNode[]): LexicalNode => ({
    type: "paragraph",
    children,
    version: 1,
  });

  const listitem = (...children: LexicalNode[]): LexicalNode => ({
    type: "listitem",
    value: 1,
    children,
    version: 1,
  });

  const list = (...children: LexicalNode[]): LexicalNode => ({
    type: "list",
    listType: "bullet",
    children: children as never,
    version: 1,
  });

  const root = (...children: LexicalNode[]): LexicalRoot => ({
    root: {
      type: "root",
      children,
      direction: null,
      format: "",
      indent: 0,
      version: 1,
    },
  });

  it("returns empty string for null/empty content", () => {
    expect(lexicalToPlainText(null)).toBe("");
    expect(lexicalToPlainText(undefined)).toBe("");
    expect(lexicalToPlainText(root())).toBe("");
  });

  it("joins two paragraphs with a period-space boundary", () => {
    const value = root(paragraph(text("First para")), paragraph(text("Second para")));
    expect(lexicalToPlainText(value)).toBe("First para. Second para.");
  });

  it("separates a Tab-indented nested list into its own blocks, not run together", () => {
    // A listitem whose only content is a nested list — standard Lexical
    // shape for pressing Tab inside a bullet.
    const value = root(
      paragraph(text("Item 1")),
      list(
        listitem(list(listitem(text("Nested Item 1a")), listitem(text("Nested Item 1b")))),
        listitem(text("Item 2")),
      ),
    );
    expect(lexicalToPlainText(value)).toBe(
      "Item 1. Nested Item 1a. Nested Item 1b. Item 2.",
    );
  });

  it("does not double up existing terminal punctuation", () => {
    const value = root(paragraph(text("Already ends with a question?")));
    expect(lexicalToPlainText(value)).toBe("Already ends with a question?");
  });
});

describe("embedStyleClass", () => {
  it("maps a known preset slug to its scoped class", () => {
    expect(embedStyleClass("callout-brand")).toBe(" embed-style-callout-brand");
    expect(embedStyleClass("stat-highlight")).toBe(" embed-style-stat-highlight");
  });

  it("ignores slugs that are not in the shared registry (no arbitrary class injection)", () => {
    expect(embedStyleClass("evil injection")).toBe("");
    expect(embedStyleClass('"><script>')).toBe("");
    expect(embedStyleClass("not-a-preset")).toBe("");
  });

  it("returns empty for absent/empty/non-string values (pre-existing nodes)", () => {
    expect(embedStyleClass(undefined)).toBe("");
    expect(embedStyleClass("")).toBe("");
    expect(embedStyleClass(42)).toBe("");
    expect(embedStyleClass(null)).toBe("");
  });
});

describe("video blocks", () => {
  const videoBlock = (fields: Record<string, unknown>): LexicalNode =>
    ({ type: "block", version: 2, fields: { blockType: "videoEmbed", ...fields } }) as unknown as LexicalNode;
  const render = (...children: LexicalNode[]): string =>
    renderToStaticMarkup(
      createElement(RenderLexical, { content: { root: { type: "root", children } } as unknown as LexicalRoot }),
    );
  const resolved = { id: "uBItoX-x7Do", title: "What Is VEX?", thumb: "maxres", durationSeconds: 101 };

  it("draws a resolved video as a figure with a play button, its length and a no-script link", () => {
    const html = render(videoBlock({ video: 7, _video: resolved }));
    expect(html).toContain("article-figure");
    expect(html).toContain('aria-label="Play What Is VEX?"');
    expect(html).toContain("<figcaption>What Is VEX?");
    expect(html).toContain("1:41");
    expect(html).toContain("https://www.youtube.com/watch?v=uBItoX-x7Do");
  });

  it("prefers the editor's caption over the video title", () => {
    expect(render(videoBlock({ _video: resolved, caption: "See the walkthrough" }))).toContain(
      "<figcaption>See the walkthrough",
    );
  });

  it("draws nothing for a block whose video was never resolved", () => {
    expect(render(videoBlock({ video: 7 }))).not.toContain("article-figure");
  });
});

describe("trailing empty paragraphs", () => {
  const p = (text?: string): LexicalNode =>
    ({
      type: "paragraph",
      version: 1,
      children: text ? [{ type: "text", text, format: 0, version: 1 }] : [],
    }) as unknown as LexicalNode;
  const render = (...children: LexicalNode[]): string =>
    renderToStaticMarkup(
      createElement(RenderLexical, { content: { root: { type: "root", children } } as unknown as LexicalRoot }),
    );

  it("drops empty paragraphs at the end so the last paragraph keeps its zero bottom margin", () => {
    expect(render(p("Body"), p(), p())).toBe('<div class="article-body "><p class="article-paragraph">Body</p></div>');
  });

  it("keeps empty paragraphs between content as spacers", () => {
    expect(render(p("One"), p(), p("Two"))).toContain("<br/>");
  });

  it("renders nothing when every paragraph is empty", () => {
    expect(render(p(), p())).toBe("");
  });
});

describe("RenderLexical heading ids", () => {
  const heading = (text: string): LexicalNode =>
    ({
      type: "heading",
      tag: "h2",
      version: 1,
      children: [{ type: "text", text, format: 0, version: 1 }],
    }) as LexicalNode;

  it("numbers repeated headings like the CMS table of contents, per render", () => {
    const content = {
      root: {
        type: "root",
        direction: null,
        format: "",
        indent: 0,
        version: 1,
        children: [heading("Implementation example"), heading("Other"), heading("Implementation example")],
      },
    } as LexicalRoot;
    const render = (): string => renderToStaticMarkup(createElement(RenderLexical, { content }));
    const html = render();
    expect(html).toContain('id="implementation-example"');
    expect(html).toContain('id="implementation-example-2"');
    expect(render()).toBe(html);
  });
});

describe("RenderLexical heading outline", () => {
  const h = (tag: string, text: string): LexicalNode =>
    ({
      type: "heading",
      tag,
      version: 1,
      children: [{ type: "text", text, format: 0, version: 1 }],
    }) as LexicalNode;

  it("never skips a level, keeps the authored class and drops empty headings", () => {
    const content = {
      root: {
        type: "root",
        direction: null,
        format: "",
        indent: 0,
        version: 1,
        children: [h("h3", "Intro"), h("h3", "  "), h("h4", "Detail"), h("h2", "Next")],
      },
    } as LexicalRoot;
    const html = renderToStaticMarkup(createElement(RenderLexical, { content }));
    expect(html.match(/<h\d[^>]*class="article-h\d"/g)).toEqual([
      '<h2 id="intro" class="article-h3"',
      '<h3 id="detail" class="article-h4"',
      '<h2 id="next" class="article-h2"',
    ]);
  });
});

describe("RenderLexical paragraphs", () => {
  const paragraph = (children: unknown[]): string =>
    renderToStaticMarkup(
      createElement(RenderLexical, {
        content: {
          root: {
            type: "root",
            direction: null,
            format: "",
            indent: 0,
            version: 1,
            children: [{ type: "paragraph", version: 1, children }],
          },
        } as LexicalRoot,
      }),
    );

  // A browser closes the <p> at the divider, so the page no longer matches what React rendered (error 418).
  it("does not put a divider inside a <p>, which browsers take apart", () => {
    const html = paragraph([{ type: "horizontalrule", version: 1 }]);

    expect(html).toContain("<hr");
    expect(html).not.toContain("<p");
  });

  it("keeps ordinary text in a <p>", () => {
    expect(paragraph([{ type: "text", text: "Hello", format: 0, version: 1 }])).toContain(
      '<p class="article-paragraph">Hello</p>',
    );
  });
});
