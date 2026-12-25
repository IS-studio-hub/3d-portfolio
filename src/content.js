// ─────────────────────────────────────────────────────────────
//  The game's story, pictures and links live in this file.
//  Facts and pictures come from the Arbitrium Game Design Document (build of 24 December 2026).
//  Names of islands are in world.js and terrain.js, and the things to collect are in rewards.js.
// ─────────────────────────────────────────────────────────────

export const site = {
  name: 'Arbitrium',
  // The big letters you can drive into. Keep it under about 12 characters.
  letters: 'ARBITRIUM',
  intro: 'A life in Tel Aviv, from 1956 to 1976. You are thirteen, you live on Bialik Street, and what happens next is up to you. Take the hovercraft out and look around the game.',
}

// Up to six sides of the game. Each one is a boat moored on the seafront, with its picture on the sail.
//   image:   a file in /public/projects, shown on the sail and at the top of the panel. null shows a flag pattern
//   focus:   which part of the image the sail keeps, from [0, 0] top left to [1, 1] bottom right
//   gallery: more images for the panel, each as [file, description]
//   link:   a full URL, or null to hide the button
//   year:   optional, shown after the kind
//   colors: [background, shape, detail]
export const projects = [
  { title: 'One life', kind: 'The story', text: 'You are thirteen on a September morning in 1956, and thirty-three when the story closes in 1976. There is no main quest. School, work, friends, love and trouble all take time, and a birthday comes every fourteen game days. A full life is about 112 hours of play.', image: 'projects/life-1.jpg', alt: 'The player at thirteen, looking out over the roofs of Tel Aviv', focus: [0.4, 0.6],
    gallery: [['projects/life-2.jpg', 'Sitting on an orange sofa at home, with the street outside the window']],
    link: 'https://novifaro.ca/blog/arbitrium-open-world-game-tel-aviv-1956.html', colors: ['#ffd23f', '#1c2b4a', '#ffffff'] },
  { title: 'The city', kind: 'The world', text: 'Walk or drive across Tel Aviv-Jaffa without a loading screen. The streets follow the real map and carry the names they had in 1956. At the start 14,243 buildings are standing, with homes behind their doors, and the ground climbs from the beach just as it does in life.', image: 'projects/city-1.jpg', alt: 'A long hotel on the seafront under a blue sky', focus: [0.45, 0.6],
    gallery: [['projects/city-2.jpg', 'A long shopping passage with shops on both sides'], ['projects/city-3.jpg', 'A street corner with parked cars'], ['projects/city-4.jpg', 'The drawn map of the city, with the sea to the west']],
    link: null, colors: ['#ffffff', '#d3246b', '#1c2b4a'] },
  { title: 'Talk to anyone', kind: 'The people', text: 'Walk up to somebody, hold a key and speak Hebrew. They answer aloud, in their own voice, and they remember. AI finds the words, but the game’s own rules decide whether they agree. The city has 556,000 residents, and 51 of them have a written history, a daily routine and a secret.', image: 'projects/people-1.jpg', alt: 'The player outside the Bialik School', focus: [0.4, 0.6],
    gallery: [['projects/people-2.jpg', 'The waiting room of the clinic, with a receptionist at the desk'], ['projects/people-3.jpg', 'The grid of thirty gestures, for when words are not enough']],
    link: null, colors: ['#1c2b4a', '#7fd1c7', '#ffffff'] },
  { title: 'Earn it', kind: 'Money and work', text: 'No job is picked from a menu. A trade opens because you met the right person, learned the skill and passed a trial shift. There are ten career paths, and two of them are against the law. The first business you can own is a stand selling gazoz, fizzy water with syrup.', image: 'projects/work-1.jpg', alt: 'The player beside a gazoz stand with a striped awning', focus: [0.5, 0.6],
    gallery: [['projects/work-2.jpg', 'The No. 5 bus on its way round the block']],
    link: null, colors: ['#ff7f50', '#ffffff', '#1c2b4a'] },
  { title: 'Twenty years', kind: 'Time and weather', text: 'Rationing ends, the port closes and television arrives. Prices climb, cars change, 6,253 new buildings go up and the neighbours go grey. The sky is worked out for the real Tel Aviv, and so is the weather, from winter storms to the sharav, a hot wind off the desert.', image: 'projects/years-1.jpg', alt: 'A pink car parked by the store on a clear day', focus: [0.5, 0.6],
    gallery: [['projects/years-2.jpg', 'The same corner in the yellow air of a sharav'], ['projects/years-3.jpg', 'A nearly full moon lighting the clouds above the block'], ['projects/years-4.jpg', 'Stars over the block at nine in the evening']],
    link: null, colors: ['#7fd1c7', '#1c2b4a', '#ffd23f'] },
  { title: 'Your ending', kind: 'Choices', text: 'People talk about what they saw, and a theft at fourteen can cost you a job at twenty. The last page is put together from the life you lived. You might be the Architect of Bialik Street, a Good Neighbour, the One Who Could Get Anything, or Gone to America.', image: 'projects/ending-1.jpg', alt: 'Dusk over the block, with the moon rising and the first windows lit', focus: [0.5, 0.6],
    gallery: [['projects/ending-2.jpg', 'The bus on an empty street in the evening heat']],
    link: null, colors: ['#d3246b', '#ffd23f', '#ffffff'] },
]

export const about = {
  title: 'About Arbitrium',
  text: [
    'Arbitrium is Latin for free will. It is a life simulation with no main quest: the life is the story.',
    'You share a top-floor flat at Bialik 8 with your father, your mother and three brothers. From the first morning you can go to the store, knock on a neighbour’s door, ask for an errand, sit in a classroom, get into a car or stay in bed. Every choice costs time, and somebody may have seen it.',
    'The game is in development at Novifaro, a studio in Toronto.',
  ],
  skillsTitle: 'At a glance',
  skills: ['Single player', 'Open world', 'Third person', 'Tel Aviv, 1956 to 1976', 'Spoken Hebrew', 'Menus in English or Hebrew', 'Unreal Engine 5'],
  // Any list of label and detail. Leave it empty to hide it.
  rowsTitle: 'What the islands stand for',
  rows: [
    ['Bialik Street', 'Home. Nine flats, a courtyard, a barbershop and a store on the corner.'],
    ['Old Jaffa', 'It sits about six metres above Bialik Street, in the game as on the ground.'],
    ['Dizengoff Square', 'A round garden with a pool, palms and thirty benches.'],
    ['Jaffa port', 'It closes in 1965, and the dockworkers go to the factories.'],
    ['Scout wood', '“The Young Scout” is one of 24 books on the lending shelf. Each one teaches a skill.'],
    ['Spring garden', 'Seven lanterns, for the seven neighbours whose days are played out in the most detail.'],
    ['Winter peak', 'In January it rains one day in two, and people run for shelter.'],
    ['The rumour mill', 'News of what you did passes from person to person, and can arrive worse than it left.'],
    ['Mount Heat', 'Heat is how well the police know your name, from 0 to 100.'],
    ['Key money island', 'Key money is the large first payment for a flat with a low rent.'],
    ['Sharav desert', 'The sharav is a desert wind. It adds seven degrees and turns the air yellow.'],
    ['Growing-up island', 'Some doors open only at a certain age. Birthdays come every fourteen days.'],
  ],
}

// Set href to make a row clickable, e.g. 'mailto:you@example.com' or 'https://github.com/you'.
export const contact = {
  title: 'Get in touch',
  text: 'Waiting to play Arbitrium, writing about it, or interested in publishing it? Write to the studio. Replies usually take no more than two business days.',
  links: [
    { label: 'Email', value: 'isstudio.reg@gmail.com', href: 'mailto:isstudio.reg@gmail.com' },
    { label: 'Article', value: 'Arbitrium on novifaro.ca', href: 'https://novifaro.ca/blog/arbitrium-open-world-game-tel-aviv-1956.html' },
    { label: 'Studio', value: 'novifaro.ca', href: 'https://novifaro.ca/' },
    { label: 'LinkedIn', value: 'Novifaro on LinkedIn', href: 'https://www.linkedin.com/company/novifara/' },
    { label: 'Instagram', value: '@novifaro.studio', href: 'https://www.instagram.com/novifaro.studio/' },
  ],
}
