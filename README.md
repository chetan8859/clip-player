# Clip player and study library

Long YouTube lectures cut into small parts: one clip per concept and one per question. Nothing is copied from YouTube. Every clip is a link that plays the original video from a start time to an end time.

| Page | Address |
|---|---|
| Study library: subject, then chapters, then topics | https://chetan8859.github.io/clip-player/library/ |
| Clip player: opens from a clip link | https://chetan8859.github.io/clip-player/ |

First subject: CA Final AFM (18 lectures, 15 chapters, 1,103 concepts, 423 questions).

This file explains how each piece is made, so that another subject or a new feature can be added later.

## 1. How it fits together

```
YouTube lectures
   │  subtitles + photos of the board
   ▼
Notes, one file per lecture (NN.jsonl)          the source of everything
   ├─► Easy versions (NN.easy.jsonl) ─► voices ─► a/NN.json, a/NN.hi.m4a, a/NN.en.m4a
   ├─► parts.json          order of all clips, for Next and Previous
   ├─► library/data/*.js   subject, chapters, topics
   └─► PDFs and Excel      kept on the owner's PC, not in this repo
```

If something is wrong in a note, correct the note and build again. Do not correct the built files.

## 2. What is in this repo

| File | What it is | Made by |
|---|---|---|
| `index.html` | The clip player. One file: page, styles and script | written by hand |
| `parts.json` | Every clip in order | `parts.py` |
| `a/NN.json` | Easy texts of lecture NN, and where each one sits in the voice files | `voice.py` |
| `a/NN.hi.m4a`, `a/NN.en.m4a` | Hindi and English voice of lecture NN, all texts in one file | `voice.py` |
| `library/index.html` | The study library page | written by hand |
| `library/data/subjects.js` | List of subjects | `build_library.py` |
| `library/data/afm.js` | Chapters, topics and clips of one subject | `build_library.py` |
| `library/anek-*.woff2` | The font (Anek Latin, open licence, from Google Fonts) | downloaded |

The scripts and the notes are not in this repo. They are on the owner's PC in two project folders: `ca-final-afm-notes` (notes, voices, PDFs, Excel, player tests) and `study-library` (library page and its build script).

There is no server, database or build service. GitHub Pages serves the files as they are.

## 3. The clip player

### Link format

`https://chetan8859.github.io/clip-player/?v=...&s=...&e=...&n=...`

| Parameter | Meaning | Example |
|---|---|---|
| `v` | YouTube video ID, 11 characters | `aZSI4deUKWM` |
| `s`, `e` | Start and end, in seconds | `s=865&e=1152` |
| `n` | Title shown on the page | `How the contract derives value` |
| `k` | Key of the easy version | `01-C04` |
| `x=1` | Open the easy version, with voice, before the clip | |
| `c` | Concepts a question needs, separated by a vertical bar (below) | |
| `m=1` | Mute everything, for testing | |

Each concept in `c` is `at,video,start,end,key,title`. `at` is the second in the question video when the concept is needed. Values must be URL-encoded. Keep the whole link under about 1,900 characters: Excel does not accept much longer ones.

### What it does

- Plays from `s` to `e`, then shows "Clip finished" and closes the tab after 10 seconds (5 if there is no next part). A browser only lets a page close its own tab when the link opened a new tab, so Next and Previous use `location.replace`, which adds no history.
- **Own control bar.** YouTube's controls are off (`controls: 0`). The bar, play, -10 and +10 cover only the current concept or question. A position outside it is brought back.
- **Concept inside a question.** When the question reaches `at`, it pauses and the teacher's concept clip plays in a second player on top (orange border). Then the question goes on. The generated voice plays only if "Why this concept here?" is pressed. The checkbox "Play each concept when the question needs it" switches this off.
- **Easy version.** Text in Hinglish or English, voice in Hindi or English. It can be minimised to a small bar.
- **Speed** 0.75× to 2× for the lecture, the concept clips and the voices.
- **Next and Previous** find the current clip in `parts.json` by video, start and end.
- **Full screen** uses the page's own button, so concept clips and texts stay visible. On a phone held sideways the video fills the screen.

Remembered on each device (browser `localStorage`): `speed`, `min` (minimised), `auto` (the checkbox), `text` (Hinglish or English), `voice` (Hindi or English).

### Limits that cannot be changed from this page

- Browsers block sound until the first tap on a page.
- YouTube still shows its title, logo, "More videos" and advertisements inside the video.
- If the channel deletes a video or blocks embedding, its clips stop working.
- Browsers and GitHub keep an old copy of a page for about 10 minutes.

## 4. Data formats

The records below show the format. Their values are examples, not real notes.

### Notes: `NN.jsonl`, one JSON record per line

`NN` is the lecture number with two digits. Concepts are `NN-C01`, `NN-C02` and so on; questions are `NN-Q01`, `NN-Q02` and so on.

```json
{"type":"concept","id":"06-C05","chapter":"MF","topic":"NAV","title":"Calculation of NAV","start":1210,"end":1450,
 "theory":["complete points in simple English"],"formulas":["NAV = Net assets / Units"],"exam":["traps and tips"],"related":["06-C03"]}

{"type":"question","id":"06-Q05","chapter":"MF","topic":"NAV","title":"Short name and source","start":3000,"end":3400,
 "given":["data"],"asked":["(a) ..."],
 "steps":[{"at":3060,"text":"what is done, with figures","concepts":["06-C05"],"why":{"06-C05":"why this concept is needed here"}}],
 "answer":["(a) ..."],"check":["anything not confirmed"]}
```

`chapter` is a short code (`FX` = Forex). The library uses it to collect one chapter from several lectures. A concept taught in another lecture is written `EXT:FX|Currency swap`; `extmap.json` turns it into a real ID.

### Easy versions: `NN.easy.jsonl`

`{"key":"06-C05","en":"...","hinglish":"...","hi":"..."}`

The key is a concept ID, or `question.step.position` for a reason inside a question (`06-Q05.2.1`). `hi` is the same text as `hinglish` in Devanagari, and is only used to make the Hindi voice.

### `a/NN.json`

`{"06-C05":{"en":"...","hinglish":"...","t":{"hi":[12.52,41.3],"en":[10.02,35.8]}}}`

`t` is the start and end of that text in the voice file, in seconds.

### `parts.json`

`[{"l":"01","n":"Derivatives","v":"VIDEO_ID","p":[["01-C01",0,258,"title"],["01-Q01",3722,3845,"title","c value of the link"]]}]`

In each lecture: all concepts first, then all questions.

### `library/data/<subject>.js`

One call, `addSubject({...})`, with `id`, `player` (address of the player), `v` (video IDs) and `ch` (chapters). A chapter has `n` name, `c` and `q` counts, `t` its topics, and `m` clips from other lectures. A clip is `[id, video number, start, end, title, concepts, topic]`.

## 5. How the notes of a subject are made

Run in this order. `NN` is the lecture number.

1. **List the lectures.** `titles.tsv`: one line per lecture, video ID, a tab, then the title. The line number is the lecture number.
2. **Subtitles.** Save the original Hindi subtitles and YouTube's English translation for every video. `mkwork.py` turns them into `NN.txt` and `NN.hi.txt`, with the time in seconds at the start of each line.
3. **Photos of the board.** `capture.mjs` saves one picture every 45 seconds through a muted browser tab. `sheets.py` puts four on a sheet. Look for frozen pictures: one lecture had the same picture for over an hour of video and had to be captured again.
4. **Write the notes.** An AI agent follows `BRIEF.md`, one agent per lecture, working through the video in parts of about 40 minutes. Main rules:
   - The board is the authority for figures and formulas, because automatic subtitles contain many mistakes.
   - Start a clip where the teacher begins the idea. One idea per concept, 15 minutes at most.
   - Every question links at least one concept, at the exact step that needs it.
   - Never invent a number. Anything worked out for the notes is marked as such, and anything doubtful goes in `check`.
5. **Check the notes.** `check.py` (format, times, links, parts of the video not covered), then `arith.py` (calculates the sums again).
6. **Write the easy versions.** Another agent follows `EASY.md`: 60 to 100 words per concept, 25 to 50 per reason, very simple words, and no symbols, because a voice reads them. Check with `easycheck.py`.
7. **Make the voices.** `voice.py` uses Microsoft Edge text to speech: `hi-IN-SwaraNeural` and `en-IN-NeerjaNeural`, both at -4% speed. All texts of a lecture go into one file with half a second between them. `sync.py` checks the timings.
   - GitHub's upload page takes 25 MB per file at most. If a voice file is larger, lower the audio rate (32k to 27k was enough for the longest lecture).
8. **Link concepts between lectures.** `mkconcepts.py`, then `extmap.py`.
9. **Build.** `build.py` makes the PDFs and the Excel, `parts.py` makes `parts.json`, and `build_library.py` makes the library data. Check the PDFs with `pdfcheck.py`.
10. **Upload and check.** See section 7.

Tools: Python 3 with `edge-tts`, `pymupdf`, `pillow`, `numpy` and `xlsxwriter`; Node.js; ffmpeg; Google Chrome (it also prints the PDFs).

## 6. How to add another subject

1. Make its notes as in section 5.
2. Copy `subjects/afm/subject.json` to `subjects/<id>/subject.json` in the `study-library` project and change: `id`, `short`, `name`, `course`, `teacher`, `color` (book cover), `order` (place on the shelf), `notes` and `parts` (where its files are), `chapters` (code and name, in order) and `lectures` (number and name).
3. Run `python3 build_library.py`. It stops with an error if a clip or chapter is missing. The new book appears without changing the page.
4. **Change the player before the second subject goes online.** Today it reads one `parts.json` and one `a/` folder, so two subjects that both have a lecture 01 would mix. Either:
   - give each subject its own folder and add its name to the links (better), or
   - keep numbering, so the second subject starts at lecture 19 (`NN` must stay two digits, so 99 lectures in total).
5. The checking and building scripts contain AFM's chapter codes and lecture names (`CH`, `NAME`). Change those too.

To ask an AI assistant for it: *"Read the README of the clip-player repo. Make the subject [name] from this playlist: [link], the same way as AFM."*

## 7. How to change something and put it online

| To change | Edit | Upload |
|---|---|---|
| Player look or behaviour | `index.html` | `index.html` |
| Library look | `library/index.html` | `library/index.html` |
| A clip's start, end or title | the note, then build again | `parts.json` and `library/data/` (and rebuild the PDF and Excel) |
| An easy text or voice | `NN.easy.jsonl`, then `voice.py` | the three `a/NN.*` files |

1. Keep a copy of the old file.
2. Test on the PC first with a small local web server and `&m=1` in the link, at phone and computer sizes.
3. Upload on GitHub: open the folder, then *Add file*, *Upload files*, *Commit changes*.
4. Wait for GitHub Pages, usually about 5 minutes. Then refresh the page.

If a change goes wrong, open the file on GitHub, choose *History*, and take back the older version.

### Test list for the player

- A clip stops at its end, and Next opens the following part.
- The bar cannot leave the clip at either end.
- In a question, the teacher's concept clip starts by itself, once, and the question goes on after it.
- Speed, minimise and the checkbox are remembered after a reload.
- The easy version opens, speaks and closes.
- Phone upright, phone sideways, computer, full screen.

## 8. Good to know

- **This repo is public.** Do not upload the PDFs, the Excel, passwords, keys or personal details.
- The lectures belong to their teacher and channel. This project only links to them.
- The notes and easy texts were written by AI from the board and the subtitles. They were checked by scripts, and many answers were calculated again, but nobody has listened to every voice clip. Compare important figures with the lecture.
