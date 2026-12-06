# Security

Report a vulnerability privately through GitHub: [**Report a vulnerability**](https://github.com/np25071984/smarter-every-move/security/advisories/new). Please do not open a public issue. Include the steps to reproduce it and what an attacker gains. You should get an answer within a week.

## What the site touches

- **Reads and writes:** the browser's `localStorage` and `sessionStorage`, for the players' profiles, progress and sound switches (`docs/DEVELOPMENT.md`, "Running").
- **Network:** none beyond the site's own files. No accounts, analytics or requests to other hosts (`docs/VISION.md` §2.2).