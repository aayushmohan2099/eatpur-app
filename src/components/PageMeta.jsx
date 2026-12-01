export default function PageMeta({
  title,
  description,
  noIndex = false,
  schema,
}) {
  return (
    <>
      <title>{title}</title>
      <meta
        name="description"
        content={typeof description === "string" ? description.slice(0, 160) : ""}
      />
      {noIndex && <meta name="robots" content="noindex, nofollow" />}
      {schema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(schema).replace(/</g, "\\u003c"),
          }}
        />
      )}
    </>
  );
}
