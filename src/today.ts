import { useSyncExternalStore } from 'react';

const never = () => () => {};
const readToday = () => new Date().toISOString().slice(0, 10);

/**
 * Today as YYYY-MM-DD. The pages are written when the site is built, so they start with that day,
 * and the browser then corrects it.
 */
export function useToday() {
  return useSyncExternalStore(never, readToday, () => __BUILT_ON__);
}
