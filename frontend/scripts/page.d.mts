export const LAZY_PORTED: Record<string, string>;
export const PORTED: string[];
export function stylesheets(html: string): string[];
export function rewritePage(html: string, options: { entry: string; css?: string }): string;
