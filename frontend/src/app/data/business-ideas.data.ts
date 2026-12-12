import { BusinessIdea } from '../models';

/**
 * PLACEHOLDER CONTENT - the attar business appears to be real (public/img/
 * pragyasheel-attar.jpg); its numbers here are invented and must be replaced. The other two are
 * illustrative.
 *
 * Each idea is written the way it would be argued in a room, not the way a
 * blog post is written (SRS 11). The `risks` field is required on purpose -
 * a pitch that lists no risks is not a pitch.
 */
export const BUSINESS_IDEAS: readonly BusinessIdea[] = [
  {
    id: 1,
    title: 'Attar, sold the way it used to be sold',
    slug: 'attar-direct',
    summary:
      'Traditional Indian attar, sold face to face and priced honestly, to people who have only ever been sold designer dupes.',
    stage: 'Running',

    coverImage: 'img/pragyasheel-attar.jpg',
    coverAlt:
      'Pragyasheel sitting cross-legged on a printed mat at dusk, with rows of small attar bottles and printed sample cards laid out in front of him.',

    problem:
      'Attar is one of the oldest fragrance traditions in the country and most people under thirty have never smelled a real one. What they can buy easily is a cheap imitation of a French designer scent, sold on the promise of resembling something else.',
    customer:
      'Men aged 18 to 30 in tier-two cities who buy fragrance regularly, spend between 300 and 900 rupees a time, and have no way to tell quality from marketing.',
    solution:
      'Sell in person, let people smell before they pay, and explain what is in the bottle. Start on a mat at the roadside where the footfall already exists, then move the repeat customers to direct orders.',
    whyItMatters:
      'The category is not short of product. It is short of anyone willing to stand in front of a customer and be accountable for what they sold them.',
    whyNow:
      'Distribution is the cheapest it has ever been: a customer met once on a roadside can be retained over a messaging app for nothing. That was not true five years ago.',
    market:
      'Fragrance in India is growing at double digits and is overwhelmingly dominated by imitation designer scent at the entry price point. A small share of a large, badly served segment is enough.',
    businessModel:
      'Buy attar in bulk from established distilleries, decant into small volumes, sell direct at a healthy margin. No storefront, no staff, low fixed cost. Repeat orders carry the business; the roadside is customer acquisition, not the channel.',
    competition:
      'Local perfume shops with better locations and no interest in educating anyone, and online sellers who cannot let a customer smell the product, which is the entire purchase decision.',
    advantage:
      'He is the differentiator, which is both the strength and the ceiling. People buy the second bottle because of the conversation attached to the first.',
    growthStrategy:
      'Retain first. Get the repeat rate above half before adding any new acquisition channel. Then hand the mat to someone trained rather than opening a shop.',
    risks: [
      'The advantage is a person, and a person does not scale. Anyone hired has to be able to hold the same conversation.',
      'Bulk supply quality varies between batches, and one bad batch costs more trust than a good one earns.',
      'Roadside selling is dependent on permission and weather, neither of which he controls.',
    ],
    vision:
      'A small, unglamorous, genuinely profitable business that funds the more speculative things on this site.',

    figures: [
      { label: 'Bottles on night one', value: '40' },
      { label: 'Sold on night one', value: '0' },
      { label: 'Repeat customers', value: 'about a third' },
      { label: 'Fixed monthly cost', value: 'near zero' },
    ],
    featured: true,
  },

  {
    id: 2,
    title: 'A grading system for skills that have none',
    slug: 'kyu-for-everything',
    summary:
      'Martial arts solved motivation over long timescales with the belt system. Almost no other skill has copied it properly.',
    stage: 'Tested',

    problem:
      'People quit long skills in the flat stretch where progress is real but invisible. Language apps, gyms and courses respond by inventing streaks and badges, which reward turning up rather than improving.',
    customer:
      'Adults eighteen months into a self-taught skill, past the beginner rush and nowhere near competent.',
    solution:
      'Borrow the kyu system honestly: a small number of ranks, a published syllabus for each, and an assessment by a person rather than a score. The rank means something because it can be failed.',
    whyItMatters:
      'The plateau is where almost all skill acquisition dies, and it is treated as a motivation problem when it is a feedback problem.',
    whyNow:
      'Remote assessment is now trivial to run over video, which is the piece that previously made human grading impossible at any scale.',
    market:
      'Any skill with a long middle and no external credential: instruments, languages, drawing, cooking, code.',
    businessModel:
      'Charge per grading, not per month. Revenue arrives when the learner progresses, which aligns the incentives correctly and makes the business inconvenient to fake.',
    competition:
      'Subscription learning apps, which are paid to keep you enrolled rather than to get you good.',
    advantage:
      'He has been graded through the system for fifteen years and has taught inside it, which is a different kind of knowledge from having read about it.',
    growthStrategy:
      'One skill, one syllabus, one grader. Prove people pay to be tested before building anything resembling a platform.',
    risks: [
      'Human grading is the product and also the constraint on growth.',
      'A rank is only worth having if someone else recognises it, and a new system recognises nothing.',
      'The people most likely to pay may be the ones who least need it.',
    ],
    vision:
      'A credential for the skills that people take seriously and nobody certifies.',

    figures: [
      { label: 'Ranks in the system', value: '7' },
      { label: 'Pilot learners', value: '12' },
      { label: 'Reached second grading', value: '9' },
    ],
    featured: false,
  },

  {
    id: 3,
    title: 'The objection log',
    slug: 'objection-log',
    summary:
      'Small sellers lose the same five arguments every week and have nowhere to write them down.',
    stage: 'Notebook',

    problem:
      'Anyone selling face to face hears the same objections repeatedly and improvises a new answer each time. Nothing is recorded, so nothing improves. Large sales teams solve this with expensive software; a person on a mat has a notebook, if that.',
    customer:
      'Independent sellers, small shop owners and first-time founders doing their own selling.',
    solution:
      'A deliberately small tool: log the objection, log what you said, log whether it worked. Over a few weeks it tells you which of your answers actually convert.',
    whyItMatters:
      'Selling is treated as a personality trait. It is mostly a rehearsed response to a short list of predictable objections.',
    whyNow:
      'Nothing technical. The reason it does not exist is that it is unglamorous, which is usually a good sign.',
    market:
      'Small, and reached one seller at a time. Possibly not a business at all, which is why it is still in the notebook.',
    businessModel:
      'Undecided. Probably a one-time price. A subscription for something this small would be dishonest.',
    competition:
      'A notes app, which is free and already installed. This must be meaningfully better than that or it should not exist.',
    advantage:
      'He is the user. The first version only has to be good enough for the mat.',
    growthStrategy:
      'Use it himself for a season. If he stops using it, that is the answer.',
    risks: [
      'The honest risk is that a notes app is sufficient and this is a solution looking for a problem.',
      'Sellers who most need the discipline are the least likely to keep a log.',
    ],
    vision:
      'Kept here as an idea he has not yet talked himself out of.',

    figures: [
      { label: 'Objections he hears weekly', value: '5' },
      { label: 'Written down before this', value: '0' },
    ],
    featured: false,
  },
];
