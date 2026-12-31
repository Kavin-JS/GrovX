/** Colours for chart libraries (they need real strings, not CSS variables). Dark theme only. */
export const colors = {
  accent: '#a48cff',
  hit: '#ff4d6d',
  bar: '#7c6fd0',
  muted: '#b3acd6',
  line: '#2f2858',
  ink: '#f4f2ff',
  surface: '#140f2a',
  good: '#5fe0a0',
};

export function useThemeColors() {
  return colors;
}
