import { createContext } from 'react';

export type TabPath = '/' | '/history' | '/budgets' | '/statistics';

export const InPagerContext = createContext<((path: TabPath) => void) | null>(null);
export const PagerTabActiveContext = createContext(true);
