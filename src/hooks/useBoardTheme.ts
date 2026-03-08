import React, { createContext, useContext } from 'react';

export type BoardTheme = 'clean' | 'neuron';

interface BoardThemeContextValue {
  theme: BoardTheme;
  toggleTheme: () => void;
}

export const BoardThemeContext = createContext<BoardThemeContextValue>({
  theme: 'neuron',
  toggleTheme: () => {}
});

export function useBoardTheme() {
  return useContext(BoardThemeContext);
}