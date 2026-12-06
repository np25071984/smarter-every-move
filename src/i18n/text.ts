import { labels, lines, type LineKey, type TextKey } from './en'

export type { LineKey, TextKey }

/** The label for `key`, with each `{name}` replaced by its parameter. */
export function t(key: TextKey, params: Record<string, string | number> = {}): string {
  return labels[key].replace(/\{(\w+)\}/g, (match, name: string) => (name in params ? String(params[name]) : match))
}

/** What Pip says for `key`. */
export const line = (key: LineKey): string => lines[key]

export const isLineKey = (key: string): key is LineKey => key in lines
