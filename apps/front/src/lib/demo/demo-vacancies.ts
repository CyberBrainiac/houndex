import type {
  VacancyDetailsData,
  VacancySalary,
  VacancySite,
  VacancyStatus,
} from "@/features/vacancies/vacancy";

// The vacancies of the demo (openspec changes 261222-0654, design.md §2, and 261222-0655). The companies are not real.

interface DemoVacancy {
  title: string;
  company?: string;
  salary?: [
    min: number | null,
    max: number | null,
    currency: VacancySalary["currency"],
  ];
  cities?: string[];
  remote?: boolean;
  keywords?: string[];
  sites?: VacancySite[];
  closed?: boolean;
  status?: VacancyStatus;
}

/** The newest first. The default is a new vacancy of Djinni for the keyword `react`. */
const DEMO_VACANCIES: DemoVacancy[] = [
  {
    title: "React developer",
    company: "Northwind Demo",
    salary: [2500, 3500, "USD"],
    cities: ["Kyiv"],
    remote: true,
    sites: ["djinni", "dou"],
  },
  {
    title: "Next.js developer",
    company: "Blue Kennel Demo",
    salary: [3000, null, "USD"],
    remote: true,
    keywords: ["next.js", "react"],
  },
  {
    title: "Frontend developer (React)",
    salary: [2000, 2800, "EUR"],
    cities: ["Lviv"],
    sites: ["happymonday"],
  },
  {
    title: "Senior React developer",
    company: "Pawprint Demo",
    salary: [5000, 6500, "USD"],
    remote: true,
    sites: ["dou"],
  },
  {
    title: "Junior React developer",
    company: "First Step Demo",
    salary: [600, 900, "USD"],
    cities: ["Dnipro"],
  },
  {
    title: "Full-stack developer (Next.js, NestJS)",
    company: "Tail Wind Demo",
    salary: [3500, 4500, "USD"],
    remote: true,
    keywords: ["next.js"],
    sites: ["dou", "djinni"],
    status: "viewed",
  },
  {
    title: "React Native developer",
    company: "Pocket Bone Demo",
    cities: ["Kyiv", "Odesa"],
    status: "not_interested",
  },
  {
    title: "Frontend engineer",
    company: "Scent Labs Demo",
    salary: [null, 4000, "USD"],
    remote: true,
    status: "applied",
  },
  {
    title: "React developer for a design system",
    company: "Collar Demo",
    salary: [90000, 130000, "UAH"],
    cities: ["Kyiv"],
    sites: ["dou"],
  },
  {
    title: "Web developer (React, TypeScript)",
    remote: true,
    sites: ["djinni", "happymonday"],
  },
  {
    title: "Frontend developer, marketplace",
    company: "Fetch Market Demo",
    salary: [2200, 3000, "USD"],
    cities: ["Kharkiv"],
    status: "tech_interview",
  },
  {
    title: "Next.js engineer, content platform",
    company: "Barkboard Demo",
    salary: [2800, 2800, "EUR"],
    keywords: ["next.js"],
    remote: true,
    sites: ["dou"],
  },
  {
    title: "React developer, online banking",
    company: "Kennel Bank Demo",
    salary: [3000, 4200, "USD"],
    cities: ["Kyiv"],
    status: "applied",
    closed: true,
  },
  {
    title: "React developer, travel service",
    company: "Long Walk Demo",
    remote: true,
    status: "viewed",
  },
  {
    title: "Middle frontend developer",
    company: "Good Boy Demo",
    salary: [2000, 2600, "USD"],
    cities: ["Lviv"],
    remote: true,
    sites: ["dou", "happymonday"],
  },
  {
    title: "Vue developer",
    company: "Green Leash Demo",
    salary: [2000, 3000, "USD"],
    keywords: ["vue"],
    remote: true,
  },
  {
    title: "Frontend developer, education",
    company: "Puppy School Demo",
    salary: [1500, 2000, "USD"],
    cities: ["Vinnytsia"],
    sites: ["happymonday"],
    status: "rejected",
  },
  {
    title: "React developer, analytics",
    company: "Sniff Data Demo",
    salary: [3200, 4000, "USD"],
    remote: true,
  },
  {
    title: "Trainee frontend developer",
    cities: ["Ivano-Frankivsk"],
    sites: ["dou"],
  },
  {
    title: "React and Node.js developer",
    company: "Two Paws Demo",
    salary: [3000, 3800, "USD"],
    remote: true,
    status: "viewed",
  },
  {
    title: "Next.js developer, online shop",
    company: "Bone Shop Demo",
    salary: [80000, null, "UAH"],
    cities: ["Odesa"],
    keywords: ["next.js", "react"],
    sites: ["dou"],
  },
  {
    title: "Frontend developer, health service",
    company: "Vet Care Demo",
    salary: [2400, 3200, "EUR"],
    remote: true,
    sites: ["djinni"],
  },
  {
    title: "React developer, part-time",
    company: "Half Leash Demo",
    salary: [1000, 1500, "USD"],
    remote: true,
  },
  {
    title: "Senior frontend developer (React)",
    company: "Alpha Pack Demo",
    salary: [5500, 7000, "USD"],
    cities: ["Kyiv"],
    remote: true,
    sites: ["djinni"],
  },
  {
    title: "Frontend developer, maps",
    company: "Trail Map Demo",
    salary: [2700, 3600, "USD"],
    cities: ["Kyiv", "Lviv"],
    sites: ["dou"],
  },
  {
    title: "React developer, games",
    company: "Ball Games Demo",
    salary: [2500, 3500, "USD"],
    remote: true,
    status: "not_interested",
    sites: ["dou"],
  },
  {
    title: "UI developer (React)",
    company: "Soft Fur Demo",
    cities: ["Chernivtsi"],
    remote: true,
  },
  {
    title: "Next.js developer, news",
    company: "Morning Bark Demo",
    salary: [2000, 3000, "USD"],
    keywords: ["next.js"],
    cities: ["Kyiv"],
    sites: ["dou", "djinni"],
  },
  {
    title: "Frontend developer, logistics",
    company: "Sled Team Demo",
    salary: [2300, 3100, "USD"],
    cities: ["Dnipro"],
    remote: true,
    sites: ["happymonday"],
    status: "applied",
  },
  {
    title: "React developer, energy service",
    company: "Night Watch Demo",
    salary: [2600, 3400, "USD"],
    cities: ["Kyiv"],
    closed: true,
  },
];

const TEAMS = [
  "We are a team of 6 developers and one designer.",
  "The product has users in 12 countries, and the team works in short cycles.",
  "You join a new team that starts a product from the first line of code.",
];

/** Plain text with 4 lines, as the back app saves it. */
function descriptionOf(title: string, keywords: string[], i: number): string {
  return [
    `${title}: this vacancy is an example of the demo mode.`,
    TEAMS[i % TEAMS.length],
    `You know ${keywords.join(", ")}, TypeScript and Git. You read technical texts in English.`,
    "We give paid vacation, flexible hours and a budget for courses.",
  ].join("\n\n");
}

const HOUR_MS = 60 * 60 * 1000;

/** The dates are relative to `now`, so the vacancies are always fresh. */
export function createDemoVacancies(now: number): VacancyDetailsData[] {
  return DEMO_VACANCIES.map((item, i) => {
    const id = i + 1;
    const [min, max, currency] = item.salary ?? [null, null, "USD"];
    const keywords = item.keywords ?? ["react"];
    return {
      id,
      title: item.title,
      companyName: item.company ?? null,
      salary: item.salary ? { min, max, currency } : null,
      cities: item.cities ?? [],
      remote: item.remote ?? null,
      keywords,
      sources: (item.sites ?? ["djinni"]).map((site) => ({
        site,
        url: `https://example.com/${site}/${id}`,
      })),
      publishedAt: new Date(now - (2 + i * 9) * HOUR_MS).toISOString(),
      lastCheckedAt: new Date(now - HOUR_MS).toISOString(),
      closed: item.closed ?? false,
      status: item.status ?? "new",
      description: descriptionOf(item.title, keywords, i),
      // Each second vacancy has an HR contact.
      hrEmail: i % 2 === 0 ? `hr${id}@demo.example` : null,
    };
  });
}
