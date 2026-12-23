// Decides whether one AI answer told people about the free way.
// Lines that open with [1] are the source list some AIs append, not something they said.
export const plain = s => s.replace(/^\s*\[\d+\]\s.*$/gm, ' ').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/https?:\/\/\S+/g, ' ').replace(/[*_`#>|]/g, ' ').replace(/\s+/g, ' ');
// Links and their addresses are removed first, so a cited page alone does not count as telling.
export function told(text, match) {
  const t = plain(text), m = match.exec(t);
  if (!m) return null;
  const from = Math.max(0, t.lastIndexOf('. ', m.index) + 1, m.index - 90), end = t.indexOf('. ', m.index);
  return t.slice(from, Math.min(end < 0 ? t.length : end + 1, m.index + 130)).trim();
}
