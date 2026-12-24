// ─────────────────────────────────────────────────────────────
//  Everything you need to edit lives in this file.
//  Facts come from novifaro.ca. The wording was written for this site.
// ─────────────────────────────────────────────────────────────

export const site = {
  name: 'Novifaro',
  // The big letters you can drive into. Keep it under about 12 characters.
  letters: 'NOVIFARO',
  intro: 'A Toronto studio for websites, marketing and AI systems, laid out as a stretch of coast. Take the hovercraft out and see what we have built.',
}

// Up to six projects. Each one is a boat moored in the regatta, with its art on the sail.
//   image:   a file in /public/projects, shown on the sail and at the top of the panel. null shows a flag pattern
//   focus:   which part of the image the sail keeps, from [0, 0] top left to [1, 1] bottom right
//   gallery: more images for the panel, each as [file, description]
//   link:   a full URL, or null to hide the button
//   year:   optional, shown after the kind
//   colors: [background, shape, detail]
const article = slug => `https://novifaro.ca/blog/${slug}.html`
export const projects = [
  { title: 'Dizengoff 23', kind: 'Interactive 3D guide', text: 'A week in Tel Aviv, packed into one Bauhaus building. Turn the house around, then pick a hotspot to find out about rooftops, getting around, eating, parking and even where the trash goes.', image: 'projects/dizengoff-1.jpg', alt: 'A Bauhaus apartment house at night, seen in 3D', focus: [0.48, 0.5],
    gallery: [['projects/dizengoff-2.jpg', 'The transport panel open beside the street'], ['projects/dizengoff-3.jpg', 'The rooftop panel open above the building'], ['projects/dizengoff-4.jpg', 'The restaurant panel open beside the house']],
    link: article('tel-aviv-interactive-3d-city-guide'), colors: ['#ffd23f', '#1c2b4a', '#ffffff'] },
  { title: 'Lonely Ghost', kind: 'AI shopping assistant', text: 'A shop with no product grid. Customers talk to Max, a 3D shop associate, by typing or by voice, and can ask for a phone call. Max keeps the bag and takes them through to checkout.', image: 'projects/lonely-ghost-1.jpg', alt: 'Max, a 3D shop associate in a knitted hat, greeting a customer', focus: [1, 0.4],
    gallery: [['projects/lonely-ghost-2.jpg', 'The shopping bag open next to Max'], ['projects/lonely-ghost-3.jpg', 'The form for requesting a phone call']],
    link: article('lonely-ghost-ai-shopping-assistant'), colors: ['#ffffff', '#d3246b', '#1c2b4a'] },
  { title: 'Sewer Squad', kind: 'AI assistant', text: 'Pipes burst at bad hours, so Robby never clocks off. The assistant sorts emergencies from quotes and bookings across the Greater Toronto Area, and files every conversation in a dashboard.', image: 'projects/sewer-squad-1.jpg', alt: 'Robby, a 3D plumber in overalls, ready to take a request', focus: [1, 0.4],
    gallery: [['projects/sewer-squad-2.jpg', 'The dashboard that collects each conversation'], ['projects/sewer-squad-3.jpg', 'Robby replying to an emergency']],
    link: article('sewer-squad-ai-assistant-for-plumbers'), colors: ['#1c2b4a', '#7fd1c7', '#ffffff'] },
  { title: 'Ava', kind: 'Creative tool', text: 'Type that will not sit still. Ava runs in the browser and builds words, letters and pictures out of tightly packed characters, ready to animate, embed or export.', image: 'projects/ava-1.jpg', alt: 'The Ava home page, with a large letter made of tiny ones', focus: [0.95, 0.2],
    gallery: [['projects/ava-2.jpg', 'The steps for making a piece in Ava'], ['projects/ava-3.jpg', 'The studio features'], ['projects/ava-4.jpg', 'The pricing plans']],
    link: article('ava-kinetic-typography-studio'), colors: ['#ff7f50', '#ffffff', '#1c2b4a'] },
  { title: 'Ozint Security', kind: 'Website', text: 'A dark, film-like site for a private security firm. Home and corporate services are split into plain cards, and the way to ask for help stays on screen throughout.', image: 'projects/ozint-1.jpg', alt: 'The Ozint home page, with a neighbourhood photographed from the air', focus: [0, 0.5],
    gallery: [['projects/ozint-2.jpg', 'The corporate security section'], ['projects/ozint-3.jpg', 'The standards section'], ['projects/ozint-4.jpg', 'The sign-up section']],
    link: article('ozint-security-company-website-design'), colors: ['#7fd1c7', '#1c2b4a', '#ffd23f'] },
  { title: 'Arbitrium', kind: 'Game development', text: 'An open-world life game set in the Tel Aviv of 1956, made in Unreal Engine 5. Speak to anyone you meet and they answer aloud, in Hebrew, with AI behind the conversation.', image: 'projects/arbitrium-1.jpg', alt: 'A boy crossing a Tel Aviv street at night in Arbitrium', focus: [0.35, 0.6],
    gallery: [['projects/arbitrium-2.jpg', 'The boy on a street corner by day'], ['projects/arbitrium-3.jpg', 'A vintage car seen from above'], ['projects/arbitrium-4.jpg', 'Townspeople outside a first-aid station']],
    link: article('arbitrium-open-world-game-tel-aviv-1956'), colors: ['#d3246b', '#ffd23f', '#ffffff'] },
]

export const about = {
  title: 'About Novifaro',
  text: [
    'Novi means new and faro means lighthouse, which is why you are parked beside one.',
    'We are a digital growth agency in Toronto. Small and mid-sized businesses come to us to be found by more people, to turn more of those people into customers, and to hand the repetitive work to software.',
  ],
  skillsTitle: 'What we do',
  skills: ['Web design', 'Web development', 'SEO', 'Digital marketing', 'AI assistants', 'Automation'],
  // Any list of label and detail: services, work history, awards. Leave it empty to hide it.
  rowsTitle: 'How we work',
  rows: [
    ['Start', 'With your revenue goals, your customers and your market.'],
    ['Build', 'Fast, accessible sites and tools, with care taken over the code.'],
    ['Measure', 'By leads, sales and return, as well as by how it looks.'],
  ],
}

// Set href to make a row clickable, e.g. 'mailto:you@example.com' or 'https://github.com/you'.
export const contact = {
  title: 'Get in touch',
  text: 'Planning a website, a product interface, a brand experience or something harder to name? Tell us about it. Replies usually take no more than two business days.',
  links: [
    { label: 'Email', value: 'isstudio.reg@gmail.com', href: 'mailto:isstudio.reg@gmail.com' },
    { label: 'Website', value: 'novifaro.ca', href: 'https://novifaro.ca/' },
    { label: 'LinkedIn', value: 'Novifaro on LinkedIn', href: 'https://www.linkedin.com/company/novifara/' },
    { label: 'Instagram', value: '@novifaro.studio', href: 'https://www.instagram.com/novifaro.studio/' },
  ],
}

// One note per floating bottle. There are eight bottles.
export const bottles = [
  'The numbers printed on the water are real depths. Deep water is faster than sand.',
  'Hold boost before a ramp, not on it.',
  'The lighthouse only turns its lamp on after dark. You can change the time of day, top right.',
  'Hop over the breakwater instead of going around it.',
  'The horn does nothing useful. It is still worth pressing H.',
  'The balls on the sandbar float. So do the barrels.',
  'Lost something? Open the map and put everything back.',
  'Find all eight and the hovercraft gets a new coat of paint.',
]
