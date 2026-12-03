import siteConfig from '../../site.config.json';
export interface Breadcrumb { name: string; href: string }

/** Use only visible page information and recorded content-review dates, never inferred authors or ratings. */
export function pageSchema(input: {
  title: string; description: string; canonical: URL; reviewedAt?: string; breadcrumbs?: readonly Breadcrumb[];
}) {
  const siteUrl = new URL(siteConfig.base, siteConfig.origin).href;
  const siteId = siteUrl + '#website';
  const pageId = input.canonical.href + '#webpage';
  const breadcrumbId = input.canonical.href + '#breadcrumbs';
  return {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebSite', '@id': siteId, url: siteUrl, name: siteConfig.title, description: siteConfig.description, inLanguage: 'zh-CN' },
      {
        '@type': 'WebPage', '@id': pageId, url: input.canonical.href, name: input.title,
        description: input.description, inLanguage: 'zh-CN', isPartOf: { '@id': siteId },
        ...(input.reviewedAt ? { lastReviewed: input.reviewedAt } : {}),
        ...(input.breadcrumbs?.length ? { breadcrumb: { '@id': breadcrumbId } } : {}),
      },
      ...(input.breadcrumbs?.length ? [{
        '@type': 'BreadcrumbList', '@id': breadcrumbId,
        itemListElement: input.breadcrumbs.map((crumb, index) => ({
          '@type': 'ListItem', position: index + 1, name: crumb.name,
          item: new URL(crumb.href, siteConfig.origin).href,
        })),
      }] : []),
    ],
  };
}
/** Safe inside a script element even if source metadata includes an HTML end-tag. */
export const serializePageSchema = (input: ReturnType<typeof pageSchema>) => JSON.stringify(input).replace(/</gu, '\\u003c');
