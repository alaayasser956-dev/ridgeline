/**
 * Every word, figure and list on the site lives here.
 * To reskin the site for another trade, start with this file.
 */

export type RoofMaterial = "slate" | "clay" | "zinc";

export const site = {
  name: "Ridgeline",
  url: "https://ridgeline.example",
  title: "Ridgeline. The roof, perfected.",
  description:
    "New roofs, repairs and flat roofs, built in five precise layers. Ridgeline is a concept website for a premium UK roofing company.",

  nav: {
    links: [
      { label: "The Roof", href: "#build" },
      { label: "Materials", href: "#materials" },
      { label: "Services", href: "#services" },
      { label: "Projects", href: "#projects" },
    ],
    cta: { label: "Get a quote", href: "#quote" },
    call: "Call",
    skip: "Skip to content",
    openMenu: "Open menu",
    closeMenu: "Close menu",
  },

  // 020 7946 0xxx is reserved by Ofcom for fiction, so it can never reach anyone.
  contact: {
    phone: "020 7946 0912",
    phoneHref: "tel:+442079460912",
    email: "hello@ridgeline.example",
    address: "1 Sample Street, Exampleton",
    note: "Contact details are fictional.",
  },

  hero: {
    title: "Ridgeline.",
    line: "The roof, perfected.",
    primary: { label: "Get a quote", href: "#quote" },
    secondary: { label: "See how it’s built", href: "#build" },
    imageAlt:
      "Architectural model of a detached brick house with a new Welsh slate roof",
  },

  build: {
    heading: "How the roof is built",
    // Bottom layer first. The order matches the five groups in the 3D model.
    layers: [
      { name: "Rafters.", line: "The strength you never see." },
      { name: "Membrane.", line: "Keeps weather out. Lets the house breathe." },
      { name: "Battens.", line: "Every line, dead level." },
      { name: "Slate.", line: "Laid by hand, one at a time." },
      { name: "Ridge and flashing.", line: "The finish that seals it." },
    ],
    final: "Five layers. One roof.",
    imageAlt:
      "The roof separated into five floating layers: rafters, membrane, battens, slate, and ridge with flashing",
  },

  numbers: {
    heading: "Ridgeline in numbers",
    items: [
      { value: 25, label: "years guaranteed" },
      { value: 5, label: "days, typical installation" },
      { value: 1200, label: "roofs completed" },
    ],
    note: "Sample figures for concept purposes.",
  },

  materials: {
    title: "Choose your finish.",
    hint: "Drag to turn the house.",
    legend: "Roof finish",
    items: [
      {
        id: "slate" as RoofMaterial,
        name: "Welsh Slate",
        line: "Split by hand. Good for a century.",
        swatch: "/stills/swatch-slate.webp",
      },
      {
        id: "clay" as RoofMaterial,
        name: "Clay Tile",
        line: "Warm, curved and better with age.",
        swatch: "/stills/swatch-clay.webp",
      },
      {
        id: "zinc" as RoofMaterial,
        name: "Zinc",
        line: "Long, quiet lines. Almost no upkeep.",
        swatch: "/stills/swatch-zinc.webp",
      },
    ],
  },

  services: {
    title: "Everything overhead.",
    items: [
      {
        name: "New Roofs",
        line: "Stripped, rebuilt and finished in five layers.",
        image: "/stills/service-new-roof.webp",
        alt: "Close view of evenly laid Welsh slate running up to the ridge",
      },
      {
        name: "Repairs",
        line: "Slipped, cracked or missing. Put right.",
        image: "/stills/service-repairs.webp",
        alt: "Weathered slates with one missing and the timber battens showing",
      },
      {
        name: "Flat Roofs",
        line: "Seamless, clean and watertight.",
        image: "/stills/service-flat-roof.webp",
        alt: "Small brick extension with a flat grey roof and a glass rooflight",
      },
      {
        name: "Chimneys",
        line: "Repointed, re-leaded and standing straight.",
        image: "/stills/service-chimney.webp",
        alt: "Brick chimney with two clay pots and stepped lead flashing",
      },
      {
        name: "Gutters and Fascias",
        line: "Clean lines that carry the rain away.",
        image: "/stills/service-gutters.webp",
        alt: "Dark half-round gutter against a white fascia at the corner of the eaves",
      },
    ],
  },

  projects: {
    title: "Before. After.",
    note: "Sample projects for concept purposes.",
    beforeLabel: "Before",
    afterLabel: "After",
    sliderLabel: "Compare the old roof with the new roof",
    previous: "Previous",
    next: "Next",
    items: [
      {
        location: "Harrogate",
        material: "Welsh Slate",
        duration: "5 days",
        before: "/stills/project-1-before.webp",
        after: "/stills/project-1-after.webp",
      },
      {
        location: "Canterbury",
        material: "Clay Tile",
        duration: "6 days",
        before: "/stills/project-2-before.webp",
        after: "/stills/project-2-after.webp",
      },
      {
        location: "Bristol",
        material: "Zinc",
        duration: "8 days",
        before: "/stills/project-3-before.webp",
        after: "/stills/project-3-after.webp",
      },
    ],
  },

  quote: {
    title: "Let’s look at your roof.",
    stepLabel: (n: number, total: number) => `Step ${n} of ${total}`,
    back: "Back",
    next: "Continue",
    submit: "Request a quote",
    sending: "Sending",
    need: {
      question: "What do you need?",
      options: ["New roof", "Repair", "Flat roof", "Not sure"],
    },
    postcode: {
      question: "Where is it?",
      label: "Your postcode",
      placeholder: "SW1A 1AA",
      empty: "Enter your postcode.",
      invalid: "Enter a full UK postcode, like SW1A 1AA.",
    },
    contact: {
      question: "How do we reach you?",
      name: "Name",
      phone: "Phone",
      email: "Email",
      errors: {
        name: "Enter your name.",
        phone: "Enter a UK phone number, like 07700 900123.",
        email: "Enter an email address, like name@example.com.",
      },
    },
    failed: "That didn’t go through. Try again.",
    done: {
      title: "That’s the whole form.",
      line: "This is a concept demo, so nothing was sent and nothing was stored.",
      again: "Start again",
    },
  },

  footer: {
    credit: "Concept website by Bryt Works.",
  },
} as const;
