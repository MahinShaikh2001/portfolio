import { BM25 } from "./retrieval";
import { buildKnowledge, type KnowledgeDoc } from "@/content/knowledge";
import { profile } from "@/content/profile";

/**
 * Local knowledge assistant. Retrieval is BM25 over this site's own content;
 * answers are composed from pre-written, résumé-grounded passages. No LLM,
 * no network, nothing stored. If retrieval is weak it says so instead of guessing.
 */
export type AskAnswer = {
  text: string;
  sources: { title: string; href: string; score: number }[];
  grounded: boolean;
};

export type AskMessage = { role: "user" | "assistant"; content: string };
export type ChatAnswer = AskAnswer & { mode: "ai" | "local"; followUps: string[]; notice?: string };

let index: BM25<KnowledgeDoc> | null = null;
function getIndex() {
  if (!index) index = new BM25(buildKnowledge());
  return index;
}

// "address" alone is private (home address); "email address" is public and must still be answered.
const PRIVATE = /\b(phone|mobile|whatsapp number|call him|(?<!e-?mail )address|salary|ctc|compensation|age|religion|married)\b/i;
const MIN_SCORE = 1.6;

export function isPrivateQuestion(question: string) {
  // Keep questions about technical phone/mobile workflows answerable.
  return PRIVATE.test(question
    .replace(/\b(?:phone|mobile)[- ](?:app(?:lication)?s?|devices?|workflows?|interfaces?|number[- ]id)\b/gi, "")
    .replace(/\b(?:ip|network|memory|web) address\b/gi, ""));
}

export function ask(question: string): AskAnswer {
  const q = question.trim();
  if (!q) return { text: "Ask about skills, projects, experience, education or availability.", sources: [], grounded: false };

  if (isPrivateQuestion(q)) {
    return {
      text: `That isn't something this site publishes. For anything personal or commercial, email ${profile.email} directly.`,
      sources: [{ title: "Contact", href: "/contact", score: 0 }],
      grounded: true,
    };
  }

  const hits = getIndex().search(q, 4);
  if (!hits.length || hits[0].score < MIN_SCORE) {
    return {
      text: `I couldn't find that in Mahin's published work. Try asking about agentic AI, RAG, computer vision, FastAPI, his experience at Impero or Uffizio, or his availability — or email ${profile.email}.`,
      sources: [],
      grounded: false,
    };
  }

  const top = hits[0];
  const second = hits[1];
  const evidence = second && second.score > top.score * 0.75 && second.doc.href !== top.doc.href
    ? [top, second]
    : [top];

  return {
    text: evidence.map(({ doc }) => doc.answer).join("\n\n"),
    sources: evidence.map(({ doc, score }) => ({ title: doc.title, href: doc.href, score: Number(score.toFixed(2)) })),
    grounded: true,
  };
}

export const SUGGESTED = [
  "What has he built with agentic AI?",
  "How does he keep LLM actions safe?",
  "Has he trained computer vision models?",
  "How does fuel sensor calibration work?",
  "What does the shortest route planner show?",
  "Which LLM providers has he worked with?",
  "Is he open to remote roles?",
  "What is his education?",
];
