/**
 * Safe JSON-LD structured data renderer for Next.js App Router.
 * Escapes `<` to `\u003c` to prevent XSS inside `<script type="application/ld+json">`.
 */
export function JsonLd({ data }: { data: Record<string, unknown> | Array<Record<string, unknown>> }) {
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return (
    <script
      type="application/ld+json"
      // eslint-disable-next-line react/no-danger
      dangerouslySetInnerHTML={{ __html: json }}
    />
  );
}
