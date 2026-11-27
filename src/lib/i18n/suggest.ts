import { placeText, shortName, t, type Lang, type MsgKey } from "./index";

/**
 * A suggestion chip in the chat. It shows `label` in the visitor's language, but
 * sends `q` (English) to the chatbot, so tapping a chip always works.
 */
export type Chip = { q: string; label: string };

/** A chip before it's translated. `place.name` is the English name from the database. */
export type Sugg = { k: MsgKey; place?: { id: string; name: string } };

export function chip(lang: Lang, s: Sugg): Chip {
  const en = s.place ? shortName(s.place.name) : "";
  const local = s.place ? shortName(placeText(lang, s.place.id, "name", s.place.name)) : "";
  return { q: t("en", s.k, { place: en }), label: t(lang, s.k, { place: local }) };
}
