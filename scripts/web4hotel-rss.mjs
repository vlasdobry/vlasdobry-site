import { statSync } from 'node:fs';
import { join, extname } from 'node:path';

const siteUrl = 'https://vlasdobry.ru';
const imageTypes = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif' };
const xml = value => String(value).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\uFFFE\uFFFF]/g, '').replace(/[&<>"']/g, x => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[x]);

// Legacy branded illustrations remain available for the unchanged RSS body;
// the personal website renders the separately supplied neutral diagrams.
export function siteImageHtml(html, slug, names) {
  if (names === undefined) return html;
  if (!Array.isArray(names) || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new Error('Invalid site image overrides');
  for (const name of names) {
    if (typeof name !== 'string' || !/^[a-zA-Z0-9_-]+\.(?:jpg|jpeg|png|webp|gif)$/i.test(name)) throw new Error(`Invalid site image: ${slug}`);
    const base = `${siteUrl}/blog/${slug}/`;
    const before = `src="${base}${name}"`;
    if (!html.includes(before)) throw new Error(`Site image not found: ${slug}/${name}`);
    html = html.replaceAll(before, `src="${base}site-${name}"`);
  }
  return html;
}

function itemFor(article, distDir, now) {
  const { slug, title, description, fullHtml, date, cover, web4hotelCover, web4hotelFormat } = article;
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error(`Invalid RSS date: ${slug}`);
  const published = new Date(`${date}T00:00:00Z`);
  if (!Number.isFinite(+published) || published.toISOString().slice(0, 10) !== date) throw new Error(`Invalid RSS date: ${slug}`);
  if (+published > +now) return null;
  if (typeof slug !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new Error('Invalid RSS slug');
  if (typeof title !== 'string' || !title.trim() || typeof description !== 'string' || !description.trim()) throw new Error(`Missing RSS title or description: ${slug}`);
  if (typeof fullHtml !== 'string' || !fullHtml.trim()) throw new Error(`Missing full RSS article: ${slug}`);
  if (typeof web4hotelCover !== 'string' || !/^[a-zA-Z0-9_-]+\.(?:jpg|jpeg|png|webp|gif)$/i.test(web4hotelCover) || cover === web4hotelCover || cover === `/blog/${slug}/${web4hotelCover}`) throw new Error(`Invalid or shared Web4Hotel cover: ${slug}`);
  const imagePath = `/blog/${slug}/${web4hotelCover}`;
  const mime = imageTypes[extname(imagePath).toLowerCase()];
  if (!mime) throw new Error(`Unsupported RSS cover: ${slug}`);
  const coverStat = statSync(join(distDir, imagePath.slice(1)));
  if (!coverStat.isFile() || !coverStat.size || !statSync(join(distDir, 'blog', slug, 'index.html')).isFile()) throw new Error(`Missing RSS article or cover: ${slug}`);
  if (web4hotelFormat !== undefined && web4hotelFormat !== 'article') throw new Error(`Invalid RSS format: ${slug}`);
  return { slug, published, title, fullHtml, web4hotelFormat, imagePath, mime, bytes: coverStat.size };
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
    // VK native articles were observed to use description rather than content:encoded.
    // Put the entire semantic HTML body in both fields; preserve the legacy cover prefix.
    const coverHtml = `<p><img src="${image}" alt=""/></p>`;
    const nativeArticle = item.web4hotelFormat === 'article';
    const fullDescription = `${coverHtml}\n${item.fullHtml}`;
    const content = nativeArticle ? `<figure><img src="${image}" alt="${xml(item.title)}"/></figure>\n${item.fullHtml}` : item.fullHtml;
    return `    <item>\n      <title>${xml(item.title)}</title>\n      <link>${xml(link)}</link>\n      <guid isPermaLink="true">${xml(link)}</guid>\n      <description>${xml(fullDescription)}</description>\n      <content:encoded>${xml(content)}</content:encoded>\n      <pubDate>${item.published.toUTCString()}</pubDate>\n      <enclosure url="${xml(image)}" length="${item.bytes}" type="${item.mime}"/>\n      <media:content url="${xml(image)}" type="${item.mime}" medium="image"/>\n    </item>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:media="http://search.yahoo.com/mrss/" xmlns:content="http://purl.org/rss/1.0/modules/content/">\n  <channel>\n    <title>Web4Hotel — маркетинг отелей</title>\n    <link>${siteUrl}/blog/</link>\n    <description>Новости индустрии, продажи, аналитика и технологии гостиничного бизнеса.</description>\n    <language>ru</language>\n    <atom:link href="${siteUrl}/blog/web4hotel.xml" rel="self" type="application/rss+xml"/>\n${entries.join('\n')}${entries.length ? '\n' : ''}  </channel>\n</rss>\n`;
}
