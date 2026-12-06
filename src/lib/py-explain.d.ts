export interface ErrorExplanation { type: string; line: number | null; title: string; tip: string; original: string }
export function explainError(raw: string, lang?: "ar" | "en"): ErrorExplanation | null;
export function lineLabel(n: number, lang?: "ar" | "en"): string;
