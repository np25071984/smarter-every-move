# Vision: Checkers with Pip

## 1. Executive Summary

Checkers with Pip (working title) is a **free, open-source website where a child who is new to checkers, and then chess, learns to play on their own.** Pip, a panda with a voice of its own, explains the game from the first move, checks each idea with a small task on the board, and then plays along through practice games and puzzles. It runs in any browser, with nothing to install and no account, and a parent can host it on their own computer.

It is a runway for beginners: the first ideas of a game and the first practice, enough to enjoy a game with a person. A child who outgrows it moves on to a club, a book or a stronger site.

It is made for a parent who can't play right now: the child gets something worth doing alone, and the parent gets time to finish their work. It never stands in for playing together. It is built first for one family's children and tested with them (§7).

Its wedge:
1. **Learning by doing.** Every rule is taught by making a move on the board, and Pip checks the move (§4.2).
2. **Opponents a child can beat.** The practice opponents make believable mistakes, so a win is earned and within reach (§4.3).
3. **Playable alone.** Pip says every line aloud and every screen shows the next step, so a child who reads slowly or not yet never needs an adult to go on (§4.6).
4. **Safe by construction.** No accounts, no ads and no tracking: nothing a child does leaves the browser (§4.5).

Checkers is the first game and chess the second (§4.9, §5.4).

### 1.1 What it is not
* **Not a school for strong players.** It teaches the rules and first ideas, with no opening theory or ratings. The AI exists to be beaten by children who are learning.
* **Not a replacement for playing together.** It fills the time a parent is busy.
* **Not an online platform, for now.** No accounts, score boards, chat or games between players (§7).
* **Not a copy.** Lessons, puzzles, art and text are the project's own; nothing is taken from another site, book or game.

---

## 2. Mission & Principles

### 2.1 Mission
Give a beginner child a patient teacher for checkers and chess, one they can learn from alone, for free.

### 2.2 Principles
1. **Short and kind.** Pip speaks in one or two short sentences a 6-year-old can read, never scolds, and answers a wrong move with a hint.
2. **Show on the board.** An idea Pip can show with pieces is shown, not described.
3. **No personal data.** The site collects nothing about the child and sends nothing anywhere.
4. **Nothing pulls the child back.** No streaks, reminders, emails, countdowns or rewards that lapse, and nothing that marks a child as behind or unfinished. The site is there when the child opens it and silent once they leave.
5. **Simple first.** A feature ships only when the site doesn't work without it.

---

## 3. Audience

### 3.1 Children aged 6–10
Beginners at the game, on a tablet, phone or computer, mostly alone while a parent is busy nearby. They follow Pip by listening or by reading short sentences.

### 3.2 Parents and teachers
A parent who wants a safe, ad-free way to give a child something worthwhile to do alone, and who may host the site themselves. A teacher may open it for a class.

---

## 4. The Site

### 4.1 The rules
English checkers (draughts), the variant with the simplest rules:
* An 8×8 board. Each side has 12 men on the dark squares of the three rows nearest it. Dark moves first; the child plays dark.
* A man moves one square diagonally forward, to an empty square.
* A man captures by jumping over an enemy piece diagonally forward to the empty square behind it. The captured piece leaves the board.
* **Capturing is compulsory.** With more than one capture, the player picks any one. A capture jumps on while it can, and may change direction.
* A man that reaches the far row becomes a king. A man crowned during a capture stops there.
* A king moves and captures one square diagonally in any direction.
* A player who can't move, having no pieces or all of them blocked, loses.
* A game is drawn after forty moves each with no capture and no man moved, or when the same position comes up for the third time with the same side to move.

### 4.2 Lessons
A lesson is a short sequence of steps. In each step Pip says one thing and the board shows it. Some steps are tasks: the child makes a move, and Pip checks it against the step's goal: any move, reaching a square, capturing a number of pieces, crowning a man, or winning. A move that misses the goal gets a hint and the board is set back to try again. A lesson is done when its last step is.

The lessons teach, in order: the board, moving, capturing, compulsory capture, capturing again, kings, and how to win. Each is open from the start. The list shows each lesson on its own row with a few words on what it teaches, and marks those done and the next one. The checkers home counts the lessons done and shows when all are.

### 4.3 Practice
The child plays a whole game against one of three of Pip's friends, each a level of the AI:
* **Sleepy Sloth** looks at its own move only, and often picks a worse one. Against Sloth, Pip watches the child's moves: before a move that gives a piece away when a safer one exists, the board marks the piece at risk and the piece that would take it, and Pip asks whether to play it anyway. A Help button, which starts to glow when the child has been thinking for a while, makes Pip light up a good move and say why it is good; the child still plays it.
* **Curious Fox** looks at its own move only too, and picks a worse one a little less often. The child plays against it alone.
* **Wise Owl** looks several moves ahead and seldom picks a worse move: a match for capable children and their parents.

Every level sees what each move gives away at once, so its mistakes look like a person's, not like random moves. Its worse moves are chosen more often the closer they are to its best (§6). The child can pick their next move while the opponent's move is still playing, and it is played as soon as that ends. After a long stretch with nothing captured and no man moved, half way to the draw, Pip offers to call the game a draw. The child can take back moves. A win is counted for that friend, and Pip suggests the next one.

### 4.4 Puzzles
A puzzle is a position with a goal: win the game, or win more pieces than lost, in a set number of the child's moves. Pip answers each right move with the reply the position forces. A wrong move is shown, then taken back to try again. On the last move, any move that reaches the goal counts. Every puzzle has one first move that works. Puzzles come easiest first. The checkers home offers one puzzle of the day, the first not yet solved on that device. Once it is solved, the same card leads to more puzzles, which never run out, until the next day brings a new one. The card counts the puzzles solved, with no total.

### 4.5 Progress
The site remembers the lessons done, the puzzles solved and the wins against each friend, in the browser's storage on that device. Nothing is sent anywhere. Clearing the browser's data clears it.

Several children can share one browser, each with a profile of their own: an animal picture and a name. Opening the site asks who is playing, and a child who can't read yet taps their picture. Each profile keeps its own progress; the sound switches belong to the device. Any child can add a profile, and deleting one, with its progress, asks to confirm first. Pip never says a name, since every line is a fixed recording.

### 4.6 Pip
Pip is a panda drawn for the project. Pip greets the child, gives every instruction and hint, cheers a right move and tilts its head at a wrong one. Pip says each home page's greeting aloud once per visit; back on that page, it stays in Pip's bubble unspoken.

Pip speaks every line aloud, so a child who reads slowly or not yet can follow. Pip's voice is generated by a speech model in one chosen voice, each line once, with a delivery that fits it: excited praise, a kind hint, a clear explanation. A line not yet generated is read by a voice built into the device, at its own pitch and speed, and only by a voice that runs on the device, since the others send the text to a server. Firefox on macOS breaks its device voice with a loud noise after every line, so there Pip speaks only the generated lines. Tapping Pip says the lines again. Some browsers allow no sound before the child's first tap, and there Pip's first greeting on a fresh visit is silent.

### 4.7 Language
English. Every text the child sees lives in one file, so another language is a translated copy of it, with its lines generated again.

### 4.8 Sound
The board answers every step, capture and crowning with a short sound, and a right move, a wrong one, a win and a loss each have their own. The sounds are made by the browser, with no sound files. Two switches on every screen turn off the sounds and Pip's voice, and the site remembers them on the device.

### 4.9 Chess
The site teaches chess as a second game, with Pip and the same kinds of lessons, practice and puzzles as checkers. The home page lets the child pick the game, and each game has a home of its own. The rules are the standard rules of chess:
* An 8×8 board with a light square at each player's right. Each side has a king, a queen, two rooks, two bishops, two knights and eight pawns. White moves first; the child plays white.
* Castling, en passant, and promotion of a pawn on the last rank to a queen, rook, bishop or knight.
* A king may never be left in check. A player in check with no move loses: checkmate.
* A game is drawn by stalemate, when neither side has enough pieces left to checkmate, after fifty moves each with no capture and no pawn moved, or when the same position comes up for the third time.

The chess lessons teach, in order: the board, the rook, the bishop, the queen, the king, the knight, the pawn, promotion, check, checkmate, castling, en passant and the draws. They work as the checkers lessons do (§4.2), each on its own row of the chess lesson list, and the chess home counts those done.

Chess puzzles work as the checkers ones do (§4.4), with a puzzle of the day on the chess home. A puzzle asks for checkmate, or for winning a piece, in one or two of the child's moves; a piece is won when it can't be taken back at once, and a new queen from a pawn wins none. Each of Pip's replies is black's only legal move.

The child plays chess against the same three friends as checkers, each a level of the chess AI, set like their checkers levels (§4.3): against Sleepy Sloth, Pip warns before a move that gives a piece away and offers Help, which names a good move and why, such as a checkmate, a check, a new queen or a piece brought out; Curious Fox is played alone; Wise Owl looks furthest ahead. A king in check glows on the board, and a pawn reaching the last rank asks what it should become. The child can take back moves and pick their next move while the opponent's move plays.

---

## 5. Milestones

### 5.1 M1: Learn and play
The rules, seven lessons, three practice levels, puzzles, progress in the browser with a profile for each child, sound and Pip's generated voice (§4).

### 5.2 M2: Polish
More lessons on simple tactics, more puzzles, a second language, and play tested with children and adjusted to what they find hard.

### 5.4 Chess
Chess as a second game (§4.9): the rules, lessons, practice levels and puzzles, built alongside M1 and M2.

---

## 6. Technical Direction
* **A static website:** TypeScript, built with Vite, with the board drawn as SVG. No server: any static host serves it.
* **A pure core.** The rules, the AI, the lessons, the puzzles and the progress are functions of values, with no page, storage or clock in them, and are tested without a browser.
* **A weighted AI.** The AI scores every legal move with a short search, then draws one with a weight that falls with its distance from the best score. A level is its search depth and how steeply the weight falls.
* **Puzzles found by search.** A script searches random positions for puzzles whose first move is the only one that works and whose replies are forced, and the catalog keeps them easiest first.

---

## 7. Open Questions & Future Ideas (not committed)
* **Other games.** The site may later teach games beyond checkers and chess. Nothing is built for them now.
* **Publishing.** The site goes public once tested with the children it was built for, and only if no existing site serves the same purpose with the same values.
* **The name.** "Checkers with Pip" is a working title, and the repository folder's name is not final. Search for existing products and trademarks before release.