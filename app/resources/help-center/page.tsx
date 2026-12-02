import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { PageHero } from '@/components/site/page-hero';
import p from '@/components/site/page.module.css';
import { SiteShell } from '@/components/site/site-shell';
import s from '@/components/site/site.module.css';
import { HELP_TOPICS, publishedHelpArticles, type HelpArticle, type HelpTopic } from '@/lib/help/articles';
import { getLocale } from '@/lib/locale-server';
import { HELP_COPY, SUPPORT_MAILTO } from './help-copy';

export async function generateMetadata(): Promise<Metadata> {
  const copy = HELP_COPY[await getLocale()];
  return { title: copy.eyebrow, description: copy.metaDescription, alternates: { canonical: '/resources/help-center' } };
}

/**
 * G-061: the help centre. It lists only the published articles (`publishedHelpArticles`: every capability an article
 * describes is available in this deployment), grouped by topic; a topic without a published article is left out.
 */
export default async function HelpCentrePage() {
  const locale = await getLocale();
  const copy = HELP_COPY[locale];
  const articles = publishedHelpArticles();
  const topics = (Object.keys(HELP_TOPICS) as HelpTopic[])
    .map((topic) => ({ topic, articles: articles.filter((article) => article.topic === topic) }))
    .filter((group) => group.articles.length > 0);

  return (
    <SiteShell>
      <PageHero
        // Non-breaking hyphens: "Step-by-step" must not break across lines at display size.
        title={copy.title.replace(/-/g, '\u2011')}
        lead={copy.intro}
        tint="sky"
        aside={
          <div className={p.contactCard}>
            <p className={p.contactTitle}>{copy.contactLead.replace(/\s*Write to$|\s*Tulis ke$/, '')}</p>
            <a href={SUPPORT_MAILTO} className={p.contactMail}>
              {copy.contactLink}
            </a>
            <p className={s.small}>{locale === 'id' ? 'Kami membaca setiap pesan.' : 'A person reads every message.'}</p>
          </div>
        }
      />
      <section className={s.section} aria-label={copy.eyebrow}>
        <div className={`${s.wrap} ${p.topics}`}>
          {topics.length === 0 ? <p className={s.body}>{copy.empty}</p> : null}
          {topics.map(({ topic, articles: inTopic }) => (
            <section key={topic} className={p.topic} aria-labelledby={`topic-${topic}`}>
              <h2 id={`topic-${topic}`} className={p.topicTitle}>
                {HELP_TOPICS[topic][locale]}
              </h2>
              <ul className={p.cards}>
                {inTopic.map((article) => (
                  <li key={article.slug}>
                    <ArticleCard article={article} locale={locale} readLabel={copy.read} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </section>
    </SiteShell>
  );
}

function ArticleCard({ article, locale, readLabel }: { article: HelpArticle; locale: 'id' | 'en'; readLabel: string }) {
  const { title, summary } = article.copy[locale];
  return (
    <Link href={`/resources/help-center/${article.slug}`} className={p.card}>
      <span className={p.cardTitle}>{title}</span>
      <span className={p.cardText}>{summary}</span>
      <span className={p.cardMore} aria-hidden="true">
        {readLabel}
        <ArrowRight />
      </span>
    </Link>
  );
}
