export interface SplitPrompt {
  readonly passage: string | null;
  readonly question: string;
}

// Reading items keep the text and its question in one prompt; screens and exams need them apart.
const READING_PROMPTS = [
  /^(?:Passage|Text):\s*([\s\S]+?)\s*Question:\s*([\s\S]+)$/,
  /^Read the [^\n]*\n\n([\s\S]+)\n\n([^\n]+)$/,
  /^Read the [a-z]+:\s*'([\s\S]+?[.?!])'\s+([\s\S]+)$/,
  /^(?:Scenario:\s*)?([\s\S]+?)\n\nQuestion:\s*([\s\S]+)$/,
];

/** "Read the conversation. What does Ben want?" and then the conversation. */
const QUESTION_FIRST = /^Read the [a-z]+\.\s+([^\n]+\?)\n\n([\s\S]+)$/;

export function splitPassage(prompt: string): SplitPrompt {
  const asked = QUESTION_FIRST.exec(prompt);
  if (asked?.[1] && asked[2]) return { passage: asked[2], question: asked[1] };
  const match = READING_PROMPTS.map((format) => format.exec(prompt)).find(Boolean);
  const passage = match?.[1];
  const question = match?.[2];
  return passage && question ? { passage, question } : { passage: null, question: prompt };
}
