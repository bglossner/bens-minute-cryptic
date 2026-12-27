## High Level

Build a webapp with Vite in TypeScript has the following 2 pages for now:
1. Home page: A "home" page with a list of Ben's Minute Cryptic questions that you can click on
2. Question page: When a question is clicked from the home page, the question is navigated to and they get a standard "Minute Cryptic" experience.

## Terminology

- Minute cryptics: (their questions) refer to the ones demonstrated on https://www.minutecryptic.com/. They consist of some sort of word/letter/weirdplay in the form of definition(s), fodder(s), and indicator(s) and an answer with some number letters.

## Tech Stack

Assume this is frontend only. It should build assets that can be deployed to S3 or a similar technology where a user loading the base asset (i.e `index.html`) can load the entire site.

The site should be built with TypeScript using Vite. Use React for the frontend with `zustand` for the store. Persist data for now into local storage (assume a working web browser and its APIs). Use react testing library (built in one) for writing simple UI tests that should act as regression tests when you are done with each task to verify things are working. Add regression tests as new features are built.

Suggest a nice framework for well-styled buttons and UI (styling framework).

Ensure the webpages are both desktop and mobile friendly. Use hash routing for now (feel free to use a library) so that subpages still can load if the root URL is not hit and we end up using GitHub pages instead of S3.

## Home page

The home page should have a small welcome piece at the top and then a list of questions available, with a check mark next to each completed question. The question likely is not fully displayable on the page so reduce it to some number of consistent characters. Each question should have a consistent number (like 1., 2., 3., etc).

When clicking a question, navigate to `/question/<number>` (hash route of that).

## Question Page

On the question page, it should show the normal minute cryptic screen when a user clicks to "play" on the real website (https://www.minutecryptic.com/). When doing so, they should have the ability to:
- Include ability to go back to home page.
- See the full question and number of letters (like (7) if 1 seven letter word or (5, 5) if 2 words, each 5 letters)
- Be able to type in the answer into boxes
- Be able to reveal indicators/fodder/defintions or letters through "hints" button
  - Only show which are relevant (some questions may have only definitions or only fodder, etc)
  - On showing, reveal by highlighting. Keep them highlighted in color matching reveal type.
  - On revealing letter, reveal the next letter left to right
- Have "check" button to check if the answer is correct. Give visual indicator if wrong. If correct, show confetti and mark as complete in local storage.
- Save progress in local storage for what has been typed in/revealed for hints automatically
- have button "reset" that resets the question as if it's never been attempted. Give dialog asking them to confirm before resetting.
