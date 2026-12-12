import { KarateProfile } from '../models';

/** PLACEHOLDER CONTENT - style, dojo and grading dates need confirming. */
export const KARATE: KarateProfile = {
  style: 'Shotokan', // [confirm]
  currentRank: 'Black belt, first dan',
  yearsTraining: 15,
  dojo: 'Indore', // [confirm]

  opening: [
    'Karate is the oldest thing in his life. Longer than any friendship, any job, any idea on this site.',
    'People assume the interesting part is the fighting. It is not. The interesting part is that the syllabus asks you to do the same movement for a decade and find something new in it every year, and that this turns out to be true.',
  ],

  /**
   * The Japanese terms are here because they name things English does not
   * have single words for - not as decoration. Each one is paired with where
   * it actually shows up outside the dojo.
   */
  lessons: [
    {
      id: 1,
      term: '型',
      reading: 'kata',
      meaning: 'A fixed sequence, practised until it needs no thought.',
      application:
        'He builds routines the same way. Decide the sequence once, when you are calm, so you are not deciding it at 6am when you are not.',
    },
    {
      id: 2,
      term: '残心',
      reading: 'zanshin',
      meaning: 'The attention you keep after the technique has finished.',
      application:
        'Most people stop paying attention the moment a thing is delivered. The customer who buys is not the end of the sale.',
    },
    {
      id: 3,
      term: '初心',
      reading: 'shoshin',
      meaning: "The beginner's mind. What you know before you know better.",
      application:
        'The reason he still asks obvious questions in rooms where nobody else will.',
    },
    {
      id: 4,
      term: '稽古',
      reading: 'keiko',
      meaning: 'Practice. Literally, to think about the old.',
      application:
        'Repetition is not the opposite of progress. It is the mechanism.',
    },
  ],

  milestones: [
    {
      id: 1,
      belt: 'white',
      rank: 'Beginner',
      period: '2010',
      description: 'Turned up. Understood nothing. Came back the following week.',
    },
    {
      id: 2,
      belt: 'yellow',
      rank: '9th kyu',
      period: '2011',
      description: 'The first grading. The first time the nerves were useful.',
    },
    {
      id: 3,
      belt: 'orange',
      rank: '8th kyu',
      period: '2012',
      description: 'Basics stopped being embarrassing and started being work.',
    },
    {
      id: 4,
      belt: 'green',
      rank: '6th kyu',
      period: '2014',
      description:
        'Started competing. Learned that a technique that works in the dojo can vanish under pressure.',
    },
    {
      id: 5,
      belt: 'blue',
      rank: '4th kyu',
      period: '2015',
      description: 'The plateau. Two years where nothing visibly improved.',
    },
    {
      id: 6,
      belt: 'brown',
      rank: '2nd kyu',
      period: '2016',
      description:
        'Began teaching the younger group, which is when he found out he had not understood the basics at all.',
    },
    {
      id: 7,
      belt: 'black',
      rank: '1st dan',
      period: '2019',
      description:
        'Graded. The grade that is widely misunderstood as an ending.',
    },
  ],

  gallery: [
    {
      src: 'img/pragyasheel-stance.jpg',
      alt: 'Pragyasheel in a shirt and tie standing in a karate guard position on a paved campus walkway.',
      caption:
        'Campus, between classes. The stance does not switch off because the uniform changed.',
    },
  ],
};
