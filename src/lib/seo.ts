const SITE = "Theatro Del Alma";

/** Title, description and share-card tags for one page. */
export function seo(title: string, description: string, image?: string) {
  const full = title === SITE ? `${SITE} | One Soul. Many Expressions.` : `${title} | ${SITE}`;
  return [
    { title: full },
    { name: "description", content: description },
    { property: "og:title", content: full },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
    ...(image && image.startsWith("https://")
      ? [
          { property: "og:image", content: image },
          { name: "twitter:image", content: image },
        ]
      : []),
  ];
}
