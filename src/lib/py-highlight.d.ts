export interface Token { t: "kw" | "bi" | "str" | "num" | "com" | "fn" | "op" | "id" | "ws"; s: string }
export function tokenize(src: string): Token[];
