# AIIA FORCE v9.3.0

A family learning app that works without internet. It is made for two Grade 7 students (A1, I1), two Grade 5 students (A2, I2) and Triple I Force (ages 3, 4 and 6). There are no ads. Triple I has no outside links at all.

## What is inside

- **Term 1 from cover to cover:** 108 lessons (72 for Grade 7, 36 for Grade 5) with 428 parts and 1096 questions. All 501 printed pages of the Term 1 chapters in ten textbooks belong to a lesson. Grade 5 maths follows the official Teacher's Guide, Grade 5 environment the six official themes of the term
- **Read first, then answer:** a lesson opens part by part. After each part the text closes and one question about it follows. A miss leads back to the text and brings another question. The test opens when every part has been read. A parent can switch the rule off in Admin
- **No patterns to remember:** the right answer is not longer than the wrong ones, never stands three times at the same place, and a question comes back only when all other questions of the lesson have been asked
- **Planned revision:** a finished lesson comes back after 3, 7, 21 and 60 days with two questions. "I only guessed" brings it back sooner
- **Endless maths:** 52 kinds of sums in three levels, new every time, with every step of the working; for Grade 5 also in Sinhala
- **Parents:** a weekly plan for the term, progress of the last eight weeks, what to do this week, the list of school books with chapters and pages, a reminder for the backup and a text for "something does not work"
- **Family challenge of the day:** one question, then teach a brother or sister. When all four have done it, the family gets a star
- Lessons for Terms 2 and 3 are inside, too (101 lessons). They open with the date of the term and get the same treatment as Term 1 before those terms start
- 486 more tasks: type a number, match pairs, put steps in order, read a text or a table, listen and answer, name the parts of a drawing
- Focus games: tap 1 to 25 in order as fast as you can, and 15 more games for attention, memory and speed, for one to eight players, with a daily limit
- A new printable paper for every subject at every tap, with all answers; papers in the style of the exams; 1,961 older practice questions; a 40-question Paper I practice with new picture puzzles every time
- 20 stories and 1,043 words with a gap sentence, an English and a Sinhala meaning; 1,033 words have a recorded voice. Tap any word in a lesson or story: more than 1,900 everyday words have a Sinhala meaning
- Triple I: an own place with stars and stickers for each of the three, three things a day that fit the age, writing with the finger (ABC, abc, 123, shapes) where only a filled letter gives a star, a game for small letters, 454 recorded voice clips, 14 real animal and vehicle sounds, phonics, numbers from 1 to 9 and Sleepy World, all in English
- A daily mission of five cards, an award cabinet, a host studio for family rounds and weekly cards that a parent reads and saves first

## Put it online (GitHub Pages)

1. Unpack the ZIP on a computer. If the repository already holds v9.0.2, leave out the folder `assets`: it has not changed. Upload everything else to the root of the repository in one step, with the folders `audio`, `diagrams`, `packs` and `tests`. In a new repository upload `assets` first, because GitHub takes up to 100 files at a time.
2. Commit to `main`. GitHub Pages publishes the app after about one minute.
3. Open the app on each tablet while it is online, close it and open it again. Later versions show a bar with **Restart now**. Progress from v9.0.2 and older versions is kept.
4. In **Admin → Offline packs**, tap **Download what is missing** and wait until every file is on the tablet. The app then works in aeroplane mode.

The old files `README.txt`, `data-v6.js` and `placeholder` in the repository are not used. You can delete them.

### Update from a phone with one ZIP

The job in `.github/workflows/unpack-release.yml` unpacks a release for you. It tests the ZIP first. If a check fails, nothing changes.

1. Only once: if the job is not in the repository yet, choose **Add file → Create new file**, name it `.github/workflows/unpack-release.yml`, paste the text of that file from the ZIP and commit. Then create the file `release/README.md` in the same way, with one word in it.
2. For every release: open the folder `release`, choose **Add file → Upload files**, pick the release ZIP and commit to `main`.
3. Open the tab **Actions** and wait for the green tick. The app is live about one minute later.

## Share progress between tablets (optional)

1. Open your Google Sheet, then **Extensions → Apps Script**. Replace the code with `Code.gs`.
2. **Deploy → New deployment → Web app**. Run as: Me. Access: Anyone. Copy the web app address.
3. In the editor choose the function `setupAiia` and tap **Run**. The log shows one setup link.
4. Open that link once on every tablet. The link contains the secret key, so do not post it anywhere. Run `newSecretToken` if it ever gets out.

## PINs

PINs are kept only as SHA-256 codes. Change every starting PIN in **Admin** before the children use the app. Never write a PIN, a key or a setup link in this repository: it is public.

## For developers

- `npm run verify` checks the code, every pack, every diagram, every sound, the doors, the grade walls, the move from v9.0.2 and the cloud merge. It needs Node 18 or newer and no packages.
- `packs/`, `diagrams/`, `audio/`, `catalog.json`, `master_lexicon.json` and `data-v91.js` are generated. Change them in the source kit and build again, because every file has a checksum in `catalog.json`.
- The change history is in `CHANGELOG.md`.
