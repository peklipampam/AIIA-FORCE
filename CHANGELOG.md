# Changes

## v9.3.0 (27 December 2026)

**Term 1 is complete**
- 108 lessons instead of 51, written again page by page from the books: Grade 7 72 (before 36), Grade 5 36 (before 15). 1,096 questions instead of 284
- Grade 5 maths follows the order of the official Teacher's Guide: fractions, dividing by 2 to 5, time, kilometres and money are now in Term 1
- Grade 5 lessons show the text, the questions, the answers and the worked examples in English and Sinhala. "Sinhala first" in Admin turns the order around
- Listening tasks for Grade 7 English

**Read first, then answer**
- Lessons open part by part, with a reading time for each part and one question after it. No test, no practice and no "I know this" before every part has been read. The same rule holds for the 20 stories
- Arena, tests, papers and the daily mission ask only about lessons that were read
- Answers can be tapped after a short moment, so that nobody taps before reading

**No answer patterns**
- In the old questions the right answer was often the longest one (Grade 7: 43 of 100, Grade 5: 32 of 100, Islamic questions: 65 to 94 of 100; by chance it would be 25). Now it is 16 and 11 of 100 in the Term 1 lessons. The older bank, the stories and the legends were balanced, too. The release checks refuse a pack with such a pattern
- The least recently asked questions come first, the last 80 questions never come again in the same sitting, and the place of the right answer changes

**New**
- Planned revision, weekly plan, endless maths, progress page, school book page, family challenge, word questions in every practice, error report and backup reminder (see README)
- Triple I: an own place for each of the three, writing that is looked at, small letters, shapes, 13 new voice clips
- 224 new words, 610 recorded words for Term 1

**Changed**
- Questions of Terms 2 and 3 are the same as in v9.2.0. They get the same treatment before those terms start
- `maths-gen.js`, `pages.js` and `triple.js` are loaded when somebody opens their page for the first time; they are stored on the tablet with the app

**Kept**
- All progress of v8.6 to v9.2.0 is taken over. A lesson with a seal counts as read

## v9.2.0 (27 December 2026)

**New**
- Focus games, a new door for the older children and a button on the front page: Number hunt (tap 1 to 25 in order), Switch trail, Copy the lights, Remember the squares, Pairs, Colour trap, Find the odd one, Fast finger, Star catch, Number memory, Make the number, Quick count, Small to large, Word builder, Left or right, What is missing?
- One to eight players in the games: alone, two to four at the same time on one tablet, one after another, or a family cup with one champion. Other players can be added, only inside the games. Records and medals for everyone, a fair start for Grade 5
- A daily limit for games on every tablet (30 minutes, changed in Admin), and a tablet can be set to "Games only"
- Lessons for Term 2 and Term 3: 26 packs with 101 units. The term follows the date; a parent can choose another term in Admin and a child can look at the other terms
- 54 new drawings, 223 new tasks and 424 new words with recorded voices
- Term papers: a new paper for every subject and term at every tap, to print or to read, with all answers
- Triple I: the 46 single phonics sounds are now recorded by a person (Debbie Dann, buzzphonics, MIT licence, see `audio/CREDITS.txt`). A parent can still record them in the voice of the family. Also new: Find the Numbers, from 1 to 9
- Admin shows what is left before the children start: files, first PINs, term dates, cloud
- The first weekly cards, for 1 January 2027, are written. A parent reads and saves them in Admin
- Quick links to the games and to Triple I on the Home Screen icon (Android)

**Changed**
- Tests, revision, words and questions use the lessons of the chosen term and the terms before it
- The words of a term are opened unit by unit in all three terms

**Kept**
- All progress of v8.6 to v9.1.1 is taken over

## v9.1.1 (26 December 2026)

**New**
- Tap any word: more than 1,900 everyday words with a Sinhala meaning, found also in other forms (plants, carried, went). Before, only 108 words had a meaning when a child tapped them
- Weekly cards for the weekend: three news stories, table talk and a quiz. An assistant writes them, the parent pastes them in Admin, reads them and saves them

## v9.1.0 (26 December 2026)

**Repaired**
- Listen & Match crashed; seven doors could not be opened; the time lock covered the PIN pad; "Promote" removed the child from every door
- Dates followed UTC, so early mornings in Sri Lanka counted for the day before
- A damaged lesson file stayed damaged after Verify/Repair; now it is fetched again by itself and checked with SHA-256
- Cloud merge brought back items that a child had cleared; a long text was cut into invalid JSON; the secret key could not be set from the script editor
- 181 hidden copies in the older question bank are left out, about 110 strange English sentences are rewritten, five wrong option sets are corrected
- Term numbers of the Grade 7 units now follow the books

**New**
- 14 rewritten Term 1 packs: 51 units, 284 questions, 128 tasks (type, match, order, table, drawing), 43 diagrams
- Eight printable written papers with model answers; the scholarship Paper II sheets are in Sinhala
- Word list with 395 words, gap sentences, meanings in English and Sinhala, and recorded voices
- Daily mission of five cards, silent check of skipped units, exam season, pre-class and revision lists
- Paper I practice in Sinhala with 26 kinds of picture and number puzzles
- Reading Lounge, Legends & Wonders, riddles, study skills, shadowing
- Award cabinet, family quest, Host Studio with turns, weekly summary
- Triple I: recorded voices, phonics in seven steps, first little books, Sleepy World, family recordings of the phonics sounds
- One-click cloud set-up, one link for every tablet, update bar, one-ZIP updates from a phone

**Kept**
- All progress of v8.6 to v9.0.2 is taken over
