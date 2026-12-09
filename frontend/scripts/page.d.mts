export const LAZY_PORTED: Record<string, string>;
export const LAZY_NEW: Record<string, string>;
export const PORTED: string[];
export function stylesheets(html: string): string[];
export function rewritePage(html: string, options: { entry: string; css?: string }): string;
export const SLOTS: Record<string, string>;
export function slotName(src: string): string;
export const ENDS_A_FILE: string[];
export function joinSlots(page: string): { page: string; files: Record<string, string> };
