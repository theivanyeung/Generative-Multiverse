# Generative Multiverse

The research and development home of Project Emergence: worlds you learn from by
predicting, breaking and explaining them, with a built-in test of whether the
learning carries over to situations you haven't seen.

**Nothing here is proven yet.** This first version exists to find out whether the
approach beats a good explanation.

## The first world

A forest burns from its left edge. The learner chooses how full it is, predicts
the damage and lights it, until they can say where the damage jumps and why. Then
they answer questions about orchards, phones, vaccines and street lamps.

Each participant is assigned by chance to one of two versions:

| | Experiment | Read |
| --- | --- | --- |
| Before | 3 questions | the same 3 |
| Learn | predict and burn at least 6 forests, name the tipping point | read the explanation, with pictures and the full curve |
| Explain | write the idea in their own words, then read the same explanation | write the idea in their own words |
| After | 6 new situations | the same 6 |
| A week later | 5 more | the same 5 |

One question in each test has no tipping point at all. It catches people who
learned to answer "tipping point" to everything.

## Run it

```
npm start      # then open http://localhost:8000
npm test       # Node 20 or later, nothing to install
```

Add `#open` or `#read` to the address of a fresh session to choose a version by
hand. Those sessions are marked `armChosenByHand` and must be left out of results.

Answers stay in the participant's browser. "Copy my results" gives them the JSON
to send back.

## Two rules of the code

1. **Code decides what happens, never a language model.** A world is plain data
   (`src/worlds.js`) run by one small engine (`src/engine.js`). AI may later write
   new worlds, but `validateWorld` checks them and the engine computes every outcome.
2. **The answer key is checked by simulation.** Every question about a quantity in
   `src/items.js` is recomputed by the tests, which fail if the marked answer is
   not the only one that fits.

## Known limits

- One idea, one world and 14 questions that have not been tried on people yet.
- The experiment version is likely to take longer. Time per stage is recorded, so
  compare gains per minute as well as gains.
- Assignment is a coin flip in each browser, so small groups can be uneven.
- A participant who clears their browser or changes device loses the follow-up.
