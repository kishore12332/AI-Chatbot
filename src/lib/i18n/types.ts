import type { Messages } from "./locales/en";

/** Translations of the database texts, by id. Anything missing falls back to English. */
export type Content = {
  kiosk?: { name: string; fullName: string };
  places?: Record<string, { name: string; short: string; intro: string; detail: string; highlights: string[]; bestTime: string }>;
  events?: Record<string, { title: string; description: string }>;
  articles?: Record<string, { title: string; body: string }>;
  experiences?: Record<string, { name: string; detail: string }>;
};

export type Locale = {
  msg: Messages;
  content: Content;
  /** Native word or phrase → English keywords for the chatbot (matched anywhere in the question). */
  lexicon: Record<string, string>;
};
