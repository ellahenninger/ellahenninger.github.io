import { createContext, useContext } from 'react';
import { bundledContent } from './bundled';

/** The site shows the bundled content; the preview in the CMS provides drafts instead */
export const ContentContext = createContext(bundledContent);

export function useContent() {
  return useContext(ContentContext);
}
