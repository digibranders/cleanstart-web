import { describe, expect, it } from "vitest";
import {
  articleSchema,
  blogPostingSchema,
  breadcrumbSchema,
  eventSchema,
  jobPostingSchema,
  caseStudyListSchema,
  organizationSchema,
  newsArticleSchema,
  reviewSchema,
  videoObjectSchema,
  webinarSchema,
} from "./jsonld";

// Builders read SITE_URL from NEXT_PUBLIC_SITE_URL with a fixed fallback.
// Tests assert against that fallback (env unset in the test runner), which
// also documents the byte-identical output preserved by the package move.
const BASE = "https://www.cleanstart.com";

describe("jsonld builders (INV-3 output guard)", () => {
  it("organizationSchema pins the canonical entity + verified profiles", () => {
    const org = organizationSchema();
    expect(org["@id"]).toBe(`${BASE}/#organization`);
    expect(org.name).toBe("CleanStart");
    expect(org.sameAs).toContain("https://github.com/cleanstart-dev");
  });

  it("breadcrumbSchema numbers crumbs and absolutises item URLs", () => {
    const bc = breadcrumbSchema([{ name: "Home", path: "/" }, { name: "Blogs" }]);
    expect(bc.itemListElement).toEqual([
      { "@type": "ListItem", position: 1, name: "Home", item: `${BASE}/` },
      { "@type": "ListItem", position: 2, name: "Blogs" },
    ]);
  });

  it("blogPostingSchema references the Organization by @id and links authors", () => {
    const post = blogPostingSchema({
      title: "T",
      path: "/blogs/t",
      authors: [{ name: "A", slug: "a" }],
    });
    expect(post.publisher).toEqual({ "@id": `${BASE}/#organization` });
    expect(post.author).toEqual([{ "@type": "Person", name: "A", url: `${BASE}/author/a` }]);
  });

  it("types the house byline as the Organization, not a Person", () => {
    // "CleanStart Security" is a team account. Referencing the Organization by
    // @id is both truthful and richer than a Person stub — that node already
    // carries name, url, logo and sameAs.
    const post = blogPostingSchema({
      title: "T",
      path: "/blogs/t",
      authors: [{ name: "CleanStart Security", slug: "cleanstart-security" }],
    });
    expect(post.author).toEqual([{ "@id": `${BASE}/#organization` }]);
  });

  it("still emits named contributors as Person with an author-page link", () => {
    const post = blogPostingSchema({
      title: "T",
      path: "/blogs/t",
      authors: [
        { name: "Dhanush VM", slug: "dhanush-vm" },
        { name: "CleanStart Security", slug: "cleanstart-security" },
      ],
    });
    expect(post.author).toEqual([
      { "@type": "Person", name: "Dhanush VM", url: `${BASE}/author/dhanush-vm` },
      { "@id": `${BASE}/#organization` },
    ]);
  });

  it("eventSchema maps status to the schema.org IRI", () => {
    const ev = eventSchema({ title: "E", path: "/event/e", venue: "V", eventStatus: "cancelled" });
    expect(ev.eventStatus).toBe("https://schema.org/EventCancelled");
    expect(ev.eventAttendanceMode).toBe("https://schema.org/OfflineEventAttendanceMode");
  });

  it("videoObjectSchema resolves embedPath against our origin", () => {
    const v = videoObjectSchema({
      name: "Lesson",
      contentUrl: "https://storage.googleapis.com/x.mp4",
      embedPath: "/knowledge-hub/a",
    });
    expect(v.embedUrl).toBe(`${BASE}/knowledge-hub/a`);
    expect("duration" in v).toBe(false);
  });

  it("videoObjectSchema prefers an absolute embedUrl over embedPath and carries duration", () => {
    const v = videoObjectSchema({
      name: "Clean Libraries",
      contentUrl: "https://www.youtube.com/watch?v=abc",
      embedUrl: "https://www.youtube-nocookie.com/embed/abc",
      embedPath: "/clean-libraries",
      duration: "PT2M39S",
      uploadDate: "2026-07-24T02:56:59-07:00",
      thumbnailUrl: `${BASE}/images/x.jpg`,
    });
    expect(v.embedUrl).toBe("https://www.youtube-nocookie.com/embed/abc");
    expect(v.duration).toBe("PT2M39S");
    expect(v.publisher).toEqual({ "@id": `${BASE}/#organization` });
  });

  it("jobPostingSchema requires title + description + hiringOrganization", () => {
    const job = jobPostingSchema({ title: "Eng", description: "do things", path: "/job/eng" });
    expect(job.title).toBe("Eng");
    expect(job.description).toBe("do things");
    expect((job.hiringOrganization as { "@id": string })["@id"]).toBe(`${BASE}/#organization`);
    expect(job).not.toHaveProperty("directApply");
    expect(jobPostingSchema({ title: "Eng", description: "d", path: "/job/eng", directApply: true })).toHaveProperty(
      "directApply",
      true,
    );
  });
});

describe("caseStudyListSchema", () => {
  const ITEMS = [
    { title: "IIFL", summary: "s1", company: "IIFL Finance", slug: "iifl-story", imageUrl: `${BASE}/a.jpg` },
    { title: "Aurascape", summary: "s2", company: "Aurascape", slug: "aurascape-story" },
  ];

  it("gives each entry a distinct deep-linkable URL", () => {
    const list = caseStudyListSchema(ITEMS) as unknown as {
      itemListElement: Array<{ item: { url: string } }>;
    };
    const urls = list.itemListElement.map((e) => e.item.url);

    expect(urls).toEqual([`${BASE}/case-studies#iifl-story`, `${BASE}/case-studies#aurascape-story`]);
    expect(new Set(urls).size).toBe(urls.length);
  });

  it("emits image when a cover exists and always attributes an author", () => {
    const list = caseStudyListSchema(ITEMS) as unknown as {
      itemListElement: Array<{ item: Record<string, unknown> }>;
    };
    const [first, second] = list.itemListElement.map((e) => e.item);

    expect(first?.image).toEqual([`${BASE}/a.jpg`]);
    expect(second).not.toHaveProperty("image");
    for (const item of [first, second]) {
      expect(item?.author).toEqual({ "@id": `${BASE}/#organization` });
      expect(item?.publisher).toEqual({ "@id": `${BASE}/#organization` });
    }
  });

  it("falls back to the bare listing URL when an entry has no slug", () => {
    const list = caseStudyListSchema([{ title: "t", summary: "s", company: "c" }]) as unknown as {
      itemListElement: Array<{ item: { url: string } }>;
    };
    expect(list.itemListElement[0]?.item.url).toBe(`${BASE}/case-studies`);
  });
});

describe("reviewSchema", () => {
  const SAMPLE = [
    {
      name: "Mathan Babu K",
      role: "CTSO & DPO, Vodafone Idea",
      company: "Vodafone Idea",
      quote: "CleanStart's shift-left security approach arrived at a critical time.",
    },
  ];

  it("builds one Review per entry, attributed to the named person, referencing the real Organization @id", () => {
    const [review] = reviewSchema(SAMPLE);

    expect(review).toMatchObject({
      "@type": "Review",
      reviewBody: SAMPLE[0]?.quote,
      author: { "@type": "Person", name: "Mathan Babu K" },
      itemReviewed: { "@id": `${BASE}/#organization` },
    });
  });

  it("never emits a rating, since no rating data is collected", () => {
    const [review] = reviewSchema(SAMPLE);

    expect(review).not.toHaveProperty("reviewRating");
  });

  it("records the reviewer's employer as the author's affiliation", () => {
    const [review] = reviewSchema(SAMPLE);

    expect(review).toMatchObject({
      author: { affiliation: { "@type": "Organization", name: "Vodafone Idea" } },
    });
  });

  it("skips entries missing a name or quote", () => {
    const incomplete = [
      { name: "", role: "r", company: "c", quote: "q" },
      { name: "n", role: "r", company: "c", quote: "" },
    ];

    expect(reviewSchema(incomplete)).toEqual([]);
  });

  it("returns an empty array for no entries", () => {
    expect(reviewSchema([])).toEqual([]);
  });
});

describe("author fallback (Google Article requirement)", () => {
  const ORG = { "@id": "https://www.cleanstart.com/#organization" };

  it("attributes an Article with no named author to the Organization", () => {
    const node = articleSchema({ title: "T", path: "/knowledge-hub/x" });
    expect(node.author).toEqual([ORG]);
  });

  it("attributes a BlogPosting with no named author to the Organization", () => {
    const node = blogPostingSchema({ title: "T", path: "/blogs/x" });
    expect(node.author).toEqual([ORG]);
  });

  it("attributes a NewsArticle with no named author to the Organization", () => {
    const node = newsArticleSchema({ title: "T", path: "/news/x" });
    expect(node.author).toEqual([ORG]);
  });

  it("prefers named contributors over the Organization fallback", () => {
    const node = articleSchema({
      title: "T",
      path: "/blogs/x",
      authors: [{ name: "Dhanush VM", slug: "dhanush-vm" }],
    });
    expect(node.author).toEqual([
      {
        "@type": "Person",
        name: "Dhanush VM",
        url: "https://www.cleanstart.com/author/dhanush-vm",
      },
    ]);
  });

  it("still collapses the house byline onto the Organization node", () => {
    const node = articleSchema({
      title: "T",
      path: "/blogs/x",
      authors: [{ name: "CleanStart Security", slug: "cleanstart-security" }],
    });
    expect(node.author).toEqual([ORG]);
  });
});

describe("webinarSchema", () => {
  const BASE_INPUT = {
    title: "Anatomy of Modern npm Attacks",
    path: "/webinar/anatomy-of-modern-npm-attacks",
    startDate: "2026-10-15T17:00:00.000Z",
    eventStatus: "scheduled",
    registrationUrl: "https://web.bigmarker.com/cleanstart-webinars/anatomy",
  };

  it("declares the webinar online, not in-person", () => {
    // eventSchema hardcodes OfflineEventAttendanceMode and a physical Place.
    // Reusing it for a webinar would claim in-person attendance at a venue
    // with no name, which is why this builder exists separately.
    const w = webinarSchema(BASE_INPUT);

    expect(w.eventAttendanceMode).toBe("https://schema.org/OnlineEventAttendanceMode");
    expect(w.location).toEqual({
      "@type": "VirtualLocation",
      url: BASE_INPUT.registrationUrl,
    });
  });

  it("falls back to the webinar's own URL when registration is handled on-site", () => {
    const { registrationUrl: _omitted, ...withoutUrl } = BASE_INPUT;
    const w = webinarSchema(withoutUrl);

    expect(w.location).toEqual({
      "@type": "VirtualLocation",
      url: `${BASE}/webinar/anatomy-of-modern-npm-attacks`,
    });
  });

  it("maps status to the schema.org IRI and attributes the Organization", () => {
    const w = webinarSchema({ ...BASE_INPUT, eventStatus: "cancelled" });

    expect(w.eventStatus).toBe("https://schema.org/EventCancelled");
    expect(w.organizer).toEqual({ "@id": `${BASE}/#organization` });
  });

  it("omits optional fields rather than emitting empty values", () => {
    const w = webinarSchema({ title: "T", path: "/webinar/t", eventStatus: "scheduled" });

    expect("startDate" in w).toBe(false);
    expect("endDate" in w).toBe(false);
    expect("description" in w).toBe(false);
    expect("image" in w).toBe(false);
  });
});
