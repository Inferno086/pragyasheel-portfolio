import { Resume } from '../models';

/**
 * PLACEHOLDER CONTENT - every date, employer and qualification here needs
 * replacing with the real record before this page is shown to anyone.
 *
 * `pdfUrl` points at a file that does not exist yet. The resume page checks
 * for it and shows the download only when it is present.
 */
export const RESUME: Resume = {
  summary:
    'Psychology graduate who has spent fifteen years in a dojo and two years running a small business on his own terms. Trained to ask why people do what they do, then went and sold to them on a roadside to find out. Comfortable in front of a room, more comfortable with a problem nobody has framed yet.',

  pdfUrl: '', // set to e.g. 'files/pragyasheel-resume.pdf' once uploaded

  education: [
    {
      id: 1,
      qualification: "Bachelor's degree, Psychology",
      institution: 'SAGE University, Indore', // [confirm]
      period: '2021 - 2025', // [confirm]
      detail:
        'Coursework across cognitive, social and behavioural psychology. Ran the attar business through the final two years, which turned out to be the applied half of the degree.',
    },
    {
      id: 2,
      qualification: 'Higher Secondary',
      institution: '[school name]',
      period: '2019 - 2021',
      detail: 'Science stream.',
    },
  ],

  experience: [
    {
      id: 1,
      role: 'Founder',
      organisation: 'Independent attar business',
      period: '2023 - present',
      highlights: [
        'Built a direct-to-customer fragrance business from a roadside stall with no fixed costs and no outside money.',
        'Handled sourcing, pricing, decanting, selling and retention personally.',
        'Grew repeat purchase to roughly a third of customers through follow-up over messaging rather than paid acquisition.',
      ],
    },
    {
      id: 2,
      role: 'Assistant instructor',
      organisation: 'Karate dojo, Indore', // [confirm]
      period: '2016 - 2019',
      highlights: [
        'Taught the junior group under a senior instructor.',
        'Prepared students for kyu gradings, including syllabus drilling and grading nerves.',
      ],
    },
  ],

  skillGroups: [
    {
      id: 1,
      area: 'Psychology',
      skills: [
        'Behavioural observation',
        'Qualitative interviewing',
        'Research methods',
        'Statistics',
        'Report writing',
      ],
    },
    {
      id: 2,
      area: 'Working with people',
      skills: ['Public speaking', 'Direct selling', 'Teaching', 'Negotiation'],
    },
    {
      id: 3,
      area: 'Building',
      // Self-taught alongside the degree; this site is the current project.
      skills: ['Angular', 'TypeScript', 'HTML', 'CSS', 'Git'],
    },
    {
      id: 4,
      area: 'Languages',
      skills: ['English', 'Hindi'],
    },
  ],

  certifications: [
    {
      id: 1,
      name: 'Black belt, first dan',
      issuer: '[federation name]', // [confirm]
      year: '2019',
    },
  ],

  languages: ['English', 'Hindi'],
};
