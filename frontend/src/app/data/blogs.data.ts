import { BlogPost } from '../models';

/**
 * PLACEHOLDER CONTENT - written in his voice as a demonstration of tone.
 * Replace with real entries. First person here is deliberate: the journal is
 * his own writing, unlike the site's descriptive copy.
 */
export const BLOG_POSTS: readonly BlogPost[] = [
  {
    id: 1,
    title: 'The footpath is a better classroom',
    slug: 'the-footpath-is-a-better-classroom',
    excerpt:
      'Six months of selling attar at the side of a road taught me more about people than three years of reading about them.',
    content: [
      'The first night I sold nothing. Not one bottle. I had forty of them laid out on a printed mat, a torch, and a genuinely excellent product, and I went home at eleven having made zero rupees and learned exactly one thing: nobody stops for a person who looks like he is waiting.',
      'The second night I stopped waiting. I opened a bottle before anyone arrived and let it sit in the air. Three people stopped. Two bought. The product had not changed. I had.',
      'That is the whole lesson, and I have not found a book that puts it better. Demand is not discovered, it is invited. You can be right about the product and still be wrong about the fifteen seconds in which someone decides whether to slow down.',
      'I kept the mat. It is in the corner of my room and I have not been able to throw it away.',
    ],
    coverImage: 'img/pragyasheel-attar.jpg',
    coverAlt:
      'Pragyasheel sitting cross-legged on a printed mat at dusk, with rows of small attar bottles and sample cards laid out in front of him.',
    publishedOn: '2026-08-14',
    category: 'Work',
    tags: ['selling', 'attar', 'first business'],
    readingMinutes: 4,
    featured: true,
  },
  {
    id: 2,
    title: 'Riding at night, and why I keep doing it',
    slug: 'riding-at-night',
    excerpt:
      'Four degrees, a borrowed jacket, and a road with nothing on it. An argument for the least productive thing I do.',
    content: [
      'There is a stretch about forty minutes out of the city where the streetlights stop and the temperature drops hard enough that you feel it through the jacket. I ride out there when I cannot think.',
      'It is not meditative. That is the wrong word, and people who have not done it use it too easily. It is loud, cold, and demands enough attention that there is no room left over for whatever was bothering me. That is the mechanism. Not peace, displacement.',
      'I come back with the problem unsolved and myself rearranged, which turns out to be the more useful of the two.',
    ],
    coverImage: 'img/pragyasheel-night-ride.jpg',
    coverAlt:
      'Pragyasheel standing at a railing at night in a camouflage jacket and beanie, holding a helmet, city lights spread out behind him.',
    publishedOn: '2026-07-02',
    category: 'Travel',
    tags: ['riding', 'night', 'thinking'],
    readingMinutes: 3,
    featured: false,
  },
  {
    id: 3,
    title: 'Fifteen years of the same block',
    slug: 'fifteen-years-of-the-same-block',
    excerpt:
      'On the year I stopped improving at karate, and what I found on the other side of it.',
    content: [
      'Between blue belt and brown I did not get better for about two years. I trained the same hours. Nothing moved.',
      'What I understand now is that the visible part of a skill improves in steps, and the invisible part improves continuously. The plateau was not a plateau. It was the part where the work goes somewhere you cannot see it yet.',
      'I have since had the same experience with a business, with writing, and with this website. I recognise it faster now, which is most of what fifteen years buys you.',
    ],
    publishedOn: '2026-05-20',
    category: 'Training',
    tags: ['karate', 'plateau', 'patience'],
    readingMinutes: 3,
    featured: false,
  },
  {
    id: 4,
    title: 'What I actually read this year',
    slug: 'what-i-actually-read',
    excerpt:
      'An honest list, including the three I abandoned and the one I have restarted four times.',
    content: [
      'I keep a list because otherwise I would claim to have read more than I have. The list is not impressive and that is the point of keeping it honest.',
      'The book I keep restarting is on decision-making under uncertainty. I get about eighty pages in, recognise myself unflatteringly in a chapter, and put it down. I will finish it this year.',
    ],
    publishedOn: '2026-03-11',
    category: 'Reading',
    tags: ['books', 'lists'],
    readingMinutes: 2,
    featured: false,
  },
];
