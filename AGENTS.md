# Rules for anyone building here, human or AI

Read PLAN.md first. It says what to build next and when a world counts as done.

## What we are making

A world is one small browser game about one hard idea. It can only be won by
understanding the idea and using it on a case the player has never seen.

## Building rules

1. **Code decides what happens, never a language model.** No model calls, no
   network calls, no accounts, no tracking. Web fonts are the one exception.
2. **No dependencies.** One `worlds/<name>/index.html` per world, plain
   JavaScript. Keep the pure logic between `/*logic*/` and `/*end*/`, with no
   page access in it, so tests can load it.
3. **Guessing must fail.** Count or simulate how often random play wins the
   final part, and put that number in a test. Aim for 5% or less.
4. **The final part is new.** It uses a case the player has not met, made
   fresh each time, and checked by code to have exactly one right answer.
5. **Real behaviour only.** If a game says neurons learned something, they did,
   in the page, while the player watched. Never play back a fake result.
6. **Plain words.** Short sentences, no jargon before the player needs it, and
   honest about what the model leaves out. Link a source for every factual claim.
7. **It works for everyone.** Phone and desktop, light and dark, keyboard,
   reduced motion, and buttons at least 44 pixels high.
8. **Never weaken a test to make it pass.** Fix the world, or write down in
   PLAN.md why the test was wrong.

## Work rules

- Do one step from PLAN.md, finish it, check it, commit it, then take the next.
- A step is done when `npm test` and `npm run play` pass and you have looked at
  the screenshots yourself.
- Update the log in PLAN.md in the same commit: what changed, what the numbers
  were, what is still weak.
- Never merge into `main`. The owner does that.
- This repository is public. Put nothing in it about the owner's life, plans,
  customers or prices, and no keys.
- When every step is done, stop. Don't invent work to use up time.

## Code Review Rules

### Can this world be won without understanding?

Flag any route to the end by guessing, by repeating what an earlier screen
showed, or by reading the answer from the page's text or labels. Describe the
route step by step. The safe path is a fresh final case with one right answer.

### Does the page claim something its code doesn't do?

Flag any sentence on screen that the logic contradicts, any animation that shows
a result the code did not compute, and any final case with two right answers.

### Can the player get stuck?

Flag any state with no way forward, on touch and on keyboard.
