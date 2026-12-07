// Generates Pip's lines with Gemini speech into src/voice/en/<key>.m4a (docs/DEVELOPMENT.md, "Pip's voice").
// Usage: npm run voice            generate every new or changed line, pacing for the free tier
//        npm run voice -- --dry   list what would be generated or deleted
//        npm run voice -- --only=a,b   generate only those lines

import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { lines, type LineKey } from '../src/i18n/en'
import { MODEL, styleFor, VOICE } from './voiceDirections'

const DIR = new URL('../src/voice/en/', import.meta.url).pathname
/** What each file was generated from, so a run regenerates only lines whose text, style or voice changed. */
const MANIFEST = join(DIR, 'voice.json')
/** The free tier allows 3 requests a minute. */
const PACE_MS = 21_000
const API = 'https://generativelanguage.googleapis.com/v1beta/interactions'

interface Made {
  text: string
  style: string
  voice: string
  model: string
}

const dry = process.argv.includes('--dry')
const manifest: Record<string, Made> = existsSync(MANIFEST) ? JSON.parse(readFileSync(MANIFEST, 'utf8')) : {}
const want = (key: LineKey): Made => ({ text: lines[key], style: styleFor(key), voice: VOICE, model: MODEL })
const same = (a: Made | undefined, b: Made) => !!a && a.text === b.text && a.style === b.style && a.voice === b.voice && a.model === b.model

const keys = Object.keys(lines) as LineKey[]
// `--only a,b` limits a run to those lines, to spend a day's quota on the ones heard most.
const onlyArg = process.argv.find((a) => a.startsWith('--only='))?.slice('--only='.length)
const only = onlyArg ? new Set(onlyArg.split(',')) : null
const unknown = only ? [...only].filter((k) => !(k in lines)) : []
if (unknown.length > 0) throw new Error(`Not a line: ${unknown.join(', ')}`)
const todo = keys.filter((k) => (!only || only.has(k)) && (!existsSync(join(DIR, `${k}.m4a`)) || !same(manifest[k], want(k))))
const stale = readdirSync(DIR).filter((f) => f.endsWith('.m4a') && !(f.slice(0, -4) in lines))

console.log(`${only ? `${only.size} of ${keys.length}` : keys.length} lines: ${(only?.size ?? keys.length) - todo.length} up to date, ${todo.length} to generate, ${stale.length} to delete.`)
if (dry) {
  for (const k of todo) console.log(`  generate ${k}: "${lines[k]}" (${styleFor(k)})`)
  for (const f of stale) console.log(`  delete ${f}`)
  process.exit(0)
}

for (const f of stale) {
  rmSync(join(DIR, f))
  delete manifest[f.slice(0, -4)]
}
const save = () => writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2) + '\n')
save()

/** The key comes from the environment, else from the macOS keychain; it is never printed or stored. */
function apiKey(): string {
  if (process.env.GEMINI_API_KEY) return process.env.GEMINI_API_KEY
  return execFileSync('security', ['find-generic-password', '-s', 'GEMINI_API_KEY', '-w'], { encoding: 'utf8' }).trim()
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** The spoken line as WAV bytes, or 'daily' once the day's quota is spent. */
async function speak(made: Made): Promise<Buffer | 'daily'> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const res = await fetch(API, {
      method: 'POST',
      headers: { 'x-goog-api-key': apiKey(), 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: made.model,
        input: [{ type: 'user_input', content: [{ type: 'text', text: made.text, annotations: [{ type: 'speech_metadata', style: made.style }] }] }],
        response_format: { type: 'audio' },
        generation_config: { speech_config: [{ voice: made.voice }] },
      }),
    })
    const json = await res.json()
    if (res.status === 429) {
      const message = String(json.error?.message ?? json.message ?? '')
      if (/per day/i.test(message)) return 'daily'
      await sleep(PACE_MS)
      continue
    }
    if (!res.ok) throw new Error(`${res.status}: ${JSON.stringify(json.error ?? json).slice(0, 300)}`)
    const audio = json.steps
      .filter((s: { type: string }) => s.type === 'model_output')
      .flatMap((s: { content: { type: string; data: string }[] }) => s.content)
      .filter((c: { type: string }) => c.type === 'audio')
      .at(-1)
    return Buffer.from(audio.data, 'base64')
  }
  throw new Error('still rate-limited after 5 tries')
}

/** WAV to AAC: about a sixth of the size, and every browser plays it. */
function toAac(wav: Buffer, out: string): void {
  const tmp = mkdtempSync(join(tmpdir(), 'pip-voice-'))
  const input = join(tmp, 'line.wav')
  writeFileSync(input, wav)
  try {
    execFileSync('afconvert', ['-f', 'm4af', '-d', 'aac', '-b', '48000', input, out])
  } catch {
    execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', input, '-c:a', 'aac', '-b:a', '48k', out])
  } finally {
    rmSync(tmp, { recursive: true })
  }
}

for (const [i, key] of todo.entries()) {
  if (i > 0) await sleep(PACE_MS)
  const made = want(key)
  const wav = await speak(made)
  if (wav === 'daily') {
    console.log(`Stopped: the daily quota is spent. ${todo.length - i} lines left; run again tomorrow.`)
    break
  }
  toAac(wav, join(DIR, `${key}.m4a`))
  manifest[key] = made
  save()
  console.log(`  ${key}`)
}