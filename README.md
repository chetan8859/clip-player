# Clip player and study library

Long YouTube lectures cut into small parts: one clip per concept and one per question. Nothing is copied from YouTube. Every clip is a link that plays the original video from a start time to an end time.

| Page | Address |
|---|---|
| Study library with the study dashboard: plan, timer, reminders, progress | https://chetan8859.github.io/clip-player/library/ |
| Clip player: opens from a clip link | https://chetan8859.github.io/clip-player/ |

Subjects: CA Final AFM by CA Ajay Agarwal (18 lectures, 15 chapters, 1,103 concepts, 423 questions), CA Final AFM Concept Brahmastra by CA Nitin Guru (id `afmn`: 7 videos, 14 chapters, 467 concepts, 98 questions) and CA Final FR (30 chapters, 1,728 clips). The voices of FR and `afmn` are in a second repo, `clip-player-voices`, because of their size.

This file explains how each piece is made, so that another subject or a new feature can be added later.

## Start here: from only a link to a finished subject

All you need at the start is the link of a YouTube playlist (or of one video) whose lectures have subtitles; YouTube's automatic ones are enough. It is not one button: scripts do the mechanical steps, an AI agent writes the notes, and a person decides and checks.

| Step | Who | What comes out | Details |
|---|---|---|---|
| 1. Give the link: `node fromlink.mjs <link> titles.tsv` | script | the list of lectures | section 5, step 1 |
| 2. Save the subtitles: `subs.mjs`, `joinsubs.py`, `mkwork.py` | script | a transcript with times for each lecture | step 2 |
| 3. Photograph the board: `capture.mjs`, `sheets.py` | script | pictures of what the teacher wrote | step 3 |
| 4. Write the notes from transcript and pictures | AI agent, with `BRIEF.md` | every concept and question with its start, end and links | steps 4 and 5 |
| 5. Write the easy versions | AI agent, with `EASY.md` | simple texts in English and Hinglish | step 6 |
| 6. Make the voices | script | Hindi and English audio | step 7 |
| 7. Link and build | script; the table of links between lectures is written per subject | PDFs, Excel, clip list, library data | steps 8 and 9 |
| 8. Name the chapters, their order and hours | you or the AI | the subject's book, study plan and chapter tests | section 6 |
| 9. Make the word search: `build_words.py` | script | which word is said in which video, and when | section 11 |
| 10. Upload, wait about 5 minutes, check | you or the AI | the subject is on the site | section 7 |

The shortest way is to give an AI agent that can work on your PC this sentence: *"Read the README of the clip-player repo. Make the subject [name] from this playlist: [link], the same way as AFM."*

RTPs, MTPs and test papers do not come from the link. You add them yourself (section 10).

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
| `library/dash.js`, `library/dash.css` | The study dashboard, on the library and on the player (section 9) | written by hand |
| `library/plan.js` | Makes a day plan from a number of days | written by hand |
| `library/data/plan-<subject>.js` | The study route of a subject: chapters in order, hours, reasons | `build_plan.py` |
| `library/data/papers.js`, `library/papers/` | List and files of chapter tests, RTPs and MTPs (section 10) | `papers.mjs` |
| `library/data/words-<subject>.js`, `words-<subject>-hi.js` | Words said in the lectures and their moments (section 11) | `build_words.py` |
| `library/sync.js`, `library/data/sync.js` | Study codes: locking and merging, and the address of the online store (section 12) | written by hand |
| `library/install.js`, `library/manifest.webmanifest`, `library/icon-*.png` | Installing the site as an app (section 13) | written by hand |
| `library/sw.js`, `library/icon.png` | Needed to show notifications | written by hand |
| `fr/` | `parts.json` and easy texts of FR (AFM's are in the main folder) | `parts.py`, `voice.py` |
| `library/anek-*.woff2` | The font (Anek Latin, open licence, from Google Fonts) | downloaded |
| `scripts/` | The scripts and writing briefs that make everything above (sections 5 to 7) | written by hand |

The notes, PDFs, Excel and subtitles are not in this repo. They are on the owner's PC.

GitHub Pages serves the files as they are. The only server is the small store for study codes (section 12); everything else works without it.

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
| `sub` | Subject folder. Leave it out for AFM | `fr` |
| `pl=1` | Opened from the plan: Next is the next clip of the plan, and it starts by itself | |
| `pl=f` | Opened from the dashboard without a plan: the next part starts by itself | |
| `at` | Go on from this second of the lecture | `at=930` |
| `m=1` | Mute everything, for testing | |

Each concept in `c` is `at,video,start,end,key,title`. `at` is the second in the question video when the concept is needed. Values must be URL-encoded. Keep the whole link under about 1,900 characters: Excel does not accept much longer ones.

### What it does

- Plays from `s` to `e`, then shows "Clip finished" and closes the tab after 10 seconds (5 if there is no next part). A browser only lets a page close its own tab when the link opened a new tab, so Next and Previous add no history (`history.replaceState`).
- **Own control bar.** YouTube's controls are off (`controls: 0`). The bar, restart, play, -10 and +10 cover only the current concept or question. A position outside it is brought back. The left and right arrow keys move 5 seconds, inside the same limits, a short press of the space bar does the same as the play button, and F turns full screen on and off; the page takes the keyboard back when a click on the video gives it to YouTube's frame.
- **Concept inside a question.** When the question reaches `at`, it pauses and the teacher's concept clip plays in a second player on top (orange border). Then the question goes on. The generated voice plays only if "Why this concept here?" is pressed. The checkbox "Play each concept when the question needs it" switches this off.
- **Easy version.** Text in Hinglish or English, voice in Hindi or English. It can be minimised to a small bar.
- **Speed** 0.75× to 2× for the lecture, the concept clips and the voices, below the video and with a button in the bar, so also in full screen.
- **Hold for 2×.** While a finger or the mouse is held on the video, or the space bar is held, the clip plays at 2×. Letting go returns to the chosen speed (`press()` and `letGo()`).
- **Double tap or double click** goes 10 seconds back (left half) or forward (right half); more taps add up (`tap()`). A single tap therefore waits 0.3 seconds.
- **Zoom, only inside the video.** Two fingers on a phone; on a computer the wheel in full screen, or Ctrl and the wheel, or the + - 0 keys. One finger or the mouse moves the enlarged picture. The "Zoom 2.0× ✕" button goes back. On Auto quality an enlarged video is asked for in 1080p. The page itself does not zoom on this page (`Z`, `zoomTo()` and `fit()`).
- **Name of the topic** at the top of the video, with the lecture and the number of the concept or question. It appears with the controls and leaves after 3 seconds.
- **YouTube's title, logo and "More videos" are out of sight.** YouTube writes them at the edges of its frame, so the frame is made 220 pixels taller at both ends (`EDGE`) and the edges are cut off. This needs 16:9 videos. During an advertisement the frame has its normal size and nothing lies over it, so that Skip can be pressed. `watch()` recognises one before the clip (YouTube says "not started" while its clock runs) and one in between (the time stands still for 2.5 seconds). While the clear layer covers the frame, the frame itself takes no touches (`pointer-events:none`); without that, Chrome stopped scrolling the page after a zoom.
- **Quality** Auto, 480p, 720p or 1080p. YouTube ignores quality requests from other sites, but it picks the quality by the size of its player. So the page draws the player at the size that gives the wanted quality and scales it to fit (`fit()` in `index.html`). A change takes a few seconds, and going down only affects video that is not loaded yet.
- **Next and Previous** find the current clip in `parts.json` by video, start and end. They are icons at the two ends of the bar, and larger buttons with the titles below. `go()` loads the next clip into the same page, because a browser leaves full screen when the page changes; the address changes too, so a reload opens the clip on screen.
- **Full screen** uses the page's own button at the end of the bar, so concept clips and texts stay visible. On a phone held sideways the video fills the screen. In both, the bar and the mouse pointer hide after 3 seconds without a move, a tap or a key. The first press where the hidden bar is only brings it back and presses nothing. A clear layer (`#cv`) lies over the video once it has started and takes all taps and clicks; it steps aside when the video's time stands still, because an advertisement may need a click.

Remembered on each device (browser `localStorage`): `speed`, `quality`, `min` (minimised), `auto` (the checkbox), `text` (Hinglish or English), `voice` (Hindi or English).

### Limits that cannot be changed from this page

- Browsers block sound until the first tap on a page.
- Quality is a strong hint, not a guarantee: on a slow connection YouTube can still show less, and a video has no more than what was uploaded.
- YouTube still shows advertisements, its round play or pause sign in the middle for a moment and on pause, and its own logo while a video loads.
- YouTube's rules for embedded videos ask that its player is not covered or changed. If YouTube ever blocks the clips for that reason, set `EDGE` to 0 and remove `#tt`.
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

Make one **work folder** (`S` below) and copy the files of `scripts/` into it. It will hold `titles.tsv`, `work/` (transcripts), `sheets/` (board photos), `out/` (the notes) and `final/` (PDFs and Excel). `SITE` is the folder that will go online, with `a/` in it. `FRAMES` is the folder `capture.mjs` writes to.

| Step | Command |
|---|---|
| 1 | `node fromlink.mjs <playlist or video link> S/titles.tsv` |
| 2 | `node subs.mjs S/titles.tsv S/subs`, `python3 joinsubs.py S S/subs`, then `python3 mkwork.py S` (make the folder `S/work` first) |
| 3 | `node capture.mjs`, then `python3 sheets.py S NN FRAMES` |
| 5 | `python3 check.py S NN`, then inside `S`: `python3 arith.py` |
| 6 | `python3 easycheck.py S NN` |
| 7 | `python3 voice.py S SITE NN`, then `python3 sync.py S SITE NN` |
| 8 | inside `S`: `python3 mkconcepts.py`, then `python3 extmap.py` |
| 9 | `python3 build.py S S/final https://chetan8859.github.io/clip-player/`, `python3 parts.py S S/parts.json`, then inside `S`: `python3 pdfcheck.py` |
| 9 | `python3 library/build_library.py` (reads the folders named in `subject.json`) |
| 10 | `node ghup.mjs a NN.json NN.hi.m4a NN.en.m4a`, then `python3 livecheck.py SITE 600` |

`fromlink.mjs`, `subs.mjs`, `capture.mjs`, `ghup.mjs` and `player_test.mjs` control a Chrome window that was started with remote debugging on port 9222 and is signed in by the owner. `capture.mjs` is written for Windows (it uses the `TEMP` folder).

1. **List the lectures.** `fromlink.mjs` writes `titles.tsv` from the link: one line per lecture, video ID, a tab, then the title. The line number is the lecture number, so delete lectures you do not want before going on. Private and deleted videos are left out.
2. **Subtitles.** `subs.mjs` plays each video for a moment, muted, and saves its original subtitles and YouTube's English translation, one file per video. It can be started again and goes on where it stopped; a video without any subtitles is reported as FAIL. `joinsubs.py` puts them together as `hi.json` (`{videoId: [[start in ms, length in ms, text], ...]}`) and `en.json` (the same inside `{"en": ...}`), and prints the line of video lengths that step 3 needs. `mkwork.py` turns them into `NN.txt` and `NN.hi.txt`, with the time in seconds at the start of each line. If a playlist also has long marathon videos, look for parts that repeat other lectures, so they are not written twice.
3. **Photos of the board.** Put the line from `joinsubs.py` at the top of `capture.mjs`. It saves one picture every 45 seconds through a muted browser tab. `sheets.py` puts four on a sheet. Look for frozen pictures: one lecture had the same picture for over an hour of video and had to be captured again.
4. **Write the notes.** An AI agent follows `BRIEF.md`, one agent per lecture, working through the video in parts of about 40 minutes. Main rules:
   - The board is the authority for figures and formulas, because automatic subtitles contain many mistakes.
   - Start a clip where the teacher begins the idea. One idea per concept, 15 minutes at most.
   - Every question links at least one concept, at the exact step that needs it.
   - Never invent a number. Anything worked out for the notes is marked as such, and anything doubtful goes in `check`.
5. **Check the notes.** `check.py` (format, times, links, parts of the video not covered), then `arith.py` (calculates the sums again).
6. **Write the easy versions.** Another agent follows `EASY.md`: 60 to 100 words per concept, 25 to 50 per reason, very simple words, and no symbols, because a voice reads them. Check with `easycheck.py`.
7. **Make the voices.** `voice.py` uses Microsoft Edge text to speech: `hi-IN-SwaraNeural` and `en-IN-NeerjaNeural`, both at -4% speed. All texts of a lecture go into one file with half a second between them. `sync.py` checks the timings.
   - GitHub's upload page takes 25 MB per file at most. If a voice file is larger, lower the audio rate: `python3 voice.py S SITE NN 27k` was enough for the longest lecture.
8. **Link concepts between lectures.** `mkconcepts.py`, then `extmap.py`. The table inside `extmap.py` is AFM's: write a new one for each subject.
9. **Build.** `build.py` makes the PDFs and the Excel, `parts.py` makes `parts.json`, and `build_library.py` makes the library data. Check the PDFs with `pdfcheck.py`.
10. **Upload and check.** See section 7.

Tools: Python 3 with `edge-tts`, `pymupdf`, `pillow`, `numpy` and `xlsxwriter`; Node.js; ffmpeg; Google Chrome (it also prints the PDFs).

## 6. How to add another subject

1. Make its notes as in section 5.
2. Copy `subjects/afm/subject.json` to `subjects/<id>/subject.json` (both in `scripts/library/`) and change: `id`, `short`, `name`, `course`, `teacher`, `color` (book cover), `order` (place on the shelf), `notes` and `parts` (where its files are), `chapters` (code and name, in order) and `lectures` (number and name).
3. Run `python3 build_library.py`. The result is in `site/data/` beside it. It stops with an error if a clip or chapter is missing. The new book appears without changing the page.
4. Put the subject's `parts.json` and easy texts in a folder with its id (`fr/parts.json`, `fr/a/NN.json`) and its voices in `clip-player-voices/<id>/a/`. Its links carry `sub=<id>`. AFM is the only subject without a folder.
5. The checking and building scripts contain AFM's chapter codes and lecture names (`CH`, `NAME`). Change those too.
6. Add the subject's study route to `build_plan.py` (order of chapters, hours, reasons) and run it, then run `mix.mjs` (section 10: it fixes after which concept each question comes). Without `plan-<id>.js` the dashboard cannot plan that subject.

To ask an AI assistant for it: *"Read the README of the clip-player repo. Make the subject [name] from this playlist: [link], the same way as AFM."*

### Learned with the third book (December 2026)

- **Long videos.** Split a video of more than about 2 hours into parts of about 90 minutes, one writer for each part. The transcript of a part goes on for 15 minutes after its end, so the last clip can finish. Clip numbers keep the letter of the part (`02c-C05`); the player reads only the first two digits. At the end the parts are joined into one file per lecture.
- **Two people for every part.** One agent writes, another one checks every record against the board photos. Only then the easy versions are written.
- **When the teacher seems wrong.** Work the question out yourself. The note keeps the teacher's figures, says what to write in the exam, and puts the doubt in `check`.
- **Board photos.** The part of the picture that shows the board is different for each teacher: change the crop in `sheets.py`, and leave the teacher's face out of the comparison.
- **No English subtitles.** YouTube gives none for videos of about 9 hours and more. Write from the Hindi text. For the word search, add the Hindi spelling of special terms to `HAND` in `build_words.py`.
- **Two books of one paper.** `pairs()` in `dash.js` lists which two subjects can share a plan.
- **A book with only full videos.** Put `"full": <number of videos>` into its line in `subjects.js` and give it an empty data and plan file. It is shown on the shelf until its clips are ready.
- **Test.** YouTube may show adverts for up to a minute in a test window. Press play only when the video is not playing; a second press pauses it.

## 7. How to change something and put it online

| To change | Edit | Upload |
|---|---|---|
| Player look or behaviour | `index.html` | `index.html` |
| Library look | `library/index.html` | `library/index.html` |
| Dashboard | `library/dash.js`, `library/dash.css` | the same files |
| How days are filled | `library/plan.js` | `library/plan.js` |
| Order or hours of chapters | `build_plan.py` | `library/data/plan-<id>.js` |
| A clip's start, end or title | the note, then build again | `parts.json` and `library/data/` (and rebuild the PDF and Excel) |
| An easy text or voice | `NN.easy.jsonl`, then `voice.py` | the three `a/NN.*` files |

1. Keep a copy of the old file.
2. Test on the PC first: put `index.html` and `parts.json` in a folder `site` beside `player_serve.mjs`, run `node player_serve.mjs`, then `node player_test.mjs http://127.0.0.1:8769/ 390 844 q` (the kinds of test are listed at the top of the file). Test at phone and computer sizes.
3. Upload on GitHub: open the folder, then *Add file*, *Upload files*, *Commit changes*.
4. Wait for GitHub Pages, usually about 5 minutes. Then refresh the page.

If a change goes wrong, open the file on GitHub, choose *History*, and take back the older version.

### Test list for the player

- A clip stops at its end, and Next opens the following part, also in full screen, from a question to a concept, and from one lecture to the next.
- The bar cannot leave the clip at either end.
- In a question, the teacher's concept clip starts by itself, once, and the question goes on after it.
- The space bar plays and pauses, and the arrow keys move 5 seconds, also right after a click on the video, and stop at both ends of the clip.
- Quality changes the picture after a few seconds, also inside a concept clip and in full screen.
- Holding plays at 2× and letting go returns to the chosen speed; a double tap moves 10 seconds; two fingers enlarge only the video.
- With the bar hidden, a tap where a button is shows the bar and presses nothing.
- YouTube's title stays away at the start, on pause and with the mouse on the video.
- Speed, quality, minimise and the checkbox are remembered after a reload.
- The easy version opens, speaks and closes.
- In full screen and on a phone held sideways, the bar hides while playing, comes back on a move or tap, and stays while paused.
- Phone upright, phone sideways, computer, full screen.

## 8. Good to know

- **This repo is public.** Do not upload the PDFs, the Excel, passwords, keys or personal details.
- The lectures belong to their teacher and channel. This project only links to them.
- The notes and easy texts were written by AI from the board and the subtitles. They were checked by scripts, and many answers were calculated again, but nobody has listened to every voice clip. Compare important figures with the lecture.

## 9. The study dashboard

`library/dash.js` opens over the library when the site is opened, and minimises to a circle in the corner. The player loads the same file, so the circle is there too. The player works without it.

| Tab | What it does |
|---|---|
| Today | Next clip, today's list, what is left from earlier days |
| Plan | Number of days, or a last date, gives the plan. Hours a day, days off, video speed and number of rounds can be set |
| All clips | Play anything without a plan |
| Tests | A timed test for every chapter, and places for RTPs and MTPs. Marks are kept |
| Timer | Homework, self practice, revision, mock test. The time is counted in Progress |
| Reminders | Classes and study times, an evening reminder, and calendar files |
| Progress | Done per chapter, and hours of the last seven days |

The name button at the top holds the people, their settings, and saving or loading progress as a file.

- **Plan.** `StudyPlan.make()` in `plan.js` puts the chapters of the route into the days. If the days are few, it leaves out repeats and extra questions first, and says what it left out. If they are many, it adds revision rounds. FR's order and hours are the teacher's own 15-day planner. AFM's order was worked out from what the lectures say each chapter needs, and its hours are an estimate.
- **People.** Each person has an own plan, progress, timer, reminders and settings. This is not a login: everything is in the browser's `localStorage` (`dash` for the list, `dash-<id>` for each person), and anyone using that browser can open it. Another device needs the saved file.
- **Notifications** come only while a page of the site is open, also in the background. A page that is closed cannot remind anyone without a server. The calendar file (`.ics`) covers that: the phone's or computer's own calendar gives the reminder.
- A clip counts as done when it has played to its end, or when it is ticked.

## 10. Chapter tests, RTPs and MTPs

The places are ready; the files are added later. A place works without a file too: timer, marks and plan are the same.

- **Chapter tests.** The plan puts one after every chapter. Each chapter has its own time: 1.8 minutes a mark, as in the exam, with 10 to 50 marks by the size of the chapter. The time can be changed on the test page. In the player, the next clip does not start by itself when a chapter's test is due.
- **RTPs and MTPs.** New scheme only, May 2024 and later. RTPs come after the first study, mock tests at the end of a revision. If the paper of a day has no file, the page offers another one that is ready.
- **Marks.** Under 50% in a chapter test: the chapter gets one and a half times the revision time when the plan is made again.

### How to bring files live

1. Put the PDFs in a folder. Names: `AFM RTP Nov 2026.pdf`, `FR MTP 2 May 2026 Answers.pdf`, `FR Test Ind AS 16.pdf`, `AFM Test Forex 60 min 30 marks.pdf`.
2. `node papers.mjs "<folder>" --dry` shows what it understood. Without `--dry` it uploads the files, then the list, and waits until the site shows them. On the owner's PC, "Bring papers live" in the "Papers to add" folder does both steps.
3. `links.txt` in the folder uses an address in place of a file: `AFM RTP Nov 2026 = https://...`. `chapters.txt` shows questions of a paper in the test of a chapter: `AFM RTP Nov 2026 | Forex = Q3, Q7`.

Files are public once they are live. RTPs and MTPs belong to ICAI; a link to its page is the alternative to a copy.
A file added with the buttons on a test page stays in that browser only (IndexedDB) and is not part of a saved progress file.

### Rules of the plan engine (`plan.js`)

- Every open concept clip and every open chapter test is always in the plan. What is left out is named.
- When days are few: fewer papers, then chapter tests at half length, then lectures without the question clips.
- A test or paper is never split. On short days it gets a day of its own.
- A finished plan is stored with the person (`plan.<subject>.snap`), so new files or code never move the days of a running plan.
- A plan that is made again keeps its number of rounds, and the time is shared by the work left in each round, so revision never disappears.
- Once a day, work left from earlier days is shared over the days that remain, with Undo. The teacher's 15-day planner is not touched.
- Storage: every field is checked when it is read, and yesterday's copy (`dash-<id>-bak`) is used if a record is damaged.

### Questions between the concepts

A plan does not only follow the lecture. All of this is decided when the plan is made and then stays fixed:

- **Order inside a chapter.** `mix.mjs` decides once after which concept each question comes and writes it into `data/plan-<id>.js`. A question never comes before a concept of its chapter that it needs (the clip list says which ones it needs), and waiting questions are spread out, about one after every 3 concepts. Run it after `build_plan.py`; the lecture's own order is kept in the same file under `lecture`.
- **Questions that come back.** Every question returns after 2, then 7, then 20 study days. The first one opens the day, the others stand between the concepts. Playing the clip again ticks it.
- **Recall check** after 5 concepts in a row without a question: three of them from memory.
- **Tests in between:** half-way through a chapter with 8 or more questions, and a mixed test of earlier chapters every 6th study day.
- **The end of the day** is always a question or a test, never a concept.

This takes about an eighth of the day (`mixIn()` in `plan.js`). It never pushes a chapter lecture or a revision round out of the plan; in a very short plan only the last question of the day stays. "Questions between the concepts: No" in the plan form gives the old kind of plan. `plan_test.mjs afm` and `plan_test.mjs fr` check these rules over 280 pairs of plans each.

## 11. Search for a word said in the lectures

The search box of a subject shows two lists: videos in which the word is said, with every moment, and clips with the word in their name.

- `python3 build_words.py` reads the subtitles (`hi.json`, `en.json`, kept on the owner's PC) and writes the word files. They hold word and time only. The transcripts are not in this repo.
- YouTube's English text stops after about 3 hours and is missing in the FR marathons. The script learns which Hindi spelling belongs to an English word (it sounds alike and is said at the same moments) and adds the moments that only the Hindi text has. `-v beta,lease` prints what it learned for these words. `HAND` lists spellings it cannot learn, `SAME` corrects YouTube's wrong English spellings, `SIDE` separates end/and and buy/by.
- A word also finds its longer forms (hedge, hedged). Several words must be said within 20 seconds of each other. Words in Hindi letters search the Hindi text.
- The subtitles are made by YouTube, so some words are misheard and will be missing or wrong.
- Run it again after adding a subject; add the subject's folder to `S` at the top.

## 12. Study codes: the same progress on every device

Every person gets a code of 12 letters and numbers (People page). Typed on another device, it opens the same plan and progress, and changes go both ways.

- **What is stored.** One parcel per code, locked in the browser (AES-GCM) with a key made from the code. The store gets an id made from the code, never the code, so its owner cannot read anything. Files added with the buttons on a test page and a running timer stay on their device.
- **Who can open it.** Anyone who has the code. "Make a new code" ends the old one. "Remove the online copy" deletes the parcel. A lost code cannot be found again without a device that still shows it.
- **Merging** (`sync.js`). The browser remembers what both sides last agreed on, so ticks from both devices are kept, a removed tick stays removed and study time adds up. If both made a new plan, the newer one is used; a plan the student made always beats one remade by the daily catch-up.
- **Without the internet** everything goes on in the browser and is sent later.
- **The store** is `scripts/library/sync-worker/worker.js`: a Cloudflare Worker with one Durable Object per code. It answers only this site, limits requests and new parcels per address, and deletes a parcel after 400 days without a change. Its address is in `library/data/sync.js`; an empty address switches codes off. `local.mjs` runs the same store on a PC for tests.

## 13. Install as an app

- `manifest.webmanifest` gives the name, icons and start page. Its scope is the whole site, so clips open inside the app too.
- `install.js` keeps the browser's own install question until the button is pressed. Where a browser has no such question (iPhone, Firefox, Safari), the button shows the steps instead.
- The offer appears once per browser. The button stays on the first page of the library and on the People page, and disappears inside the installed app.
- On an iPhone the app has its own storage and starts empty: the study code brings the progress over. The app needs the internet; nothing is kept for offline use.
