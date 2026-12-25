# Hanzi Learner

A minimal web app for learning Mandarin vocabulary. It covers all of **HSK 3.0, levels 1 to 9** (10,940 words), using the HSK syllabus published in November 2025.

## Features

- **Character lessons.** Each word shows its pinyin and English meaning. Tap its characters, in order, from a grid of nine. Missed words come back at the end of the lesson.
- **Flashcards.** Save any word to a deck, create as many decks as you like, or search the full HSK list and add words yourself. You can also make custom cards.
- **Spaced repetition.** Reviews use an Anki-style SM-2 scheduler: learning steps of 1 and 10 minutes, Again / Hard / Good / Easy, an ease factor per card, and a daily limit for new cards.
- **Daily flames.** Finish a lesson or review 10 cards to keep your streak going.
- **Audio.** Words are read aloud by your device's Mandarin voice, if it has one.
- **Works offline-friendly.** There is no account and no server. Progress stays in your browser, and you can copy a backup and restore it on another device.

## Run it

It's a static site with no build step.

```bash
# from the project folder
python3 -m http.server 8000
# then open http://localhost:8000
```

Opening `index.html` directly from disk won't work, because the word lists are loaded with `fetch`.

### GitHub Pages

1. Push this folder to a GitHub repository.
2. Go to **Settings › Pages** and choose **Deploy from a branch**, branch `main`, folder `/ (root)`.
3. The app will be live at `https://<your-username>.github.io/<repo-name>/`.

## Project layout

```
index.html        page shell
style.css         styles (light and dark)
app.js            the whole app: lessons, flashcards, scheduler, streak
data/hsk*.json    word lists, one file per level: [hanzi, pinyin, English]
tools/build_data.py   rebuilds data/ from the source lists
```

## Data sources and licences

- **Word lists and pinyin:** HSK 3.0 syllabus (Nov 2025), from [krmanik/HSK-3.0-words-list](https://github.com/krmanik/HSK-3.0-words-list).
- **English definitions:** [CC-CEDICT](https://cc-cedict.org/wiki/), licensed [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Definitions were shortened, and a few were edited by hand. The files in `data/` are therefore shared under CC BY-SA 4.0.
- **Code** (`index.html`, `style.css`, `app.js`, `tools/`) is under the MIT License. See `LICENSE`.
