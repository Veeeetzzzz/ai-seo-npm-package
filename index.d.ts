export type SchemaValue = string | number | boolean | null | SchemaObject | SchemaValue[];

export interface SchemaObject {
  [key: string]: SchemaValue | undefined;
}

export interface SEOOptions {
  pageType?: string;
  questionType?: string;
  answerType?: string;
  schema?: SchemaObject;
  debug?: boolean;
  validate?: boolean;
  allowDuplicates?: boolean;
  id?: string | null;
  analytics?: boolean | ((event: AnalyticsEvent) => void);
}

export interface AnalyticsEvent {
  action: string;
  schema_type?: string;
  timestamp: string;
}

export interface SchemaInfo {
  id: string;
  type: string;
  timestamp: number;
  element: HTMLScriptElement;
}

export interface SchemaRegistryEntry {
  element: HTMLScriptElement;
  schema: SchemaObject;
  timestamp: number;
}

export interface MultipleSchemaResult {
  schema: SchemaObject;
  element: HTMLScriptElement | null;
  success: boolean;
  index: number;
  error?: string;
}

export interface MultipleSchemaOptions extends Omit<SEOOptions, 'schema' | 'questionType' | 'answerType'> {}

export interface ValidationOptions {
  strict?: boolean;
  suggestions?: boolean;
}

export interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
  suggestions: string[];
  score: number;
}

export interface ProductSchemaOptions extends SchemaObject {
  name?: string;
  description?: string;
  image?: string | string[];
  brand?: string | SchemaObject;
  offers?: SchemaObject;
  aggregateRating?: SchemaObject;
  review?: SchemaObject | SchemaObject[];
  sku?: string;
  mpn?: string;
  gtin?: string;
}

export interface ArticleSchemaOptions extends SchemaObject {
  headline?: string;
  description?: string;
  author?: string | SchemaObject;
  datePublished?: string;
  dateModified?: string;
  image?: string | string[];
  publisher?: string | SchemaObject;
  url?: string;
  wordCount?: number;
  articleSection?: string;
  keywords?: string | string[];
}

export interface LocalBusinessSchemaOptions extends SchemaObject {
  name?: string;
  description?: string;
  address?: string | SchemaObject;
  telephone?: string;
  openingHours?: string | string[];
  url?: string;
  image?: string | string[];
  priceRange?: string;
  aggregateRating?: SchemaObject;
  geo?: SchemaObject;
  businessType?: string;
}

export interface EventSchemaOptions extends SchemaObject {
  name?: string;
  description?: string;
  startDate?: string;
  endDate?: string;
  location?: string | SchemaObject;
  organizer?: string | SchemaObject;
  offers?: SchemaObject | SchemaObject[];
  image?: string | string[];
  url?: string;
  eventStatus?: string;
  eventAttendanceMode?: string;
}

export interface FAQPageOptions {
  question?: string;
  answer?: string;
  questions?: Array<{
    question: string;
    answer: string;
  }>;
}

export interface SSRScriptOptions {
  pretty?: boolean;
  id?: string;
  dataAttributes?: Record<string, string>;
}

export interface SocialMetaOptions {
  title?: string;
  description?: string;
  image?: string;
  url?: string;
  type?: string;
  siteName?: string;
}

export interface NextJSHeadContent {
  jsonLd: string;
  socialMeta: string;
  combined: string;
}

export interface NuxtHeadConfig {
  script: Array<{
    type: string;
    innerHTML: string;
  }>;
  meta: Array<{
    property?: string;
    name?: string;
    content: string;
  }>;
}

export declare const SchemaHelpers: {
  createFAQPage(options?: FAQPageOptions): SchemaObject;
  createProduct(options?: ProductSchemaOptions): SchemaObject;
  createArticle(options?: ArticleSchemaOptions): SchemaObject;
  createLocalBusiness(options?: LocalBusinessSchemaOptions): SchemaObject;
  createEvent(options?: EventSchemaOptions): SchemaObject;
};

export declare class SchemaComposer {
  constructor(type?: string);
  set(property: string, value: SchemaValue | undefined): SchemaComposer;
  name(value: string): SchemaComposer;
  description(value: string): SchemaComposer;
  url(value: string): SchemaComposer;
  image(value: string | string[]): SchemaComposer;
  address(value: string | SchemaObject): SchemaComposer;
  telephone(value: string): SchemaComposer;
  email(value: string): SchemaComposer;
  brand(value: string | SchemaObject): SchemaComposer;
  offers(value: SchemaObject | SchemaObject[]): SchemaComposer;
  author(value: string | SchemaObject): SchemaComposer;
  publisher(value: string | SchemaObject): SchemaComposer;
  datePublished(value: string): SchemaComposer;
  dateModified(value: string): SchemaComposer;
  keywords(value: string | string[]): SchemaComposer;
  startDate(value: string): SchemaComposer;
  endDate(value: string): SchemaComposer;
  location(value: string | SchemaObject): SchemaComposer;
  organizer(value: string | SchemaObject): SchemaComposer;
  rating(ratingValue: number, reviewCount: number, bestRating?: number, worstRating?: number): SchemaComposer;
  review(value: SchemaObject | SchemaObject[]): SchemaComposer;
  geo(latitude: number, longitude: number): SchemaComposer;
  openingHours(value: string | string[]): SchemaComposer;
  priceRange(value: string): SchemaComposer;
  addProperty(key: string, value: SchemaValue | undefined): SchemaComposer;
  merge(otherSchema?: SchemaObject): SchemaComposer;
  build(): SchemaObject;
  inject(options?: Omit<SEOOptions, 'schema'>): HTMLScriptElement | null;
}

export declare const createSchema: (type: string) => SchemaComposer;
export declare const product: () => SchemaComposer;
export declare const article: () => SchemaComposer;
export declare const organization: () => SchemaComposer;
export declare const localBusiness: (businessType?: string) => SchemaComposer;
export declare const event: () => SchemaComposer;
export declare const person: () => SchemaComposer;
export declare const website: () => SchemaComposer;
export declare const webpage: () => SchemaComposer;

export declare function validateSchemaEnhanced(schema: SchemaObject, options?: ValidationOptions): ValidationResult;
export declare function getSchemaSuggestions(schemaType: string): string[];

export declare function initSEO(options?: SEOOptions): HTMLScriptElement | null;
export declare function injectMultipleSchemas(schemas: SchemaObject[], options?: MultipleSchemaOptions): MultipleSchemaResult[];
export declare function addFAQ(
  question: string,
  answer: string,
  options?: Omit<SEOOptions, 'questionType' | 'answerType'>
): HTMLScriptElement | null;
export declare function removeSchema(schemaId: string): boolean;
export declare function removeAllSchemas(): number;
export declare function listSchemas(): SchemaInfo[];
export declare function getSchema(schemaId: string): SchemaRegistryEntry | null;

export declare const SSR: {
  generateJSONString(schema: SchemaObject, pretty?: boolean): string;
  generateScriptTag(schema: SchemaObject, options?: SSRScriptOptions): string;
  generateMultipleScriptTags(schemas: SchemaObject[], options?: SSRScriptOptions): string;
  generateSocialMeta(data?: SocialMetaOptions): string;
  frameworks: {
    nextJS: {
      generateHeadContent(schema: SchemaObject, socialMeta?: SocialMetaOptions): NextJSHeadContent;
    };
    nuxt: {
      generateHeadConfig(schema: SchemaObject, socialMeta?: SocialMetaOptions): NuxtHeadConfig;
    };
  };
};
