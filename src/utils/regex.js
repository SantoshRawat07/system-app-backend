// Escapes user text so it can be used safely inside a RegExp search.
const BACKSLASH = String.fromCharCode(92);
const SPECIAL = '.*+?^${}()|[]' + BACKSLASH;
export const esc = (s) => String(s).split('').map((c) => (SPECIAL.includes(c) ? BACKSLASH + c : c)).join('');
