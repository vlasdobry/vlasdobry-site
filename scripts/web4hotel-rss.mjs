import { statSync } from 'node:fs';
import { join, extname } from 'node:path';

const siteUrl = 'https://vlasdobry.ru';
const imageTypes = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif' };
const xml = value => String(value).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\uFFFE\uFFFF]/g, '').replace(/[&<>"']/g, x => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[x]);

function itemFor(article, distDir, now) {
  const { slug, title, description, fullHtml, date, cover } = article;
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error(`Invalid RSS date: ${slug}`);
  const published = new Date(`${date}T00:00:00Z`);
  if (!Number.isFinite(+published) || published.toISOString().slice(0, 10) !== date) throw new Error(`Invalid RSS date: ${slug}`);
  if (+published > +now) return null;
  if (typeof slug !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new Error('Invalid RSS slug');
  if (typeof title !== 'string' || !title.trim() || typeof description !== 'string' || !description.trim()) throw new Error(`Missing RSS title or description: ${slug}`);
  if (typeof fullHtml !== 'string' || !fullHtml.trim()) throw new Error(`Missing full RSS article: ${slug}`);
  if (typeof cover !== 'string' || !/^\/?[a-zA-Z0-9_.-]+(?:\/[a-zA-Z0-9_.-]+)*$/.test(cover) || cover.split('/').some(part => part === '.' || part === '..')) throw new Error(`Invalid RSS cover: ${slug}`);
  const imagePath = cover.startsWith('/') ? cover : `/blog/${slug}/${cover}`;
  const mime = imageTypes[extname(imagePath).toLowerCase()];
  if (!mime) throw new Error(`Unsupported RSS cover: ${slug}`);
  const coverStat = statSync(join(distDir, imagePath.slice(1)));
  if (!coverStat.isFile() || !coverStat.size || !statSync(join(distDir, 'blog', slug, 'index.html')).isFile()) throw new Error(`Missing RSS article or cover: ${slug}`);
  return { slug, published, title, fullHtml, imagePath, mime, bytes: coverStat.size };
}

// Only the explicitly approved Russian articles supplied by the blog generator.
export function renderWeb4HotelRss(articles, distDir, now = new Date()) {
  const items = articles.filter(article => article.web4hotel === true)
    .map(article => itemFor(article, distDir, now)).filter(Boolean)
    .sort((a, b) => +b.published - +a.published || a.slug.localeCompare(b.slug));
  const seen = new Set();
  const entries = items.map(item => {
    if (seen.has(item.slug)) throw new Error(`Duplicate RSS GUID: ${item.slug}`);
    seen.add(item.slug);
    const link = `${siteUrl}/blog/${item.slug}/`;
    const image = `${siteUrl}${item.imagePath}`;
    // Ordinary importers can use description; native article readers can use content:encoded.
    const fullDescription = `<p><img src="${image}" alt=""/></p>\n${item.fullHtml}`;
    return `    <item>\n      <title>${xml(item.title)}</title>\n      <link>${xml(link)}</link>\n      <guid isPermaLink="true">${xml(link)}</guid>\n      <description>${xml(fullDescription)}</description>\n      <content:encoded>${xml(item.fullHtml)}</content:encoded>\n      <pubDate>${item.published.toUTCString()}</pubDate>\n      <enclosure url="${xml(image)}" length="${item.bytes}" type="${item.mime}"/>\n      <media:content url="${xml(image)}" type="${item.mime}" medium="image"/>\n    </item>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:media="http://search.yahoo.com/mrss/" xmlns:content="http://purl.org/rss/1.0/modules/content/">\n  <channel>\n    <title>Web4Hotel — гостиничный маркетинг</title>\n    <link>${siteUrl}/blog/</link>\n    <description>Новости и аналитика гостиничного маркетинга от Власа Фёдорова.</description>\n    <language>ru</language>\n    <atom:link href="${siteUrl}/blog/web4hotel.xml" rel="self" type="application/rss+xml"/>\n${entries.join('\n')}${entries.length ? '\n' : ''}  </channel>\n</rss>\n`;
}
