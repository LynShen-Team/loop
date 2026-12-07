// Shared by the page watchers (prices/scripts/watch.mjs, plans/scripts/watch.mjs).
//
// Most pages are rendered in a browser. Some official sources are not web pages: JSON APIs (OpenRouter, DeepInfra,
// the Azure Retail Prices API, ...) and price files that the server sends as a download (the AWS Price List). A
// browser shows those as one huge line of JSON, or refuses with "Download is starting". These are read with plain
// HTTP instead, and JSON is turned into stable, sorted text: one line per model or price with only the price fields,
// so a snapshot changes only when a price, or the list of priced models, changes.

const MAX_PAGES = 10;
const MAX_LINE = 1000;

// API endpoints and data files are fetched without a browser first. Markdown and HTML docs keep the browser path
// (it already reads them, and switching would change their snapshots).
export function looksStructured(url) {
  const u = new URL(url);
  if (/\.(md|txt|html?)$/i.test(u.pathname)) return false;
  return /\.(json|csv)$/i.test(u.pathname) || /(^|\/)api(\/|$)/i.test(u.pathname) || /^api\./i.test(u.hostname);
}

export class FetchError extends Error {}

// GET a URL without a browser. Returns { contentType, text }. Non-2xx statuses throw with a short body excerpt,
// so a region block ("HTTP 403: 抱歉，您当前区域不支持访问") is reported in words, not as a timeout.
export async function plainGet(url, { ua, timeout = 60000 } = {}) {
  const res = await fetch(url, {
    headers: { 'user-agent': ua, accept: 'application/json, text/plain, */*', 'accept-language': 'en-US,en;q=0.9,zh-CN;q=0.8' },
    redirect: 'follow',
    signal: AbortSignal.timeout(timeout),
  });
  const contentType = (res.headers.get('content-type') || '').toLowerCase();
  const text = await res.text();
  if (!res.ok) {
    const excerpt = /html/.test(contentType) ? '' : text.replace(/\s+/g, ' ').trim().slice(0, 120);
    throw new FetchError(`HTTP ${res.status}${excerpt ? `: ${excerpt}` : ''}`);
  }
  return { contentType, text };
}

function isHtml(contentType, text) {
  return /html/.test(contentType) || /^\s*<(!doctype|html|head|body)\b/i.test(text.slice(0, 200));
}

function parseJson(contentType, text) {
  if (!/json/.test(contentType) && !/^\s*[[{]/.test(text)) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

// Read a page without a browser.
//   { html: true }    the server sent an ordinary web page; render it in the browser instead
//   { lines: [...] }  JSON, already turned into snapshot lines
//   { text: '...' }   plain text or markdown, for the watcher's own line filter
export async function readPlain(url, { ua, timeout } = {}) {
  const first = await plainGet(url, { ua, timeout });
  if (isHtml(first.contentType, first.text)) return { html: true };
  let data = parseJson(first.contentType, first.text);
  if (data === undefined) return { text: first.text };
  // Azure Retail Prices API: 1,000 items per page, the rest behind NextPageLink.
  for (let n = 1; data && Array.isArray(data.Items) && typeof data.NextPageLink === 'string' && data.NextPageLink; n++) {
    if (n >= MAX_PAGES) throw new FetchError(`more than ${MAX_PAGES} pages of results; narrow the URL's $filter`);
    const next = await plainGet(data.NextPageLink, { ua, timeout });
    const more = JSON.parse(next.text);
    data = { ...more, Items: [...data.Items, ...(more.Items || [])] };
  }
  return { lines: structuredLines(data) };
}

// ---------- JSON -> lines ----------

const PRICE_KEY = /pric|cost|fee|discount/i;
const ID_KEYS = ['id', 'model_name', 'model', 'slug', 'name'];

function fmt(v) {
  if (typeof v === 'number') return String(v);
  if (typeof v === 'string') return v.replace(/\s+/g, ' ').trim();
  return JSON.stringify(v);
}

// "49.5000000000" -> "49.5"; leaves other strings alone.
function num(v) {
  const n = Number(v);
  return typeof v === 'string' && v.trim() !== '' && Number.isFinite(n) ? String(n) : fmt(v);
}

// Leaves under any key that looks like a price (pricing, price, retailPrice, cents_per_..., discount...), as
// [path, value] pairs. Empty values are dropped so a field that only exists as null does not create noise.
function priceLeaves(obj, path = [], inPrice = false, out = []) {
  if (obj === null || obj === undefined || obj === '') return out;
  if (Array.isArray(obj)) {
    if (!obj.length) return out;
    obj.forEach((v, i) => priceLeaves(v, [...path, i], inPrice, out));
    return out;
  }
  if (typeof obj === 'object') {
    for (const k of Object.keys(obj).sort()) priceLeaves(obj[k], [...path, k], inPrice || PRICE_KEY.test(k), out);
    return out;
  }
  if (inPrice) out.push([path, obj]);
  return out;
}

function pathText(path) {
  return path.map((p, i) => (typeof p === 'number' ? `[${p}]` : i ? `.${p}` : p)).join('');
}

function finish(lines) {
  const out = [...new Set(lines.map((l) => (l.length > MAX_LINE ? l.slice(0, MAX_LINE) + ' …' : l)))].sort();
  if (!out.length) throw new FetchError('JSON loaded but no price fields found — API changed or empty');
  return out;
}

// AWS Price List offer file: one line per price dimension.
function awsOfferLines(data) {
  const lines = [];
  for (const [sku, terms] of Object.entries(data.terms?.OnDemand || {})) {
    const a = data.products?.[sku]?.attributes || {};
    const who = [a.provider, a.model || a.servicename].filter(Boolean).join(' ');
    for (const term of Object.values(terms)) {
      for (const d of Object.values(term.priceDimensions || {})) {
        const prices = Object.entries(d.pricePerUnit || {}).map(([cur, v]) => `${cur} ${num(v)}`).join(' ');
        const desc = String(d.description || '').split('|').pop().trim();
        const range = d.beginRange && d.beginRange !== '0' ? ` from ${d.beginRange}` : '';
        lines.push([who, a.feature, a.inferenceType, desc, a.usagetype].filter(Boolean).join(' | ') + ` | ${prices} per ${d.unit}${range}`);
      }
    }
  }
  return lines;
}

// Azure Retail Prices API: one line per meter.
function azureRetailLines(data) {
  return data.Items.map((i) => {
    const tier = i.tierMinimumUnits ? ` from ${i.tierMinimumUnits}` : '';
    const region = i.armRegionName ? ` | ${i.armRegionName}` : '';
    return `${i.productName} | ${i.skuName} | ${i.meterName} | ${i.type}${region} | ${i.currencyCode} ${i.retailPrice} per ${i.unitOfMeasure}${tier}`;
  });
}

// The list of records in a JSON document: the document itself if it is an array of objects, else the first
// array-of-objects property (data, models, items, ...).
function records(data) {
  const isRecords = (v) => Array.isArray(v) && v.length && v.every((x) => x && typeof x === 'object' && !Array.isArray(x));
  if (isRecords(data)) return data;
  if (data && typeof data === 'object') {
    for (const k of ['data', 'models', 'items', 'Items', 'results']) if (isRecords(data[k])) return data[k];
    // { code: 0, data: { ...one model... } } and similar wrappers are handled as a single object.
  }
  return null;
}

export function structuredLines(data) {
  if (data && typeof data === 'object' && data.offerCode && data.terms && data.products) return finish(awsOfferLines(data));
  if (data && Array.isArray(data.Items) && data.Items.some((i) => i && 'retailPrice' in i)) return finish(azureRetailLines(data));
  const recs = records(data);
  if (recs) {
    const lines = [];
    for (const r of recs) {
      const id = ID_KEYS.map((k) => r[k]).find((v) => typeof v === 'string' && v) ?? '?';
      const leaves = priceLeaves(r).map(([p, v]) => {
        const rel = p[0] === 'pricing' || p[0] === 'price' ? p.slice(1) : p;
        return `${pathText(rel) || p[0]}=${fmt(v)}`;
      });
      if (leaves.length) lines.push(`${id} | ${leaves.join(' ')}`);
    }
    return finish(lines);
  }
  // A single object (one model's detail): one line per price field.
  return finish(priceLeaves(data).map(([p, v]) => `${pathText(p)} = ${fmt(v)}`));
}
