import { createContext, type Accessor } from 'solid-js';

/** Nearest unfolded principal scroller, including a Document around a Page. */
export const PrincipalScrollport = createContext<Accessor<HTMLElement | undefined>>();
