import { Profile } from '../models';

/**
 * ============================================================================
 * PLACEHOLDER CONTENT
 * ============================================================================
 * Written to be replaced. The shape is final; the facts are not.
 *
 * Anything marked [confirm] is an inference from the photographs in public/img/
 * and should be checked with Pragyasheel before this goes public. Replace the
 * values here and every page updates - no template needs touching (SRS 25).
 *
 * Note on voice: the site describes him in the third person, which is how the
 * original pages were written. His own writing - journal entries, psychology
 * notes - stays in the first person. Worth confirming this is intended.
 * ============================================================================
 */
export const PROFILE: Profile = {
  id: 1,
  name: 'Pragyasheel',

  location: 'Indore, Madhya Pradesh', // [confirm] SAGE University lanyard

  headline: 'A black belt, a mat full of attar, and a notebook of questions.',

  introduction:
    'He trains, sells, speaks and reads, usually in that order and usually on the same day. This is where the rest of it gets written down: business ideas he would defend in a room, notes on why people behave the way they do, and a journal kept mostly from the road.',

  story: [
    'He started karate as a child because someone in the family thought it would settle him down. It did not, particularly, but it gave him something better: a fifteen-year argument with his own patience. The same block, thrown ten thousand times, teaches you things a book cannot.', // [confirm] age and duration
    'Somewhere between that and a degree, he started selling attar. Not as a project or a case study, but on a mat, at night, at the edge of a road, talking to whoever stopped. He learned more about pricing, objection handling and human vanity in those months than in any classroom.', // [confirm]
    'He read psychology formally, took a degree in it, and then spent two years testing it on strangers at the side of a road. The gap between what the coursework predicted and what actually made someone stop walking is where most of the notes on this site come from.',
    'He is an atheist who reads Buddhist texts as instruction rather than religion. What he takes from them is narrow and practical: sit still, look at the thing honestly, want less. He would rather you knew that than assumed either half of it.',
    'He is not finished deciding what to do with any of it. That is the honest version, and it is the version this site is written in.',
  ],

  portraitImage: 'img/pragyasheel-portrait.jpg',
  portraitAlt:
    'Pragyasheel in a white kurta and beige Nehru jacket, wearing sunglasses and a printed cap, mid-laugh.',

  email: 'hello@pragyasheel.dev', // [confirm] real address needed

  socials: [
    { id: 1, label: 'LinkedIn', url: '#', detail: 'Work, and the formal version of it' },
    { id: 2, label: 'Instagram', url: '#', detail: 'Rides, food, training' },
    { id: 3, label: 'GitHub', url: '#', detail: 'This site, among other things' },
  ],

  /**
   * Not his own words about himself. His classmates went round the room
   * writing a few words for each person, and this was the list on the board
   * for him (public/img/pragyasheel-whiteboard.jpg). Generic by design - the same exercise was
   * done for everyone - so treat it as colour, not as self-description.
   */
  traits: [
    'Confident',
    'Public speaker',
    'Real',
    'Opinion',
    'Ethical',
    'Foodie',
    'Loyal',
    'Good listener',
    'Openness',
    'Carefree',
    'Independent',
    'Thoughtful',
    'Stoic',
    'Supportive',
  ],
};
