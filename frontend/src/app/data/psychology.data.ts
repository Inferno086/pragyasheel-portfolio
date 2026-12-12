import { PsychologyNote } from '../models';

/**
 * PLACEHOLDER CONTENT - illustrative notes in his voice.
 *
 * These are not essays and not blog posts (SRS 12). Each is a small piece of
 * reasoning with its weakest point stated openly, which is the thing that
 * makes the section worth having.
 */
export const PSYCHOLOGY_NOTES: readonly PsychologyNote[] = [
  {
    id: 1,
    slug: 'why-nobody-stops-for-someone-waiting',
    question: 'Why will people walk past a seller who is waiting, and stop for one who is busy?',
    observation:
      'On the first night I sold nothing while sitting still and watching the road. On the second I opened a bottle and occupied myself, and people stopped. Same mat, same product, same street.',
    hypothesis:
      'Being watched carries a social cost. A stranger who is clearly waiting for you turns walking past into a small refusal, so people avoid entering the situation at all. A seller who is occupied removes the cost, and approaching becomes voluntary.',
    examples: [
      'Shops where a salesperson approaches at the door are ones people browse in less.',
      'Street performers draw a crowd once a crowd exists, and almost never before.',
      'Someone eating alone in a restaurant will look at a phone rather than the room.',
    ],
    openQuestion:
      'This does not explain why the same people will happily approach a busy counter and queue. Attention cost should apply there too. Something about a queue makes the approach legitimate and I cannot yet say what.',
    references: ['Goffman, on the presentation of self in everyday situations'],
    confidence: 'Working theory',
    recordedOn: '2026-08-16',
  },
  {
    id: 2,
    slug: 'the-plateau-is-not-a-plateau',
    question: 'Why does skill feel like it stops improving when it has not?',
    observation:
      'Two years of karate between blue and brown belt where nothing measurably improved, followed by a sudden jump that felt unearned in the week it happened.',
    hypothesis:
      'Skill improves continuously but is only measurable in steps, because the tests we have are coarse. The plateau is a property of the measuring instrument, not of the learning.',
    examples: [
      'Language learners describe the same wall at roughly the same point.',
      'A grading exposes ability that was already there rather than creating it.',
    ],
    openQuestion:
      'If this were entirely true, finer-grained measurement would remove the plateau. It does not seem to. People with detailed metrics still describe the same flat stretch, so at least part of it is real and not perceptual.',
    references: [],
    confidence: 'Fairly sure',
    recordedOn: '2026-05-22',
  },
  {
    id: 3,
    slug: 'buying-the-story',
    question: 'Do people pay more for a product, or for a defensible reason to have bought it?',
    observation:
      'Customers who heard where the attar came from paid without negotiating. Customers who were told only the price negotiated almost every time.',
    hypothesis:
      'Price resistance is partly the absence of an account they can give later. Given a reason that survives being repeated to someone else, the negotiation stops.',
    examples: [
      'The same bottle, explained, sold at a higher price than it did unexplained.',
      'People repeat the origin story to the friend standing next to them, unprompted.',
    ],
    openQuestion:
      'I cannot separate this from simple reciprocity - I spent time on them, so they felt obliged. The clean test would be a written explanation with no person attached, and I have not run it.',
    references: [],
    confidence: 'Loose hunch',
    recordedOn: '2026-06-30',
  },
  {
    id: 4,
    slug: 'discipline-as-decision-avoidance',
    question: 'Is discipline actually self-control, or is it just having fewer decisions to make?',
    observation:
      'I have never once decided whether to train. It was fixed at a time, in a place, with people expecting me. The things I am undisciplined about are all things I decide each morning.',
    hypothesis:
      'What gets called discipline is mostly structure. The disciplined person is not winning a daily argument, they have arranged their life so the argument does not occur.',
    examples: [
      'Fixed class times sustained fifteen years of training.',
      'Reading, which has no fixed time, has been abandoned repeatedly.',
    ],
    openQuestion:
      'Plenty of people have the structure and still do not turn up, so structure is clearly not sufficient. Either something else is doing work, or the structure has to be social to hold.',
    references: [],
    confidence: 'Working theory',
    recordedOn: '2026-04-08',
  },
];
