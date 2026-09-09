import { Interest } from '../models';

/**
 * PLACEHOLDER CONTENT.
 *
 * Anime sits in this list next to food and riding rather than above them,
 * which is the design decision that keeps the site from reading as a fan page
 * (SRS 47). The notes matter more than the titles - anyone can list One Piece.
 */
export const INTERESTS: readonly Interest[] = [
  {
    id: 1,
    name: 'Long-running anime',
    kind: 'Anime',
    note: 'He is drawn to the ones that take hundreds of episodes to make a point, which is roughly how he feels about karate and about business. The commitment is the appeal.',
    picks: ['One Piece', 'Naruto', 'Dragon Ball Z', 'Hunter x Hunter'],
  },
  {
    id: 2,
    name: 'Isekai, with reservations',
    kind: 'Anime',
    note: 'Enjoys the premise and is unusually critical of the execution. Will argue that most of the genre wastes its own setup within four episodes.',
    picks: ['Re:Zero', 'Mushoku Tensei'],
  },
  {
    id: 3,
    name: 'Films that are mostly conversation',
    kind: 'Film',
    note: 'Little patience for spectacle. Prefers two people in a room disagreeing well.',
    picks: ['12 Angry Men', 'Before Sunrise', 'The Social Network'],
  },
  {
    id: 4,
    name: 'Eating properly',
    kind: 'Food',
    note: 'Wrote "Foodie" on his own list of traits, which is the only word on it that needs no explanation. Indore helps.',
    picks: ['Sarafa at midnight', 'Poha, argued about seriously', 'Anything from a cart'],
  },
  {
    id: 5,
    name: 'Night rides',
    kind: 'Riding',
    note: 'Cold, loud, and demanding enough that nothing else fits in his head while it is happening. The least productive thing he does and the one he defends hardest.',
    picks: ['Empty highway after the lights end', 'Four degrees and a borrowed jacket'],
  },
  {
    id: 6,
    name: 'Series he refuses to rush',
    kind: 'Film',
    note: 'Watches a great deal of television and is unusually strict about it: one episode at a time, no second screen. Says a show you half-watched is a show you did not watch.',
    picks: ['Slow-burn crime', 'Courtroom drama', 'Anything with a good ensemble'],
  },
  {
    id: 7,
    name: 'Reading about people',
    kind: 'Reading',
    note: 'The degree was in psychology, so this is the one interest that is also the qualification. Keeps a list of what he actually finished, because he does not trust his own memory of it.',
    picks: ['Behavioural economics', 'Research he can pick holes in', 'Stoic writing, taken practically'],
  },
  {
    id: 8,
    name: 'Buddhist texts, without the religion',
    kind: 'Practice',
    note: 'He is an atheist and says so first, then reads them anyway. What he takes is narrow and practical: sit still, look at the thing honestly, want less. Not a belief system, a set of instructions that happen to work.',
    picks: ['Sitting still, badly, most mornings', 'Peace as a practice rather than a mood', 'Self-discovery, minus the incense'],
  },
  {
    id: 9,
    name: 'Speaking in front of people',
    kind: 'Practice',
    note: 'Discovered late that he enjoys a microphone considerably more than is reasonable. Treats it as a skill to be graded, not a gift.',
    picks: ['University events', 'Arguing a pitch out loud before writing it down'],
  },
];
