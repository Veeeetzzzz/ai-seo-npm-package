import { afterEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import './setup.js';
import {
  SSR,
  SchemaHelpers,
  addFAQ,
  getSchema,
  initSEO,
  listSchemas,
  product,
  removeAllSchemas,
  validateSchemaEnhanced
} from '../index.js';

describe('ai-seo public API', () => {
  afterEach(() => {
    removeAllSchemas();
  });

  it('injects a basic FAQ schema', () => {
    const result = addFAQ('What is this?', 'This is a test.');

    assert.ok(result instanceof HTMLScriptElement);
    assert.equal(result.type, 'application/ld+json');
    assert.equal(result.getAttribute('data-ai-seo'), 'true');

    const schema = JSON.parse(result.textContent);
    assert.equal(schema['@type'], 'FAQPage');
    assert.equal(schema.mainEntity[0].name, 'What is this?');
    assert.equal(schema.mainEntity[0].acceptedAnswer.text, 'This is a test.');
  });

  it('tracks injected schemas and prevents duplicates by default', () => {
    const schema = SchemaHelpers.createProduct({
      name: 'Test Product',
      offers: { price: 19, priceCurrency: 'GBP' }
    });

    const first = initSEO({ schema, id: 'product-schema' });
    const second = initSEO({ schema, id: 'product-schema-copy' });

    assert.equal(first, second);
    assert.equal(listSchemas().length, 1);
    assert.equal(getSchema('product-schema').schema.name, 'Test Product');
  });

  it('builds schemas with the fluent composer', () => {
    const schema = product()
      .name('Composed Product')
      .description('A product built with the fluent API.')
      .brand('VX3')
      .offers({ price: 25, priceCurrency: 'GBP' })
      .rating(4.8, 12)
      .build();

    assert.equal(schema['@type'], 'Product');
    assert.equal(schema.brand.name, 'VX3');
    assert.equal(schema.offers.priceCurrency, 'GBP');
    assert.equal(schema.aggregateRating.ratingValue, 4.8);
  });

  it('generates escaped server-rendered JSON-LD', () => {
    const schema = SchemaHelpers.createArticle({
      headline: '</script><script>alert(1)</script>',
      author: 'Jane Doe'
    });

    const script = SSR.generateScriptTag(schema, { id: 'article-jsonld' });

    assert.match(script, /id="article-jsonld"/);
    assert.doesNotMatch(script, /<\/script><script>/);
    assert.match(script, /\\u003C\/script\\u003E/);
  });

  it('validates required schema basics', () => {
    const result = validateSchemaEnhanced({ '@type': 'Product' }, { strict: true });

    assert.equal(result.valid, false);
    assert.deepEqual(result.errors, ['Schema must include @context.']);
    assert.match(result.warnings.join('\n'), /Product should include a name/);
  });
});
