// The texts of the home page (openspec change 261223-1353, HL1).

export const INTRO = {
  title: "A good nose for IT vacancies.",
  text: "Houndex searches Djinni, DOU and Happy Monday two times a day. You get all vacancies in one list, with no duplicates and no old vacancies.",
  note: "Free to use. Open source. No CV needed.",
};

export const LIST = {
  title: "Many vacancies, one list.",
  text: "Each site has its own search and its own filters. Houndex puts the vacancies of all three sites in the same card, so you can compare them fast.",
  note: "This is the template of a card. It shows no real vacancy.",
};

export const STEPS = {
  title: "How it works",
  items: [
    {
      title: "Create a search request.",
      text: "Write your keywords, for example Frontend or QA. Add a minimum salary and the words that you do not want.",
    },
    {
      title: "Get only new vacancies.",
      text: "Houndex checks the sites at 10:00 and at 18:00. New vacancies come to your feed and to Telegram.",
    },
    {
      title: "Keep your applications.",
      text: "Give each vacancy a status, from applied to offer. You always know where you stand.",
    },
  ],
};

export const BENEFITS = {
  title: "Not one more aggregator.",
  text: "Houndex is a clean feed and a tracker of your applications.",
  items: [
    {
      title: "Direct source links",
      text: "Each link opens the vacancy on its own site, with no other sites on the way.",
    },
    {
      title: "Highly customizable",
      text: "Choose the sources of your notifications, their frequency and even the exact time.",
    },
    {
      title: "Automatic deduplication",
      text: "The same vacancy from different sites becomes one card with all its links.",
    },
    {
      title: "Targeted notifications",
      text: "A message has only the new vacancies that fit your search requests.",
    },
    {
      title: "Freshness control",
      text: "A vacancy with no update for 2 weeks leaves your feed.",
    },
    {
      title: "Unbiased ranking",
      text: "The newest vacancies come first. No company can pay for a higher place.",
    },
    {
      title: "Application tracking",
      text: "Every application keeps its status, from applied to offer.",
    },
  ],
};

export const TRACKER = {
  title: "A tracker that fills itself.",
  text: "Houndex keeps each application and its status in one list. Change a status by hand, or let your AI agent do it for you.",
  steps: [
    "A company answers you.",
    "Your agent finds the application in Houndex.",
    "The agent updates the status. You see who changed it.",
  ],
  control: "The agent changes a status only after you allow it.",
  note: "This is the template of the list. It shows no real application.",
  applications: [
    {
      status: "Tech interview",
      update: "Updated by your agent. Before: HR interview",
    },
    { status: "Test task", update: "Updated by your agent. Before: Applied" },
    { status: "Applied", update: "Updated by you" },
    { status: "Rejected", update: "Updated by your agent. Before: Applied" },
  ],
};

export const AGENT = {
  title: "Works with your AI agent.",
  text: "Houndex has an MCP server. Connect Claude or another agent that supports MCP. The agent reads the vacancies that Houndex found for you.",
  privacy:
    "Your agent adapts the CV and writes the cover letter on your side. Houndex never sees them.",
  question:
    "Show the new vacancies from today. Write a cover letter for the best one.",
  answer:
    "I read your new vacancies in Houndex. This one fits your CV best: [Vacancy title] at [Company name]. Here is the cover letter.",
};

export const SECURITY = {
  title: "Your data stays yours.",
  items: [
    {
      title: "No CV on the server.",
      text: "Houndex does not ask for your CV or your cover letters, and it does not store them.",
    },
    {
      title: "No data for recruiters.",
      text: "Houndex does not give your data to agencies and does not publish it.",
    },
    {
      title: "Agent access that you control.",
      text: "A new agent can only read. You decide if it can also update statuses, and you can revoke its access at any time.",
    },
  ],
  openSource: {
    title: "Open source.",
    text: "The code is on GitHub. You can check how Houndex works with data.",
  },
};

export const PRICE = {
  title: "Houndex is free.",
  text: "There is no paid plan. Sign in and create your first search request.",
};
