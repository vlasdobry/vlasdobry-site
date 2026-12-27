import { existsSync, readFileSync, readdirSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = join(__dirname, '..');
const distDir = join(rootDir, 'dist');

function fail(message) {
  console.error(`SMOKE FAIL: ${message}`);
}

function ok(message) {
  console.log(`SMOKE OK: ${message}`);
}

function mustExist(relativePath) {
  const fullPath = join(distDir, relativePath);
  if (!existsSync(fullPath)) {
    fail(`missing file ${relativePath}`);
    return false;
  }
  ok(`exists ${relativePath}`);
  return true;
}

function mustContain(relativePath, pattern) {
  const fullPath = join(distDir, relativePath);
  if (!existsSync(fullPath)) {
    fail(`missing file ${relativePath}`);
    return false;
  }

  const content = readFileSync(fullPath, 'utf-8');
  if (!content.includes(pattern)) {
    fail(`file ${relativePath} does not contain "${pattern}"`);
    return false;
  }
  ok(`content check ${relativePath}`);
  return true;
}

function mustBundleContain(pattern) {
  const assetsDir = join(distDir, 'assets');
  const bundles = existsSync(assetsDir)
    ? readdirSync(assetsDir).filter(file => file.endsWith('.js'))
    : [];
  const found = bundles.some(file => readFileSync(join(assetsDir, file), 'utf-8').includes(pattern));
  if (!found) {
    fail(`production bundle does not contain "${pattern}"`);
    return false;
  }
  ok(`bundle content check "${pattern}"`);
  return true;
}

function loadBlogSlugs(lang) {
  const blogDataPath = join(distDir, 'blog-data.json');
  if (!existsSync(blogDataPath)) {
    return [];
  }

  const data = JSON.parse(readFileSync(blogDataPath, 'utf-8'));
  const articles = Array.isArray(data[lang]) ? data[lang] : [];
  return articles.map(a => a.slug).filter(Boolean);
}

function run() {
  if (!existsSync(distDir)) {
    fail('dist directory not found, run "npm run build" first');
    process.exit(1);
  }

  let hasErrors = false;

  const coreRoutes = [
    'index.html',
    'en/index.html',
    'services/seo/index.html',
    'en/services/seo/index.html',
    'services/geo/index.html',
    'en/services/geo/index.html',
    'blog/index.html',
    'en/blog/index.html',
    'for-hotels/index.html',
    'en/for-hotels/index.html',
    'for-labs/index.html',
    'en/for-labs/index.html',
    'for-spa/index.html',
    'en/for-spa/index.html',
    'projects/index.html',
    'en/projects/index.html',
  ];

  for (const route of coreRoutes) {
    if (!mustExist(route)) hasErrors = true;
    if (!mustContain(route, '<div id="root"></div>')) hasErrors = true;
  }

  // Статические страницы (без React) — проверяем существование и ключевое содержимое
  const staticRoutes = [
    { route: 'extension/privacy/index.html', marker: 'AI Visibility Checker' },
    { route: 'en/extension/privacy/index.html', marker: 'AI Visibility Checker' },
  ];

  for (const { route, marker } of staticRoutes) {
    if (!mustExist(route)) hasErrors = true;
    if (!mustContain(route, marker)) hasErrors = true;
  }

  const widgetReliabilityMarkers = [
    'Проверено',
    'Checked',
    'Некоторые параметры не удалось проверить; они не повлияли на оценку',
    'Some parameters could not be checked; they did not affect the score',
    'Не удалось проверить сайт сейчас. Повторите попытку — это не означает, что сайт работает медленно.',
    'Could not check the website right now. Try again — this does not mean the website is slow.',
  ];
  for (const marker of widgetReliabilityMarkers) {
    if (!mustBundleContain(marker)) hasErrors = true;
  }

  if (!mustExist('blog/web4hotel.xml')) hasErrors = true;
  if (!mustContain('blog/web4hotel.xml', '<rss version="2.0"')) hasErrors = true;
  if (!mustContain('blog/web4hotel.xml', 'https://vlasdobry.ru/blog/web4hotel.xml')) hasErrors = true;

  const ruSlugs = loadBlogSlugs('ru');
  const enSlugs = loadBlogSlugs('en');

  if (ruSlugs.length === 0 || enSlugs.length === 0) {
    fail('blog slugs not found in dist/blog-data.json');
    hasErrors = true;
  } else {
    const ruRoute = `blog/${ruSlugs[0]}/index.html`;
    const enRoute = `en/blog/${enSlugs[0]}/index.html`;
    if (!mustExist(ruRoute)) hasErrors = true;
    if (!mustExist(enRoute)) hasErrors = true;
    if (!mustContain(ruRoute, '<div id="root"></div>')) hasErrors = true;
    if (!mustContain(enRoute, '<div id="root"></div>')) hasErrors = true;
  }

  if (hasErrors) {
    process.exit(1);
  }

  console.log('SMOKE PASS: all route checks succeeded');
}

run();
