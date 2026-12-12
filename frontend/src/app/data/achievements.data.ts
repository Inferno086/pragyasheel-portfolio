import { Achievement } from '../models';

/**
 * PLACEHOLDER CONTENT - real dates and titles required before publishing.
 *
 * Deliberately interleaved rather than grouped by category. Read in order,
 * a belt grading sits next to a first paying customer, which is the point the
 * timeline is making (SRS 8).
 */
export const ACHIEVEMENTS: readonly Achievement[] = [
  {
    id: 1,
    title: 'First day at the dojo',
    period: '2010',
    sortYear: 2010,
    category: 'Karate',
    description:
      'Enrolled as a child, largely against his own wishes. Stayed for fifteen years.',
    pivotal: true,
  },
  {
    id: 2,
    title: 'First inter-school competition',
    period: '2013',
    sortYear: 2013,
    category: 'Sport',
    description:
      'Lost in the second round. Remembers the exact mistake and still uses it as an example.',
    note: 'He brings this up more often than the wins.',
    pivotal: false,
  },
  {
    id: 3,
    title: 'Brown belt',
    period: '2016',
    sortYear: 2016,
    category: 'Karate',
    description:
      'The grade where the syllabus stops adding techniques and starts removing excuses.',
    pivotal: false,
  },
  {
    id: 4,
    title: 'State-level medal',
    period: '2017',
    sortYear: 2017,
    category: 'Award',
    description: 'Kumite, in his weight category.',
    pivotal: false,
  },
  {
    id: 5,
    title: 'Black belt, first dan',
    period: '2019',
    sortYear: 2019,
    category: 'Karate',
    description:
      'Seven years of the same movements, graded in an afternoon. He describes the day as an anticlimax, which is roughly the correct response.',
    note: 'The belt is black because it is old, not because it was awarded black.',
    pivotal: true,
  },
  {
    id: 6,
    title: 'Started at SAGE University',
    period: '2021',
    sortYear: 2021,
    category: 'Education',
    description:
      'Psychology. He picked it to find out why people do what they do, and has been failing to stop asking ever since.',
    pivotal: true,
  },
  {
    id: 7,
    title: 'Began selling attar',
    period: '2023',
    sortYear: 2023,
    category: 'Business',
    description:
      'A mat, a roadside, and about forty bottles. First unprofitable month, then not.',
    note: 'The most useful thing on this timeline, by his own estimate.',
    pivotal: true,
  },
  {
    id: 8,
    title: 'Spoke at a university event',
    period: '2024',
    sortYear: 2024,
    category: 'Speaking',
    description:
      'Found out he enjoys a microphone considerably more than is reasonable.',
    pivotal: false,
  },
  {
    id: 9,
    title: 'Graduated in psychology',
    period: '2025',
    sortYear: 2025,
    category: 'Education',
    description:
      'Degree completed, with a running business as the unofficial fieldwork.',
    pivotal: false,
  },
  {
    id: 10,
    title: 'Started writing it all down',
    period: '2026',
    sortYear: 2026,
    category: 'Work',
    description:
      'This site. Built partly to hold the ideas and partly to learn how to build it.',
    pivotal: false,
  },
];
