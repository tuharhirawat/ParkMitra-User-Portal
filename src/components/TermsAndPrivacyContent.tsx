type Section = {
  title: string;
  paragraphs?: string[];
  bullets?: string[];
};

type TermsAndPrivacyContentProps = {
  badge?: string;
  title: string;
  description: string;
  sections: Section[];
  updatedAt?: string;
};

const TermsAndPrivacyContent = ({
  badge,
  title,
  description,
  sections,
  updatedAt,
}: TermsAndPrivacyContentProps) => {
  return (
    <section className="w-full bg-background py-8 sm:py-12">
      <div className="mx-auto max-w-[760px] px-4 sm:px-6">

        {/* Hero */}
        <div className="mb-8">
          {badge && (
            <p className="text-xs font-semibold uppercase tracking-wider text-primary mb-2.5">
              {badge}
            </p>
          )}

          <h1 className="font-display text-3xl sm:text-[34px] font-semibold tracking-tight text-foreground leading-tight mb-4">
            {title}
          </h1>

          <p className="text-[15px] sm:text-base text-muted-foreground leading-[1.7] break-words">
            {description}
          </p>
        </div>

        {/* Content Card */}
        <div className="rounded-card border border-border bg-card p-5 sm:p-8">
          <div className="space-y-8 divide-y divide-border">
            {sections.map((section, index) => (
              <section
                key={section.title}
                className={index === 0 ? "space-y-3.5" : "pt-8 space-y-3.5"}
              >

                {/* Section Heading */}
                <h2 className="font-display text-xl sm:text-[22px] font-semibold text-foreground leading-snug">
                  {index + 1}. {section.title}
                </h2>

                {/* Paragraphs */}
                {section.paragraphs?.map((paragraph, paragraphIndex) => (
                  <div
                    key={paragraph}
                    className="flex gap-3 text-[15px] sm:text-base text-muted-foreground leading-[1.7]"
                  >
                    <span className="min-w-[36px] shrink-0 font-medium tabular-nums text-primary">
                      {index + 1}.{paragraphIndex + 1}
                    </span>

                    <p className="break-words min-w-0">{paragraph}</p>
                  </div>
                ))}

                {/* Bullets */}
                {section.bullets && (
                  <ul className="space-y-2.5 pt-1">
                    {section.bullets.map((bullet) => (
                      <li
                        key={bullet}
                        className="flex items-start gap-3 text-[15px] sm:text-base text-muted-foreground leading-[1.7]"
                      >
                        <span
                          className="mt-2.5 h-1.5 w-1.5 rounded-full bg-primary shrink-0"
                          aria-hidden="true"
                        />

                        <span className="break-words min-w-0">{bullet}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>
        </div>

        {/* Footer */}
        {updatedAt && (
          <div className="pt-6 text-center text-xs sm:text-sm text-muted-foreground">
            Last updated: {updatedAt}
          </div>
        )}
      </div>
    </section>
  );
};

export default TermsAndPrivacyContent;