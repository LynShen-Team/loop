import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { looksStructured, structuredLines, readPlain } from './watch-fetch.mjs';

test('looksStructured: API endpoints and data files, not docs', () => {
  for (const u of [
    'https://openrouter.ai/api/v1/models',
    'https://api.deepinfra.com/models/list',
    'https://api.reka.ai/v1/site/chat-models',
    'https://maas.xfyun.cn/api/v1/gpt-finetune/model/2628905721051136',
    "https://prices.azure.com/api/retail/prices?$filter=serviceName%20eq%20%27Foundry%20Models%27",
    'https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AmazonBedrockFoundationModels/current/us-east-1/index.json',
  ])
    assert.equal(looksStructured(u), true, u);
  for (const u of [
    'https://openai.com/api/pricing/',
    'https://docs.liquid.ai/api/models.md',
    'https://console.upstage.ai/docs/models/solar-mini-4-5.md',
    'https://www.trae.cn/pricing',
  ])
    assert.equal(looksStructured(u), u === 'https://openai.com/api/pricing/', u);
});

test('model list (OpenRouter / Reka shape): one sorted line per model, price fields only', () => {
  const lines = structuredLines({
    data: [
      { id: 'z/model', name: 'Z', created: 1796352012, context_length: 1048576, pricing: { prompt: '0.000001', completion: '0.000004', input_cache_read: null } },
      { id: 'a/model', name: 'A', description: 'changes often 123', pricing: { prompt: '0', completion: '0', overrides: [{ prompt: '0.5' }] } },
      { id: 'no/price', name: 'free text only' },
    ],
  });
  assert.deepEqual(lines, ['a/model | completion=0 overrides[0].prompt=0.5 prompt=0', 'z/model | completion=0.000004 prompt=0.000001']);
});

test('top-level array (DeepInfra shape) keys by model_name', () => {
  const lines = structuredLines([
    { model_name: 'deepseek-ai/DeepSeek-V3.2', mmlu: 88, pricing: { type: 'tokens', cents_per_input_token: 2.6e-5, cents_per_output_token: 3.8e-5, discount: null } },
  ]);
  assert.deepEqual(lines, ['deepseek-ai/DeepSeek-V3.2 | cents_per_input_token=0.000026 cents_per_output_token=0.000038 type=tokens']);
});

test('single object (iFlytek model detail): one line per price field', () => {
  const lines = structuredLines({
    code: 0,
    data: {
      cnt: 135257,
      name: 'Spark-X2.6',
      discountEndTime: 1798682435721,
      price: { inferencePrice: { inTokensPrice: 0.9, inTokensOrigPrice: 1.5, inTokensUnit: '元/百万tokens', noCacheTokensUnit: '' } },
    },
  });
  assert.deepEqual(lines, [
    'data.discountEndTime = 1798682435721',
    'data.price.inferencePrice.inTokensOrigPrice = 1.5',
    'data.price.inferencePrice.inTokensPrice = 0.9',
    'data.price.inferencePrice.inTokensUnit = 元/百万tokens',
  ]);
});

test('Azure Retail Prices items: one line per meter', () => {
  const item = { currencyCode: 'USD', tierMinimumUnits: 0, retailPrice: 16.5, armRegionName: 'eastus2', meterName: '5.4 opt Dz 1M Tokens', productName: 'Azure OpenAI GPT5', skuName: '5.4 opt Dz', unitOfMeasure: '1M', type: 'Consumption', effectiveStartDate: '2026-03-01T00:00:00Z' };
  assert.deepEqual(structuredLines({ Items: [item, item], NextPageLink: null }), [
    'Azure OpenAI GPT5 | 5.4 opt Dz | 5.4 opt Dz 1M Tokens | Consumption | eastus2 | USD 16.5 per 1M',
  ]);
});

test('AWS Price List offer file: one line per price dimension', () => {
  const lines = structuredLines({
    offerCode: 'AmazonBedrockFoundationModels',
    publicationDate: '2026-12-03T07:45:12Z',
    products: { SKU1: { attributes: { provider: 'Cohere', model: 'Command', feature: 'Provisioned Throughput Inference', inferenceType: 'Model units', usagetype: 'USE1-MP:X' } } },
    terms: { OnDemand: { SKU1: { 'SKU1.T': { priceDimensions: { 'SKU1.T.R': { description: 'AWS Marketplace software usage|us-east-1|Hourly Price', beginRange: '0', unit: 'hour', pricePerUnit: { USD: '49.5000000000' } } } } } } },
  });
  assert.deepEqual(lines, ['Cohere Command | Provisioned Throughput Inference | Model units | Hourly Price | USE1-MP:X | USD 49.5 per hour']);
});

test('JSON without price fields is an error, not an empty snapshot', () => {
  assert.throws(() => structuredLines({ data: [{ id: 'x', name: 'y' }] }), /no price fields/);
});

test('readPlain: JSON, Azure paging, downloads, HTML and HTTP errors', async () => {
  const server = createServer((req, res) => {
    const u = new URL(req.url, 'http://x');
    const base = `http://127.0.0.1:${server.address().port}`;
    if (u.pathname === '/models') return res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ data: [{ id: 'm', pricing: { prompt: '1' } }] }));
    if (u.pathname === '/azure') {
      const page = Number(u.searchParams.get('skip') || 0);
      const item = { productName: 'P', skuName: `S${page}`, meterName: 'M', type: 'Consumption', currencyCode: 'USD', retailPrice: page + 1, unitOfMeasure: '1M', tierMinimumUnits: 0 };
      return res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ Items: [item], NextPageLink: page < 1 ? `${base}/azure?skip=${page + 1}` : null }));
    }
    if (u.pathname === '/offer.json') return res.writeHead(200, { 'content-type': 'application/octet-stream', 'content-disposition': 'attachment' }).end(JSON.stringify({ data: [{ id: 'f', price: 2 }] }));
    if (u.pathname === '/page') return res.writeHead(200, { 'content-type': 'text/html' }).end('<!doctype html><p>hi</p>');
    if (u.pathname === '/blocked') return res.writeHead(403, { 'content-type': 'application/octet-stream' }).end('抱歉，您当前区域不支持访问');
    res.writeHead(404).end();
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    assert.deepEqual(await readPlain(`${base}/models`, { ua: 't' }), { lines: ['m | prompt=1'] });
    assert.deepEqual(await readPlain(`${base}/azure`, { ua: 't' }), {
      lines: ['P | S0 | M | Consumption | USD 1 per 1M', 'P | S1 | M | Consumption | USD 2 per 1M'],
    });
    assert.deepEqual(await readPlain(`${base}/offer.json`, { ua: 't' }), { lines: ['f | price=2'] });
    assert.deepEqual(await readPlain(`${base}/page`, { ua: 't' }), { html: true });
    await assert.rejects(readPlain(`${base}/blocked`, { ua: 't' }), /HTTP 403: 抱歉，您当前区域不支持访问/);
  } finally {
    server.close();
  }
});
