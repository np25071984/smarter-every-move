// Generates Pip's lines into src/voice/en/<key>.m4a, in the voice cloned from scripts/voice/pip.wav (docs/DEVELOPMENT.md, "Pip's voice").
// Usage: npm run voice            generate every new or changed line
//        npm run voice -- --dry   list what would be generated or deleted
//        npm run voice -- --only=a,b   generate only those lines
//        npm run voice -- --redo=a,b   take those lines again with fresh seeds, to replace a weak take

import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { lines, type LineKey } from '../src/i18n/en'

const DIR = new URL('../src/voice/en/', import.meta.url).pathname
const VOICE_DIR = new URL('./voice/', import.meta.url).pathname
/** What each file was generated from, so a run regenerates only lines whose text, voice or model changed. */
const MANIFEST = join(DIR, 'voice.json')
const MODEL = 'Qwen3-TTS-12Hz-1.7B-Base'
/** The reference Pip is cloned from, as a hash: a new reference regenerates every line. */
const VOICE = 'pip-' + createHash('sha1').update(readFileSync(join(VOICE_DIR, 'pip.wav'))).update(readFileSync(join(VOICE_DIR, 'pip.txt'))).digest('hex').slice(0, 12)

interface Made {
  text: string
  voice: string
  model: string
  /** Which round of seeds made the take: `--redo` moves a line to the next. */
  take: number
}

const dry = process.argv.includes('--dry')
const manifest: Record<string, Made> = existsSync(MANIFEST) ? JSON.parse(readFileSync(MANIFEST, 'utf8')) : {}
const list = (flag: string) => {
  const arg = process.argv.find((a) => a.startsWith(`--${flag}=`))?.slice(flag.length + 3)
  const set = arg ? new Set(arg.split(',')) : null
  const unknown = set ? [...set].filter((k) => !(k in lines)) : []
  if (unknown.length > 0) throw new Error(`Not a line: ${unknown.join(', ')}`)
  return set
}
const only = list('only')
const redo = list('redo')
const want = (key: LineKey): Made => ({ text: lines[key], voice: VOICE, model: MODEL, take: (manifest[key]?.take ?? 0) + (redo?.has(key) ? 1 : 0) })
const same = (a: Made | undefined, b: Made) => !!a && a.text === b.text && a.voice === b.voice && a.model === b.model && a.take === b.take

const keys = Object.keys(lines) as LineKey[]
// A take is the same audio every run, so a line is redone only on request, with the next round of seeds.
const todo = keys.filter((k) => (!only || only.has(k)) && (!existsSync(join(DIR, `${k}.m4a`)) || !same(manifest[k], want(k))))
const stale = readdirSync(DIR).filter((f) => f.endsWith('.m4a') && !(f.slice(0, -4) in lines))

console.log(`${only ? `${only.size} of ${keys.length}` : keys.length} lines: ${(only?.size ?? keys.length) - todo.length} up to date, ${todo.length} to generate, ${stale.length} to delete.`)
if (dry) {
  for (const k of todo) console.log(`  generate ${k}: "${lines[k]}"`)
  for (const f of stale) console.log(`  delete ${f}`)
  process.exit(0)
}

for (const f of stale) {
  rmSync(join(DIR, f))
  delete manifest[f.slice(0, -4)]
}
const save = () => writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2) + '\n')
save()

/** The Python with the speech model, from PIP_VOICE_PYTHON, else scripts/voice/.venv. */
function python(): string {
  if (process.env.PIP_VOICE_PYTHON) return process.env.PIP_VOICE_PYTHON
  const venv = join(VOICE_DIR, '.venv/bin/python')
  if (existsSync(venv)) return venv
  throw new Error('No Python for the speech model: set PIP_VOICE_PYTHON or make scripts/voice/.venv (docs/DEVELOPMENT.md, "Pip\'s voice").')
}

/** WAV to AAC: about a sixth of the size, and every browser plays it. */
function toAac(input: string, out: string): void {
  try {
    execFileSync('afconvert', ['-f', 'm4af', '-d', 'aac', '-b', '48000', input, out])
  } catch {
    execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', input, '-c:a', 'aac', '-b:a', '48k', out])
  }
}

if (todo.length > 0) {
  const tmp = mkdtempSync(join(tmpdir(), 'pip-voice-'))
  try {
    const job = todo.map((key) => ({ key, text: lines[key], take: want(key).take, out: join(tmp, `${key}.wav`) }))
    writeFileSync(join(tmp, 'job.json'), JSON.stringify(job))
    execFileSync(python(), [join(VOICE_DIR, 'speak.py'), join(tmp, 'job.json')], { stdio: 'inherit' })
    for (const { key, out } of job) {
      toAac(out, join(DIR, `${key}.m4a`))
      manifest[key] = want(key)
    }
    save()
  } finally {
    rmSync(tmp, { recursive: true })
  }
}
