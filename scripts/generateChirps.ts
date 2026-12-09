// Generates Sleepy Sloth's and Curious Fox's chirps with ElevenLabs sound effects into src/voice/chirps/<chirper>.<chirp>.mp3 (docs/DEVELOPMENT.md, "The opponents' chirps").
// Usage: npm run chirps                       generate every new or changed chirp
//        npm run chirps -- --dry              list what would be generated
//        npm run chirps -- --only=fox.pleased,sloth.thinking   generate those again, a new take each time

import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { CHIRP_KINDS, CHIRPERS, chirpFileKey, type Chirp, type Chirper } from '../src/ui/opponentChirp'
import { CHIRP_PROMPTS, MODEL, PROMPT_INFLUENCE, promptFor } from './chirpDirections'

const DIR = new URL('../src/voice/chirps/', import.meta.url).pathname
/** What each file was generated from, so a run regenerates only chirps whose prompt, length or model changed. */
const MANIFEST = join(DIR, 'chirps.json')
const API = 'https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_96'

interface Made {
  text: string
  seconds: number
  model: string
  promptInfluence: number
}

const dry = process.argv.includes('--dry')
const manifest: Record<string, Made> = existsSync(MANIFEST) ? JSON.parse(readFileSync(MANIFEST, 'utf8')) : {}
const same = (a: Made | undefined, b: Made) => !!a && a.text === b.text && a.seconds === b.seconds && a.model === b.model && a.promptInfluence === b.promptInfluence

const all = CHIRPERS.flatMap((chirper) => CHIRP_KINDS.map((chirp) => ({ chirper, chirp, key: chirpFileKey(chirper, chirp) })))
const want = (chirper: Chirper, chirp: Chirp): Made => ({ text: promptFor(chirper, chirp), seconds: CHIRP_PROMPTS[chirper][chirp].seconds, model: MODEL, promptInfluence: PROMPT_INFLUENCE })

// `--only` generates those chirps again even when unchanged: each take differs, so a weak one can be redone.
const onlyArg = process.argv.find((a) => a.startsWith('--only='))?.slice('--only='.length)
const only = onlyArg ? new Set(onlyArg.split(',')) : null
const unknown = only ? [...only].filter((k) => !all.some((c) => c.key === k)) : []
if (unknown.length > 0) throw new Error(`Not a chirp: ${unknown.join(', ')}; chirps are ${all.map((c) => c.key).join(', ')}`)
const todo = all.filter(({ chirper, chirp, key }) => (only ? only.has(key) : !existsSync(join(DIR, `${key}.mp3`)) || !same(manifest[key], want(chirper, chirp))))

console.log(`${all.length} chirps: ${todo.length} to generate.`)
if (dry) {
  for (const { chirper, chirp, key } of todo) console.log(`  ${key}: ${CHIRP_PROMPTS[chirper][chirp].text}`)
  process.exit(0)
}

/** The key comes from the environment, else from the macOS keychain; it is never printed or stored. */
function apiKey(): string {
  if (process.env.ELEVENLABS_API_KEY) return process.env.ELEVENLABS_API_KEY
  return execFileSync('security', ['find-generic-password', '-s', 'ELEVENLABS_API_KEY', '-w'], { encoding: 'utf8' }).trim()
}

async function generate(made: Made): Promise<Buffer> {
  const res = await fetch(API, {
    method: 'POST',
    headers: { 'xi-api-key': apiKey(), 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: made.text, duration_seconds: made.seconds, prompt_influence: made.promptInfluence, model_id: made.model }),
  })
  if (!res.ok) throw new Error(`${res.status}: ${(await res.text()).slice(0, 300)}`)
  return Buffer.from(await res.arrayBuffer())
}

for (const { chirper, chirp, key } of todo) {
  const made = want(chirper, chirp)
  writeFileSync(join(DIR, `${key}.mp3`), await generate(made))
  manifest[key] = made
  writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2) + '\n')
  console.log(`  ${key}`)
}
