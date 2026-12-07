---
name: add-words
description: Add this week's spelling words to the Spelling Quest app, for a given class (Year 5/6 or Year 3/4). Generates a kid-friendly memory hint and an example sentence for each word, writes them into that class's data/words-<class>.json, then commits and pushes so the live GitHub Pages site updates. Use when the user gives a list of spelling words for the week, e.g. "/add-words Year 5/6: cat, giraffe, necessary" or "here's this week's Year 3/4 spelling list: ...".
---

# Add weekly spelling words

This repo is a static web app ("Spelling Quest") used by more than one class. Each class has
its own word list file: `data/words-year5-6.json` (Year 5/6) and `data/words-year3-4.json`
(Year 3/4). This skill turns a raw list of words into a complete, practice-ready list and
publishes it for one class.

## Steps

1. **Work out which class this is for.** Look for an explicit mention ("Year 5/6", "Y3/4",
   "the younger class", etc.) in the user's message. If it's genuinely ambiguous, ask which
   class before doing anything else &mdash; don't guess, since writing to the wrong file would
   publish the wrong words to a whole class.

2. **Parse the input** the user gave (comma, newline, or numbered-list separated). Clean up
   stray punctuation/whitespace. If the user also gave a label for the week (e.g. "Week 7" or
   a date), use it; otherwise default the label to `Week of <coming Monday's date, "D MMMM">`,
   where "coming Monday" is the next Monday strictly *after* today (if today is itself Monday,
   that's 7 days ahead, not today) &mdash; this avoids relabeling the week already in that
   class's file when this runs late in the week. Check the current file's `label`/`updatedAt`
   too, and bump to the following Monday instead if the computed label would collide with it.

3. **For each word, generate:**
   - `hint`: a short, kid-friendly memory aid aimed at the class's age group (Year 3/4 is ages
     7-9, Year 5/6 is ages 9-11 &mdash; keep Year 3/4 hints and sentences a little simpler).
     Prefer something that targets the specific tricky part of the word (a silent letter, a
     double letter, an unusual letter combination) over a generic mnemonic. Keep it to one
     short sentence/phrase. Examples already in the app: "one collar, two sleeves (1 c, 2 s)"
     for *necessary*, "big elephants are ugly" for *beautiful*.
   - `sentence`: one natural example sentence that uses the word, suitable for a child that
     age, using UK English spelling/vocabulary (this app's existing content uses UK
     conventions).
   - `id`: a short url-safe slug derived from the word (lowercase, non-letters stripped) plus
     the week's date, e.g. `necessary-2026-10-26`, so a repeated word in a later week gets a
     fresh id and fresh mastery tracking rather than silently reusing old progress.

4. **Write `data/words-<class>.json`** (`year5-6` or `year3-4`), replacing its current
   contents, matching this exact shape:
   ```json
   {
     "label": "Week of 26 October",
     "words": [
       { "id": "necessary-2026-10-26", "word": "necessary", "hint": "...", "sentence": "..." }
     ],
     "updatedAt": "<current ISO 8601 timestamp>"
   }
   ```

5. **Commit and push** directly to `main` (this has standing approval from the user — no need
   to ask each time this skill runs):
   ```bash
   git add data/words-<class>.json
   git commit -m "Add spelling words (<Year 5/6 or Year 3/4>): <label>"
   git push
   ```
   Use the attribution footer from the system reminder in this session, if one is given.

6. **Confirm** to the user: say which class this was for, list the words added with their
   generated hints, and note that the live site (GitHub Pages) will pick it up within about a
   minute. Remind them this doesn't touch any device's saved practice progress (mastery is
   tracked per device from the words' new ids).

## Notes

- If the right `data/words-<class>.json` or the repo isn't found in the current directory, say
  so rather than guessing a path.
- If the user's word list is empty or unparseable, ask them to resend it rather than guessing.
- Keep hints and sentences appropriately short — this renders on a phone-sized screen.
- Adding words for one class never touches the other class's file.
