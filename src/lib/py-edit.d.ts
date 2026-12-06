export interface Edit { value: string; start: number; end: number }
export function onTab(v: string, s: number, e: number, shift: boolean): Edit;
export function onEnter(v: string, s: number, e: number): Edit;
export function onBackspace(v: string, s: number, e: number): Edit | null;
