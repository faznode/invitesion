import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { SectionHead } from '@/components/site/marks';
import p from '@/components/site/page.module.css';
import { SiteShell } from '@/components/site/site-shell';
import s from '@/components/site/site.module.css';
import { HELP_TOPICS, publishedHelpArticle, publishedHelpArticles } from '@/lib/help/articles';
import { getLocale } from '@/lib/locale-server';
import { HELP_COPY, SUPPORT_MAILTO } from '../help-copy';

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const article = publishedHelpArticle((await params).slug);
  if (!article) return { robots: { index: false, follow: false } };
  const { title, summary } = article.copy[await getLocale()];
  return { title, description: summary };
}

/**
 * G-061: one help article. An article that is not published in this deployment (a capability it describes is not
 * available here, or it was removed) answers 404 like any unknown slug.
 */
export default async function HelpArticlePage({ params }: Params) {
  const { slug } = await params;
  const article = publishedHelpArticle(slug);
  if (!article) notFound();
  const locale = await getLocale();
  const copy = HELP_COPY[locale];
  const body = article.copy[locale];
  const related = publishedHelpArticles().filter((other) => other.topic === article.topic && other.slug !== article.slug);

  return (
    <SiteShell>
      <article className={`${s.section} ${s.wrap}`} aria-labelledby="page-title">
        <div className="flex flex-col gap-10">
          <nav aria-label={copy.breadcrumbLabel}>
            <Link href="/resources/help-center" className={p.back}>
              <ArrowLeft aria-hidden="true" /> {copy.back}
            </Link>
          </nav>
          <div className="flex flex-col items-start gap-5">
            <span className={`${s.tag} ${s.fieldSky}`}>{HELP_TOPICS[article.topic][locale]}</span>
            <SectionHead as="h1" id="page-title" title={body.title} lead={body.summary} />
          </div>

          <section aria-labelledby="steps-heading" className={p.prose}>
            <h2 id="steps-heading">{copy.steps}</h2>
            <ol>
              {body.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </section>

          {body.notes && body.notes.length > 0 ? (
            <section aria-labelledby="notes-heading" className={p.prose}>
              <h2 id="notes-heading">{copy.notes}</h2>
              <ul>
                {body.notes.map((note) => (
                  <li key={note}>{note}</li>
                ))}
              </ul>
            </section>
          ) : null}

          {related.length > 0 ? (
            <nav aria-labelledby="related-heading" className={p.prose}>
              <h2 id="related-heading">{copy.related}</h2>
              <ul>
                {related.map((other) => (
                  <li key={other.slug}>
                    <Link href={`/resources/help-center/${other.slug}`}>{other.copy[locale].title}</Link>
                  </li>
                ))}
              </ul>
            </nav>
          ) : null}

          <p className={`${s.body} ${p.prose}`}>
            {copy.contactLead} <a href={SUPPORT_MAILTO}>{copy.contactLink}</a>.
          </p>
        </div>
      </article>
    </SiteShell>
  );
}
