export interface SplitPrompt {
  readonly passage: string | null;
  readonly question: string;
}

// Reading items keep the text and its question in one prompt; screens and exams need them apart.
const READING_PROMPTS = [
  /^(?:Passage|Text):\s*([\s\S]+?)\s*Question:\s*([\s\S]+)$/,
  /^Read the [^\n]*\n\n([\s\S]+)\n\n([^\n]+)$/,
];

export function splitPassage(prompt: string): SplitPrompt {
  const match = READING_PROMPTS.map((format) => format.exec(prompt)).find(Boolean);
  const passage = match?.[1];
  const question = match?.[2];
  return passage && question ? { passage, question } : { passage: null, question: prompt };
}
