// What each opponent's chirp is made from: the prompt and length the sound-effects model is given (docs/DEVELOPMENT.md, "The opponents' chirps").

import type { Chirp, Chirper } from '../src/ui/opponentChirp'

export const MODEL = 'eleven_text_to_sound_v3'
/** How closely the model follows the prompt, from 0 to 1: high, so a take stays in character. */
export const PROMPT_INFLUENCE = 0.7

/** Said of every chirp, so none has words, music or a room around it. */
const ALWAYS = 'Cute cartoon animal vocalization for a children\'s game, nonverbal, no words, no music, dry close recording, silence after.'

const CHARACTER: Record<Chirper, string> = {
  sloth: 'A sleepy cartoon sloth: slow, drowsy, gentle, low soft voice.',
  fox: 'A curious cartoon fox: quick, bright, playful, light voice.',
}

export const CHIRP_PROMPTS: Record<Chirper, Record<Chirp, { text: string; seconds: number }>> = {
  sloth: {
    dismayed: { text: 'A slow, drowsy "ohhh" of mild disappointment that trails into a sleepy sigh, funny, not sad.', seconds: 1 },
    pleased: { text: 'A slow, contented "mmm!" that lifts at the end, pleased with itself.', seconds: 1 },
    thinking: { text: 'A single slow, drowsy "hmmm" hum, thinking.', seconds: 1 },
    goodSport: { text: 'A warm, sleepy little chuckle, happy for the other player.', seconds: 1 },
  },
  fox: {
    dismayed: { text: 'A quick, cheeky two-note "uh-oh!", the second note lower.', seconds: 0.7 },
    pleased: { text: 'A short bright giggle.', seconds: 0.7 },
    thinking: { text: 'A short interested "hm?" rising at the end.', seconds: 0.5 },
    goodSport: { text: 'A cheerful, friendly little "heh-heh" laugh, happy for the other player.', seconds: 0.8 },
  },
}

export const promptFor = (chirper: Chirper, chirp: Chirp): string => `${CHARACTER[chirper]} ${CHIRP_PROMPTS[chirper][chirp].text} ${ALWAYS}`
