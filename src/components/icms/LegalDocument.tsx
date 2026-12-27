type Block = { title: string; body: string }

export default function LegalDocument({
  introHeading,
  introBody,
  blocks,
  contactEmail,
}: {
  introHeading?: string
  introBody?: string
  blocks: Block[]
  contactEmail?: string
}) {
  return (
    <section className="icms-container px-4 py-14 md:px-8 md:py-20">
      <div className="mx-auto max-w-3xl">
        {introHeading || introBody ? (
          <div className="mb-10">
            {introHeading ? (
              <h2 className="icms-display text-2xl text-[color:var(--icms-forest)] md:text-3xl">
                {introHeading}
              </h2>
            ) : null}
            {introBody ? (
              <p className="mt-4 text-base leading-relaxed text-[color:var(--icms-warm-gray)]">
                {introBody}
              </p>
            ) : null}
          </div>
        ) : null}

        <div className="space-y-10">
          {blocks.map((block) => (
            <article key={block.title}>
              <h3 className="text-lg font-semibold text-[color:var(--icms-forest)]">
                {block.title}
              </h3>
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-[color:var(--icms-charcoal)]/85 md:text-base">
                {block.body}
              </p>
            </article>
          ))}
        </div>

        {contactEmail ? (
          <p className="mt-12 border-t border-black/10 pt-8 text-sm text-[color:var(--icms-warm-gray)]">
            Questions? Contact us at{' '}
            <a
              href={`mailto:${contactEmail}`}
              className="font-medium text-[color:var(--icms-emerald)] hover:underline"
            >
              {contactEmail}
            </a>
            .
          </p>
        ) : null}
      </div>
    </section>
  )
}
