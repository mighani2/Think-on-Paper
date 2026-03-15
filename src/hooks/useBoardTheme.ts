import { createContext, useContext } from 'react';

export type BoardTheme = 'clean' | 'neuron';

interface BoardThemeContextValue {
  theme: BoardTheme;
  toggleTheme: () => void;
}

export const BoardThemeContext = createContext<BoardThemeContextValue>({
  theme: 'neuron',
  // eslint-disable-next-line @typescript-eslint/no-empty-function
  toggleTheme: () => {}
});

export function useBoardTheme() {
  return useContext(BoardThemeContext);
}