/**
 * The app ecosystem: Himanshu's learning apps, linked to each other.
 * Each app keeps its own data on the device; they connect through links.
 * docs/ecosystem.md describes this contract; Structura and Schemata carry the same list.
 */

export type EcoAppId = "structura" | "dsa-atlas" | "schemata" | "testover";

export interface EcoApp {
  id: EcoAppId;
  name: string;
  url: string;
  tagline: string;
  /** Accent used for the app's tile in the switcher. */
  color: string;
}

export const ECOSYSTEM: EcoApp[] = [
  {
    id: "dsa-atlas",
    name: "DSA Atlas",
    url: "https://himanshu-mamgain.github.io/dsa-atlas",
    tagline: "DSA notes: brute force → optimal, complexity, revision",
    color: "#34d399",
  },
  {
    id: "structura",
    name: "Structura",
    url: "https://himanshu-mamgain.github.io/structura",
    tagline: "System design you can see working",
    color: "#a78bfa",
  },
  {
    id: "schemata",
    name: "Schemata",
    url: "https://himanshu-mamgain.github.io/schemata",
    tagline: "Databases: SQL editor, interview questions, roadmap",
    color: "#38bdf8",
  },
  {
    id: "testover",
    name: "testover",
    url: "https://himanshu-mamgain.github.io/testover",
    tagline: "Daily DevOps tests from real interview questions",
    color: "#fb923c",
  },
];

export const appUrl = (id: EcoAppId) => ECOSYSTEM.find((a) => a.id === id)!.url;

/** Deep links between the apps. Keep these stable: the other app builds them. */
export const ecoLinks = {
  /** Structura topic page. */
  structuraTopic: (topicId: string) => `${appUrl("structura")}/?topic=${encodeURIComponent(topicId)}`,
  /** Schemata roadmap stage or database guide. */
  schemataTopic: (topicId: string) => `${appUrl("schemata")}/?topic=${encodeURIComponent(topicId)}`,
  /** DSA Atlas problems linked to a Structura topic. */
  dsaProblemsForTopic: (topicId: string) => `${appUrl("dsa-atlas")}/?page=problems&structura=${encodeURIComponent(topicId)}`,
  /** One DSA Atlas problem. */
  dsaProblem: (problemId: string) => `${appUrl("dsa-atlas")}/?problem=${encodeURIComponent(problemId)}`,
};
