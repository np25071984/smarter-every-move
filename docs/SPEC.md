# Specification

What the site does, game by game and screen by screen. Why it exists and who it is for is in `VISION.md`.

## 1. The rules
English checkers (draughts), the variant with the simplest rules:
* An 8×8 board. Each side has 12 men on the dark squares of the three rows nearest it. Dark moves first. The child plays dark in lessons and puzzles, and a side picked at random for each practice game (§3).
* A man moves one square diagonally forward, to an empty square.
* A man captures by jumping over an enemy piece diagonally forward to the empty square behind it. The captured piece leaves the board.
* **Capturing is compulsory.** With more than one capture, the player picks any one. A tap on a piece that can't move while a capture is on lights up every piece that can capture. A capture jumps on while it can, and may change direction.
* A man that reaches the far row becomes a king. A man crowned during a capture stops there.
* A king moves and captures one square diagonally in any direction.
* A player who can't move, having no pieces or all of them blocked, loses.
* A game is drawn after forty moves each with no capture and no man moved, or when the same position comes up for the third time with the same side to move.

## 2. Lessons
A lesson is a short sequence of steps. In each step Pip says one thing and the board shows it. Some steps are tasks: the child makes a move, and Pip checks it against the step's goal: any move, reaching a square, capturing a number of pieces, crowning a man, or winning. A move that misses the goal gets a hint and the board is set back to try again. In checkers, a step can ask for a tap on a square instead, an empty dark one or a light one; a wrong square gets a hint. A lesson is done when its last step is: answering a last step's task ends the lesson at once. A step can point with the board: squares shine, and pieces glow after them. On a step that only explains, the board takes no moves: a tap on it knocks softly, makes Pip tilt its head and the Next button bounce, and Next glows once Pip has finished speaking.

The lessons teach, in order: the board, moving, capturing, compulsory capture, capturing again, kings, and how to win. Each is open from the start. The list shows each lesson on its own row with a few words on what it teaches, and marks those done and the next one. The checkers home counts the lessons done and shows when all are.

## 3. Practice
The child plays a whole game against one of three of Pip's friends, each a level of the AI:
* **Sleepy Sloth** looks at its own move only, and often picks a worse one. Against Sloth, Pip watches the child's moves: before a move that gives a piece away when a safer one exists, the board marks the piece at risk and the piece that would take it, and Pip asks whether to play it anyway. A Help button, which starts to glow when the child has been thinking for a while, makes Pip light up a good move and say why it is good; the child still plays it. Sloth's pieces move slowly, so the child can follow every jump.
* **Curious Fox** looks at its own move only too, and picks a worse one a little less often. The child plays against it alone.
* **Wise Owl** looks several moves ahead and seldom picks a worse move: a match for capable children and their parents. Against Owl a move can't be taken back, as in a game with a person.

Each game gives the child dark or light at random, with their pieces at the bottom of the board, and Pip says which. With light, the opponent moves first. Every level sees what each move gives away at once, so its mistakes look like a person's, not like random moves. Its worse moves are chosen more often the closer they are to its best (`IMPLEMENTATION.md` §3). The child can pick their next move while the opponent's move is still playing, and it is played as soon as that ends. Until the child moves, a bent line with an arrow shows the way the opponent's piece went, and faded ghosts mark the pieces it took. After a long stretch with nothing captured and no man moved, half way to the draw, Pip offers to call the game a draw. The child can take back moves, except against Wise Owl. A win is counted for that friend, and Pip suggests the next one.

## 4. Puzzles
A puzzle is a position with a goal: win the game, or win more pieces than lost, in a set number of the child's moves. Pip answers each right move with the reply the position forces, drawn with its line and ghosts as in a game (§3). A wrong move is shown, then taken back to try again. On the last move, any move that reaches the goal counts. Every puzzle has one first move that works. Puzzles come easiest first. The checkers home offers one puzzle of the day, the first not yet solved on that device. Once it is solved, the same card leads to more puzzles, which never run out, until the next day brings a new one. The card counts the puzzles solved, with no total.

## 5. Progress
The site remembers the lessons done, the puzzles solved and the wins against each friend, in the browser's storage on that device. Nothing is sent anywhere. Clearing the browser's data clears it.

Several children can share one browser, each with a profile of their own: a name and an animal picture that no other child here has, while any is left. Without profiles the site keeps one child's progress, and the first profile added takes it over. With two or more, the first screen of each visit asks who is playing, and a child who can't read yet taps their picture; a reload in the same tab doesn't ask again. The playing child's animal sits in the top bar of every screen, and tapping it asks again. Each profile keeps its own progress; the sound switches belong to the device. Any child can add a profile, and deleting one, with its progress, asks to confirm first. Pip never says a name, since every line is a fixed recording.

## 6. Pip
Pip is a panda drawn for the project, and stays with the child on every screen of a visit: in a column on the right of a wide screen with the bubble above Pip, or in a strip across the bottom of a narrow one, with the page kept clear of it. Pip waves on arriving at each screen, breathes and blinks while waiting, and keeps still on a device that asks for less motion. Pip greets the child, gives every instruction and hint, cheers a right move and tilts its head at a wrong one. Pip says each home page's greeting aloud once per visit; back on that page, it stays in Pip's bubble unspoken. On every screen Pip says what to do there. On a game's home and its lesson list, Pip's bubble offers the next step: the next lesson until all are done, then the puzzle of the day, then a game; on the list of opponents, the first friend not yet beaten.

Pip speaks every line aloud, so a child who reads slowly or not yet can follow, except the lines that would come every move of a game, that the opponent is thinking and that it is the child's turn: Pip says each once a game and then only shows it, as heard every move it grates. A line with news, such as a check or a warning, is said every time. Pip's voice is generated by a speech model in one chosen voice, each line once, with a delivery that fits it: excited praise, a kind hint, a clear explanation. A line not yet generated is read by a voice built into the device, at its own pitch and speed, and only by a voice that runs on the device, since the others send the text to a server. Firefox on macOS breaks its device voice with a loud noise after every line, so there Pip speaks only the generated lines. Pip never cuts off its own line: a new one waits for it to end. Tapping Pip says the lines again at once, and leaving the screen or turning the voice off stops Pip. Some browsers allow no sound before the child's first tap, and there Pip's first greeting on a fresh visit is silent.

## 7. Language
English. Every text the child sees lives in one file, so another language is a translated copy of it, with its lines generated again.

## 8. Sound
The board answers every step, capture and crowning with a short sound, and a right move, a wrong one, a win and a loss each have their own, as does a tap on a lesson board that takes no moves. In a game, Sleepy Sloth and Curious Fox chirp at a few moments, each in a voice of its own, quieter than Pip, and their emoji in the header reacts with each chirp: dismayed when the child takes their piece or crowns a king, pleased when they make a multi-jump or crown a king, a soft thinking "hmm" as one early reply starts, once a game, and a good sport when the child wins. They never chirp over the child's loss, and Wise Owl stays quiet. In chess, promoting a pawn counts as crowning, and chess has no multi-jump. The sounds are made by the browser, with no sound files. Two switches on every screen turn off the sounds and Pip's voice, and the site remembers them on the device.

## 9. Chess
The site teaches chess as a second game, with Pip and the same kinds of lessons, practice and puzzles as checkers. The home page lets the child pick the game, with a few lines below for a parent on what the site is, and each game has a home of its own. The rules are the standard rules of chess:
* An 8×8 board with a light square at each player's right. Each side has a king, a queen, two rooks, two bishops, two knights and eight pawns. White moves first. The child plays white in lessons and puzzles.
* Castling, en passant, and promotion of a pawn on the last rank to a queen, rook, bishop or knight.
* Capturing is never compulsory, unlike checkers (§1).
* A king may never be left in check. A player in check with no move loses: checkmate.
* A game is drawn by stalemate, when neither side has enough pieces left to checkmate, after fifty moves each with no capture and no pawn moved, or when the same position comes up for the third time.

The chess lessons teach, in order: the board, the rook, the bishop, the queen, the king, the knight, the pawn, promotion, check, checkmate, castling, en passant, the draws and the squares' names. The rook lesson teaches capturing, and that it is a choice. A lesson on how a piece moves lights every square it can stop on. They work as the checkers lessons do (§2), each on its own row of the chess lesson list, and the chess home counts those done. The last lesson writes each file's letter and each rank's number in the corners of the board's edge squares; once the child has done it, every chess board shows them.

Chess puzzles work as the checkers ones do (§4), with a puzzle of the day on the chess home. A puzzle asks for checkmate, or for winning a piece, in one or two of the child's moves; a piece is won when it can't be taken back at once, and a new queen from a pawn wins none. Each of Pip's replies is black's only legal move.

The child plays chess against the same three friends as checkers, each a level of the chess AI, set like their checkers levels (§3): against Sleepy Sloth, Pip warns before a move that gives a piece away and offers Help, which names a good move and why, such as a checkmate, a check, a new queen or a piece brought out; Curious Fox is played alone; Wise Owl looks furthest ahead. A king in check glows on the board, and a pawn reaching the last rank asks what it should become. The child can take back moves, except against Wise Owl, and pick their next move while the opponent's move plays. As in checkers, each game deals white or black at random, with the child's pieces at the bottom; with black, the opponent moves first.