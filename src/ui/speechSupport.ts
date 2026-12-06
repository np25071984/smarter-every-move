/**
 * Whether the browser's device speech is unusable: Firefox on macOS ends every spoken line with a loud burst
 * of noise (docs/IMPLEMENTATION.md §7). There Pip plays recordings only.
 * Remove once https://bugzilla.mozilla.org/show_bug.cgi?id=2098798 is fixed.
 */
export const deviceSpeechBroken = (userAgent: string): boolean => /Macintosh/.test(userAgent) && /Firefox\//.test(userAgent)
