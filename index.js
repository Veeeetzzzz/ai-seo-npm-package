const SCHEMA_CONTEXT = 'https://schema.org';
const SCHEMA_ATTRIBUTE = 'data-ai-seo';

const schemaRegistry = new Map();
let schemaCounter = 0;

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function clone(value) {
  return value === undefined ? undefined : JSON.parse(JSON.stringify(value));
}

function clean(value) {
  if (Array.isArray(value)) {
    return value.map(clean).filter(item => item !== undefined);
  }

  if (!isPlainObject(value)) {
    return value === undefined ? undefined : value;
  }

  const output = {};
  for (const [key, item] of Object.entries(value)) {
    const cleaned = clean(item);
    if (cleaned !== undefined) {
      output[key] = cleaned;
    }
  }
  return output;
}

function asArray(value) {
  if (value === undefined || value === null) {
    return undefined;
  }
  return Array.isArray(value) ? value : [value];
}

function typedValue(value, type, key = 'name') {
  if (value === undefined || value === null || value === '') {
    return undefined;
  }

  if (typeof value === 'string') {
    return { '@type': type, [key]: value };
  }

  return value;
}

function schemaBase(type, properties = {}) {
  return clean({
    '@context': SCHEMA_CONTEXT,
    '@type': type,
    ...properties
  });
}

function normalizeSchema(options = {}) {
  if (options.schema) {
    const schema = { ...options.schema };
    if (!schema['@context']) {
      schema['@context'] = SCHEMA_CONTEXT;
    }
    return clean(schema);
  }

  if (options.pageType && options.pageType !== 'FAQPage' && !options.questionType && !options.answerType) {
    return schemaBase(options.pageType);
  }

  return SchemaHelpers.createFAQPage({
    question: options.questionType,
    answer: options.answerType
  });
}

function isBrowserEnvironment() {
  return typeof document !== 'undefined'
    && typeof document.createElement === 'function'
    && (document.head || document.body || document.documentElement);
}

function stableCopy(value) {
  if (Array.isArray(value)) {
    return value.map(stableCopy);
  }

  if (isPlainObject(value)) {
    return Object.keys(value)
      .sort()
      .reduce((result, key) => {
        result[key] = stableCopy(value[key]);
        return result;
      }, {});
  }

  return value;
}

function fingerprint(schema) {
  return JSON.stringify(stableCopy(schema));
}

function pruneRegistry() {
  if (!isBrowserEnvironment()) {
    return;
  }

  for (const [id, entry] of schemaRegistry.entries()) {
    if (!entry.element.isConnected) {
      schemaRegistry.delete(id);
    }
  }
}

function findRegisteredSchema(schema) {
  pruneRegistry();
  const schemaFingerprint = fingerprint(schema);
  for (const entry of schemaRegistry.values()) {
    if (entry.fingerprint === schemaFingerprint) {
      return entry.element;
    }
  }
  return null;
}

function createSchemaId(id) {
  if (id) {
    return id;
  }

  schemaCounter += 1;
  return `ai-seo-${Date.now()}-${schemaCounter}`;
}

function dispatchAnalytics(schema, action, analytics) {
  const event = {
    action,
    schema_type: schema['@type'],
    timestamp: new Date().toISOString()
  };

  if (typeof analytics === 'function') {
    analytics(event);
    return;
  }

  if (analytics === true && typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    const EventConstructor = typeof CustomEvent === 'function' ? CustomEvent : window.CustomEvent;
    if (typeof EventConstructor === 'function') {
      window.dispatchEvent(new EventConstructor('ai-seo:schema', { detail: event }));
    }
  }
}

function escapeJsonForHtml(json) {
  return json
    .replace(/</g, '\\u003C')
    .replace(/>/g, '\\u003E')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function escapeAttribute(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function recommendationFor(schemaType) {
  const suggestions = {
    FAQPage: [
      'Use direct, answerable questions.',
      'Keep each answer focused on one topic.'
    ],
    Product: [
      'Include name, description, image, brand, offers, and aggregateRating where available.',
      'Use absolute image and offer URLs.'
    ],
    Article: [
      'Include headline, author, publisher, datePublished, and image.',
      'Keep date values in ISO 8601 format.'
    ],
    LocalBusiness: [
      'Include name, address, telephone, openingHours, and geo when available.',
      'Use a specific LocalBusiness subtype when possible.'
    ],
    Event: [
      'Include name, startDate, location, eventStatus, and offers where relevant.',
      'Use ISO 8601 dates for event timing.'
    ],
    Organization: [
      'Include name, url, logo, and sameAs profiles.'
    ],
    WebSite: [
      'Include name, url, and potentialAction for site search when available.'
    ]
  };

  return suggestions[schemaType] || [
    'Include a clear name or headline.',
    'Prefer complete, specific schema.org properties over vague metadata.'
  ];
}

function requiredChecks(schema) {
  const type = schema['@type'];
  const checks = {
    FAQPage: [
      {
        ok: Array.isArray(schema.mainEntity) && schema.mainEntity.length > 0,
        message: 'FAQPage should include at least one mainEntity question.'
      }
    ],
    Product: [
      { ok: Boolean(schema.name), message: 'Product should include a name.' },
      { ok: Boolean(schema.offers), message: 'Product should include offers when price data is available.' }
    ],
    Article: [
      { ok: Boolean(schema.headline || schema.name), message: 'Article should include a headline or name.' },
      { ok: Boolean(schema.author), message: 'Article should include author data.' }
    ],
    LocalBusiness: [
      { ok: Boolean(schema.name), message: 'LocalBusiness should include a name.' },
      { ok: Boolean(schema.address), message: 'LocalBusiness should include an address.' }
    ],
    Event: [
      { ok: Boolean(schema.name), message: 'Event should include a name.' },
      { ok: Boolean(schema.startDate), message: 'Event should include a startDate.' },
      { ok: Boolean(schema.location), message: 'Event should include a location.' }
    ]
  };

  return checks[type] || [];
}

export const SchemaHelpers = {
  createFAQPage({ question, answer, questions } = {}) {
    const entries = questions || [{ question, answer }];
    const mainEntity = entries
      .filter(item => item && item.question && item.answer)
      .map(item => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.answer
        }
      }));

    return schemaBase('FAQPage', { mainEntity });
  },

  createProduct({
    name,
    description,
    image,
    brand,
    offers,
    aggregateRating,
    review,
    sku,
    mpn,
    gtin,
    ...additionalProperties
  } = {}) {
    return schemaBase('Product', {
      name,
      description,
      image: asArray(image),
      brand: typedValue(brand, 'Brand'),
      offers: offers ? { '@type': 'Offer', priceCurrency: 'USD', availability: 'https://schema.org/InStock', ...offers } : undefined,
      aggregateRating: aggregateRating ? { '@type': 'AggregateRating', ...aggregateRating } : undefined,
      review: asArray(review)?.map(item => ({ '@type': 'Review', ...item })),
      sku,
      mpn,
      gtin,
      ...additionalProperties
    });
  },

  createArticle({
    headline,
    description,
    author,
    datePublished,
    dateModified,
    image,
    publisher,
    url,
    wordCount,
    articleSection,
    keywords,
    ...additionalProperties
  } = {}) {
    return schemaBase('Article', {
      headline,
      description,
      author: typedValue(author, 'Person'),
      datePublished,
      dateModified,
      image: asArray(image),
      publisher: typedValue(publisher, 'Organization'),
      url,
      wordCount,
      articleSection,
      keywords: asArray(keywords),
      ...additionalProperties
    });
  },

  createLocalBusiness({
    name,
    description,
    address,
    telephone,
    openingHours,
    url,
    image,
    priceRange,
    aggregateRating,
    geo,
    businessType = 'LocalBusiness',
    ...additionalProperties
  } = {}) {
    return schemaBase(businessType, {
      name,
      description,
      address: typedValue(address, 'PostalAddress', 'streetAddress'),
      telephone,
      openingHours: asArray(openingHours),
      url,
      image: asArray(image),
      priceRange,
      aggregateRating: aggregateRating ? { '@type': 'AggregateRating', ...aggregateRating } : undefined,
      geo: geo ? { '@type': 'GeoCoordinates', ...geo } : undefined,
      ...additionalProperties
    });
  },

  createEvent({
    name,
    description,
    startDate,
    endDate,
    location,
    organizer,
    offers,
    image,
    url,
    eventStatus = 'https://schema.org/EventScheduled',
    eventAttendanceMode,
    ...additionalProperties
  } = {}) {
    return schemaBase('Event', {
      name,
      description,
      startDate,
      endDate,
      location: typedValue(location, 'Place'),
      organizer: typedValue(organizer, 'Organization'),
      offers: asArray(offers)?.map(item => ({ '@type': 'Offer', ...item })),
      image: asArray(image),
      url,
      eventStatus,
      eventAttendanceMode,
      ...additionalProperties
    });
  }
};

export class SchemaComposer {
  constructor(type = 'Thing') {
    this.schema = {
      '@context': SCHEMA_CONTEXT,
      '@type': type
    };
  }

  set(property, value) {
    this.schema[property] = value;
    return this;
  }

  name(value) {
    return this.set('name', value);
  }

  description(value) {
    return this.set('description', value);
  }

  url(value) {
    return this.set('url', value);
  }

  image(value) {
    return this.set('image', asArray(value));
  }

  address(value) {
    return this.set('address', typedValue(value, 'PostalAddress', 'streetAddress'));
  }

  telephone(value) {
    return this.set('telephone', value);
  }

  email(value) {
    return this.set('email', value);
  }

  brand(value) {
    return this.set('brand', typedValue(value, 'Brand'));
  }

  offers(value) {
    const offers = asArray(value)?.map(item => ({ '@type': 'Offer', ...item }));
    return this.set('offers', Array.isArray(value) ? offers : offers?.[0]);
  }

  author(value) {
    return this.set('author', typedValue(value, 'Person'));
  }

  publisher(value) {
    return this.set('publisher', typedValue(value, 'Organization'));
  }

  datePublished(value) {
    return this.set('datePublished', value);
  }

  dateModified(value) {
    return this.set('dateModified', value);
  }

  keywords(value) {
    return this.set('keywords', asArray(value));
  }

  startDate(value) {
    return this.set('startDate', value);
  }

  endDate(value) {
    return this.set('endDate', value);
  }

  location(value) {
    return this.set('location', typedValue(value, 'Place'));
  }

  organizer(value) {
    return this.set('organizer', typedValue(value, 'Organization'));
  }

  rating(ratingValue, reviewCount, bestRating = 5, worstRating = 1) {
    return this.set('aggregateRating', {
      '@type': 'AggregateRating',
      ratingValue,
      reviewCount,
      bestRating,
      worstRating
    });
  }

  review(value) {
    const reviews = asArray(value)?.map(item => ({ '@type': 'Review', ...item }));
    return this.set('review', Array.isArray(value) ? reviews : reviews?.[0]);
  }

  geo(latitude, longitude) {
    return this.set('geo', {
      '@type': 'GeoCoordinates',
      latitude,
      longitude
    });
  }

  openingHours(value) {
    return this.set('openingHours', asArray(value));
  }

  priceRange(value) {
    return this.set('priceRange', value);
  }

  addProperty(key, value) {
    return this.set(key, value);
  }

  merge(otherSchema = {}) {
    this.schema = {
      ...this.schema,
      ...otherSchema,
      '@context': otherSchema['@context'] || this.schema['@context'] || SCHEMA_CONTEXT,
      '@type': otherSchema['@type'] || this.schema['@type']
    };
    return this;
  }

  build() {
    return clean(clone(this.schema));
  }

  inject(options = {}) {
    return initSEO({ ...options, schema: this.build() });
  }
}

export const createSchema = type => new SchemaComposer(type);
export const product = () => new SchemaComposer('Product');
export const article = () => new SchemaComposer('Article');
export const organization = () => new SchemaComposer('Organization');
export const localBusiness = (businessType = 'LocalBusiness') => new SchemaComposer(businessType);
export const event = () => new SchemaComposer('Event');
export const person = () => new SchemaComposer('Person');
export const website = () => new SchemaComposer('WebSite');
export const webpage = () => new SchemaComposer('WebPage');

export function validateSchemaEnhanced(schema, options = {}) {
  const errors = [];
  const warnings = [];

  if (!isPlainObject(schema)) {
    return {
      valid: false,
      errors: ['Schema must be an object.'],
      warnings,
      suggestions: [],
      score: 0
    };
  }

  if (!schema['@context']) {
    errors.push('Schema must include @context.');
  }

  if (!schema['@type']) {
    errors.push('Schema must include @type.');
  }

  for (const check of requiredChecks(schema)) {
    if (!check.ok) {
      warnings.push(check.message);
    }
  }

  const suggestions = recommendationFor(schema['@type']);
  const strictFailure = options.strict === true && warnings.length > 0;
  const score = Math.max(0, 100 - (errors.length * 35) - (warnings.length * 10));

  return {
    valid: errors.length === 0 && !strictFailure,
    errors,
    warnings,
    suggestions: options.suggestions === false ? [] : suggestions,
    score
  };
}

export function getSchemaSuggestions(schemaType) {
  return recommendationFor(schemaType);
}

export function initSEO({
  pageType = 'FAQPage',
  questionType,
  answerType,
  schema,
  debug = false,
  validate = true,
  allowDuplicates = false,
  id = null,
  analytics = false
} = {}) {
  if (!isBrowserEnvironment()) {
    return null;
  }

  const schemaToInject = normalizeSchema({ pageType, questionType, answerType, schema });
  const validation = validate ? validateSchemaEnhanced(schemaToInject) : { valid: true };

  if (!validation.valid) {
    if (debug) {
      throw new Error(`Invalid schema: ${validation.errors.join(', ')}`);
    }
    return null;
  }

  if (!allowDuplicates) {
    const existing = findRegisteredSchema(schemaToInject);
    if (existing) {
      return existing;
    }
  }

  const schemaId = createSchemaId(id);
  const script = document.createElement('script');
  script.type = 'application/ld+json';
  script.id = schemaId;
  script.setAttribute(SCHEMA_ATTRIBUTE, 'true');
  script.textContent = SSR.generateJSONString(schemaToInject);

  const target = document.head || document.body || document.documentElement;
  target.appendChild(script);

  schemaRegistry.set(schemaId, {
    id: schemaId,
    element: script,
    schema: clone(schemaToInject),
    timestamp: Date.now(),
    fingerprint: fingerprint(schemaToInject)
  });

  dispatchAnalytics(schemaToInject, 'schema_injected', analytics);
  return script;
}

export function injectMultipleSchemas(schemas = [], options = {}) {
  if (!Array.isArray(schemas)) {
    throw new TypeError('schemas must be an array');
  }

  return schemas.map((schema, index) => {
    try {
      const element = initSEO({
        ...options,
        schema,
        id: options.id ? `${options.id}-${index}` : null
      });

      return {
        schema,
        element,
        success: Boolean(element),
        index
      };
    } catch (error) {
      return {
        schema,
        element: null,
        success: false,
        index,
        error: error.message
      };
    }
  });
}

export function addFAQ(question, answer, options = {}) {
  return initSEO({
    ...options,
    questionType: question,
    answerType: answer
  });
}

export function removeSchema(schemaId) {
  const entry = schemaRegistry.get(schemaId);
  if (!entry) {
    return false;
  }

  if (entry.element?.parentNode) {
    entry.element.parentNode.removeChild(entry.element);
  }

  schemaRegistry.delete(schemaId);
  return true;
}

export function removeAllSchemas() {
  pruneRegistry();
  const ids = Array.from(schemaRegistry.keys());
  ids.forEach(removeSchema);
  return ids.length;
}

export function listSchemas() {
  pruneRegistry();
  return Array.from(schemaRegistry.values()).map(entry => ({
    id: entry.id,
    type: entry.schema['@type'],
    timestamp: entry.timestamp,
    element: entry.element
  }));
}

export function getSchema(schemaId) {
  pruneRegistry();
  const entry = schemaRegistry.get(schemaId);
  if (!entry) {
    return null;
  }

  return {
    element: entry.element,
    schema: clone(entry.schema),
    timestamp: entry.timestamp
  };
}

export const SSR = {
  generateJSONString(schema, pretty = false) {
    return escapeJsonForHtml(JSON.stringify(clean(schema), null, pretty ? 2 : 0));
  },

  generateScriptTag(schema, options = {}) {
    const attributes = [
      'type="application/ld+json"',
      `${SCHEMA_ATTRIBUTE}="true"`
    ];

    if (options.id) {
      attributes.push(`id="${escapeAttribute(options.id)}"`);
    }

    for (const [key, value] of Object.entries(options.dataAttributes || {})) {
      const attributeName = key.startsWith('data-') ? key : `data-${key}`;
      attributes.push(`${escapeAttribute(attributeName)}="${escapeAttribute(value)}"`);
    }

    return `<script ${attributes.join(' ')}>${this.generateJSONString(schema, options.pretty)}</script>`;
  },

  generateMultipleScriptTags(schemas, options = {}) {
    return schemas
      .map((schema, index) => this.generateScriptTag(schema, {
        ...options,
        id: options.id ? `${options.id}-${index}` : undefined
      }))
      .join('\n');
  },

  generateSocialMeta(data = {}) {
    const entries = [
      ['property', 'og:title', data.title],
      ['property', 'og:description', data.description],
      ['property', 'og:image', data.image],
      ['property', 'og:url', data.url],
      ['property', 'og:type', data.type || 'website'],
      ['property', 'og:site_name', data.siteName],
      ['name', 'twitter:card', data.image ? 'summary_large_image' : 'summary'],
      ['name', 'twitter:title', data.title],
      ['name', 'twitter:description', data.description],
      ['name', 'twitter:image', data.image]
    ];

    return entries
      .filter(([, , content]) => content)
      .map(([attribute, name, content]) => `<meta ${attribute}="${escapeAttribute(name)}" content="${escapeAttribute(content)}">`)
      .join('\n');
  },

  frameworks: {
    nextJS: {
      generateHeadContent(schema, socialMeta = {}) {
        const jsonLd = SSR.generateScriptTag(schema);
        const meta = SSR.generateSocialMeta(socialMeta);
        return {
          jsonLd,
          socialMeta: meta,
          combined: [jsonLd, meta].filter(Boolean).join('\n')
        };
      }
    },

    nuxt: {
      generateHeadConfig(schema, socialMeta = {}) {
        const meta = SSR.generateSocialMeta(socialMeta)
          .split('\n')
          .filter(Boolean)
          .map(tag => {
            const property = tag.match(/property="([^"]+)"/)?.[1];
            const name = tag.match(/name="([^"]+)"/)?.[1];
            const content = tag.match(/content="([^"]+)"/)?.[1];
            return clean({ property, name, content });
          });

        return {
          script: [
            {
              type: 'application/ld+json',
              innerHTML: SSR.generateJSONString(schema)
            }
          ],
          meta
        };
      }
    }
  }
};
