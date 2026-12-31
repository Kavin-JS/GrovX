/** Colours for chart libraries (they need real strings, not CSS variables). Light theme only. */
export const colors = {
  accent: '#4527c9',
  hit: '#c01f4d',
  bar: '#837ab5',
  muted: '#575270',
  line: '#e2deea',
  ink: '#17122f',
  surface: '#ffffff',
  good: '#1f6b45',
};

export function useThemeColors() {
  return colors;
}
