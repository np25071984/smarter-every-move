import { en, type TextKey } from './en'

export type { TextKey }

/** The text for `key`, with each `{name}` replaced by its parameter. */
export function t(key: TextKey, params: Record<string, string | number> = {}): string {
  return en[key].replace(/\{(\w+)\}/g, (match, name: string) => (name in params ? String(params[name]) : match))
}