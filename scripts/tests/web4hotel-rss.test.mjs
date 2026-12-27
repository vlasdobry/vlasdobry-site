import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { renderWeb4HotelRss } from '../web4hotel-rss.mjs';

const now = new Date('2026-12-27T18:00:00Z');
const article = { slug: 'hotel-news', title: 'Отели & «новости» <тест>', description: 'Коротко & по делу.', fullHtml: '<h2>Что изменится</h2>\n<p>Первый абзац &amp; второй.</p>\n<ol><li>Проверить.</li></ol>\n<p>Последний абзац.</p>', date: '2026-12-27', dateModified: '2026-12-28', cover: 'site-cover.jpg', web4hotelCover: 'cover.jpg', web4hotel: true };
function fixture(t) {
  const dist = mkdtempSync(join(tmpdir(), 'web4hotel-rss-'));
  t.after(() => rmSync(dist, { recursive: true, force: true }));
  mkdirSync(join(dist, 'blog', article.slug), { recursive: true });
  writeFileSync(join(dist, 'blog', article.slug, 'index.html'), '<html>test</html>');
  writeFileSync(join(dist, 'blog', article.slug, 'cover.jpg'), Buffer.from([255, 216, 255, 217]));
  return dist;
}

test('empty and unapproved articles never emit items', t => {
  const dist = fixture(t);
  const rss = renderWeb4HotelRss([{ ...article, web4hotel: undefined }, { ...article, web4hotel: false }, { ...article, web4hotel: 'true' }], dist, now);
  assert.match(rss, /<rss version="2\.0"/);
  assert.doesNotMatch(rss, /<item>/);
});
test('approved items escape XML, use canonical stable GUID and date with real cover enclosure', t => {
  const dist = fixture(t);
  const rss = renderWeb4HotelRss([article], dist, now);
  assert.match(rss, /Отели &amp; «новости» &lt;тест&gt;/);
  assert.match(rss, /xmlns:content="http:\/\/purl.org\/rss\/1.0\/modules\/content\/"/);
  assert.match(rss, /<description>&lt;p&gt;&lt;img src=&quot;https:\/\/vlasdobry\.ru\/blog\/hotel-news\/cover\.jpg&quot;/);
  assert.match(rss, /<description>[\s\S]*Первый абзац &amp;amp; второй\.[\s\S]*Последний абзац\.[\s\S]*<\/description>/);
  assert.match(rss, /<content:encoded>&lt;h2&gt;Что изменится&lt;\/h2&gt;[\s\S]*&lt;li&gt;Проверить\.&lt;\/li&gt;[\s\S]*Последний абзац\.[\s\S]*<\/content:encoded>/);
  assert.doesNotMatch(rss, /Коротко &amp; по делу/);
  assert.match(rss, /<guid isPermaLink="true">https:\/\/vlasdobry\.ru\/blog\/hotel-news\/<\/guid>/);
  assert.match(rss, /<pubDate>Sun, 27 Dec 2026 00:00:00 GMT<\/pubDate>/);
  assert.match(rss, /<enclosure url="https:\/\/vlasdobry\.ru\/blog\/hotel-news\/cover\.jpg" length="4" type="image\/jpeg"\/>/);
  assert.equal(rss, renderWeb4HotelRss([{ ...article, dateModified: '2027-01-03' }], dist, now));
});
test('future articles and unapproved archive do not leak', t => {
  const dist = fixture(t);
  const rss = renderWeb4HotelRss([{ ...article, date: '2027-01-01' }, { ...article, web4hotel: false }], dist, now);
  assert.doesNotMatch(rss, /<item>/);
});
test('invalid dates, invalid paths, missing output and duplicate GUIDs fail rather than emit broken posts', t => {
  const dist = fixture(t);
  for (const bad of [{ date: '2026-02-31' }, { slug: '../secret' }, { web4hotelCover: '../secret.jpg' }, { web4hotelCover: 'missing.jpg' }, { web4hotelCover: undefined }, { web4hotelCover: 'site-cover.jpg' }, { web4hotelCover: 'cover.jpg', cover: 'cover.jpg' }, { title: '' }, { fullHtml: '' }, { fullHtml: undefined }, { slug: 'missing-article' }]) {
    assert.throws(() => renderWeb4HotelRss([{ ...article, ...bad }], dist, now));
  }
  assert.throws(() => renderWeb4HotelRss([article, article], dist, now));
});

test('native article supplies the formatted full body via both description and content:encoded', t => {
  const dist = fixture(t);
  const html = '<p>Первый абзац.</p>\n<h2>Что изменится</h2>\n<ol><li><strong>Проверить.</strong></li></ol>\n<figure><img src="https://vlasdobry.ru/blog/hotel-news/metrics.jpg" alt="Схема"><figcaption>Подпись.</figcaption></figure>\n<p>Последний абзац.</p>';
  const rss = renderWeb4HotelRss([{ ...article, fullHtml: html, web4hotelFormat: 'article' }], dist, now);
  const [description, content] = [
    rss.split('<item>')[1].match(/<description>([\s\S]*?)<\/description>/)[1],
    rss.match(/<content:encoded>([\s\S]*?)<\/content:encoded>/)[1]
  ];
  assert.match(description, /^&lt;p&gt;&lt;img src=&quot;https:\/\/vlasdobry\.ru\/blog\/hotel-news\/cover\.jpg&quot;/);
  assert.match(description, /&lt;h2&gt;Что изменится&lt;\/h2&gt;/);
  assert.match(description, /&lt;ol&gt;&lt;li&gt;&lt;strong&gt;Проверить\.&lt;\/strong&gt;/);
  assert.match(description, /metrics\.jpg[\s\S]*&lt;figcaption&gt;Подпись\.&lt;\/figcaption&gt;[\s\S]*Последний абзац\./);
  assert.match(content, /^&lt;figure&gt;&lt;img src=&quot;https:\/\/vlasdobry\.ru\/blog\/hotel-news\/cover\.jpg&quot;/);
  assert.match(content, /&lt;h2&gt;Что изменится&lt;\/h2&gt;/);
  assert.match(content, /&lt;ol&gt;&lt;li&gt;&lt;strong&gt;Проверить\.&lt;\/strong&gt;/);
  assert.match(content, /metrics\.jpg[\s\S]*&lt;figcaption&gt;Подпись\.&lt;\/figcaption&gt;[\s\S]*Последний абзац\./);
});

test('website and Web4Hotel cover assets are independent; RSS retains the branded URL', t => {
  const dist = fixture(t);
  writeFileSync(join(dist, 'blog', article.slug, 'site-cover.jpg'), Buffer.from([255, 216, 1, 2, 255, 217]));
  const rss = renderWeb4HotelRss([{ ...article, cover: 'site-cover.jpg', web4hotelCover: 'cover.jpg', web4hotelFormat: 'article' }], dist, now);
  assert.doesNotMatch(rss, /site-cover\.jpg/);
  assert.match(rss, /<enclosure url="https:\/\/vlasdobry\.ru\/blog\/hotel-news\/cover\.jpg" length="4"/);
  assert.match(rss, /<media:content url="https:\/\/vlasdobry\.ru\/blog\/hotel-news\/cover\.jpg"/);
});

test('website inline image overrides leave the original RSS markup intact', async () => {
  const { siteImageHtml } = await import('../web4hotel-rss.mjs');
  const original = '<figure><img src="https://vlasdobry.ru/blog/hotel-news/metrics.jpg" alt="Схема"></figure>';
  assert.equal(siteImageHtml(original, 'hotel-news', ['metrics.jpg']), original.replace('/metrics.jpg', '/site-metrics.jpg'));
  assert.equal(siteImageHtml(original, 'hotel-news', undefined), original);
  assert.throws(() => siteImageHtml(original, 'hotel-news', ['../private.jpg']));
});
