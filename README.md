# ai-seo

Small zero-dependency JSON-LD schema utility for browser and server rendering workflows.

`ai-seo` focuses on the stable core: build schema.org JSON-LD, inject it into a browser document, or render safe JSON-LD strings on the server.

## Install

```bash
npm install ai-seo
```

## Quick Start

```js
import { addFAQ, initSEO, product } from 'ai-seo';

addFAQ('What is ai-seo?', 'A small JSON-LD helper for SEO schemas.');

const schema = product()
  .name('Example Product')
  .description('A concise product description.')
  .brand('Example Brand')
  .offers({ price: 29, priceCurrency: 'GBP' })
  .build();

initSEO({ schema });
```

## Schema Helpers

```js
import { SchemaHelpers } from 'ai-seo';

const articleSchema = SchemaHelpers.createArticle({
  headline: 'How to Use JSON-LD',
  author: 'Jane Doe',
  publisher: 'Example Publishing',
  datePublished: '2026-01-01T09:00:00.000Z',
  image: 'https://example.com/article.jpg'
});
```

Available helpers:

- `SchemaHelpers.createFAQPage()`
- `SchemaHelpers.createProduct()`
- `SchemaHelpers.createArticle()`
- `SchemaHelpers.createLocalBusiness()`
- `SchemaHelpers.createEvent()`

## Fluent Builder

```js
import { localBusiness } from 'ai-seo';

const businessSchema = localBusiness('Restaurant')
  .name('Example Bistro')
  .address({
    streetAddress: '1 High Street',
    addressLocality: 'London',
    postalCode: 'SW1A 1AA',
    addressCountry: 'GB'
  })
  .telephone('+44 20 0000 0000')
  .openingHours(['Mo-Fr 09:00-17:00'])
  .build();
```

Factory functions:

- `createSchema(type)`
- `product()`
- `article()`
- `organization()`
- `localBusiness(type)`
- `event()`
- `person()`
- `website()`
- `webpage()`

## Browser Injection

```js
import { initSEO, listSchemas, removeAllSchemas } from 'ai-seo';

const element = initSEO({
  schema,
  id: 'product-jsonld',
  validate: true,
  allowDuplicates: false
});

console.log(listSchemas());
removeAllSchemas();
```

`initSEO()` returns the created `<script type="application/ld+json">` element, or `null` outside a browser-like environment.

## Server Rendering

```js
import { SSR, organization } from 'ai-seo';

const schema = organization()
  .name('Example Ltd')
  .url('https://example.com')
  .build();

const scriptTag = SSR.generateScriptTag(schema, { id: 'org-jsonld' });
```

Server helpers:

- `SSR.generateJSONString(schema, pretty)`
- `SSR.generateScriptTag(schema, options)`
- `SSR.generateMultipleScriptTags(schemas, options)`
- `SSR.generateSocialMeta(data)`
- `SSR.frameworks.nextJS.generateHeadContent(schema, socialMeta)`
- `SSR.frameworks.nuxt.generateHeadConfig(schema, socialMeta)`

## Validation

```js
import { validateSchemaEnhanced } from 'ai-seo';

const result = validateSchemaEnhanced(schema, {
  strict: true,
  suggestions: true
});

if (!result.valid) {
  console.log(result.errors, result.warnings);
}
```

## Scripts

```bash
npm test
npm run lint
npm run release:check
```

## Removed From Scope

The package no longer ships unfinished CLI, visual builder, autonomous management, URL scraping, simulated AI search optimization, platform deployment, caching, or performance-monitoring surfaces. Those areas can return later as separate packages once they are implemented and tested properly.

## License

MIT
