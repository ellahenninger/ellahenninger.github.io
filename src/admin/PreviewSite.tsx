import { useEffect, useState } from 'react';
import { MemoryRouter, useLocation, useNavigate } from 'react-router-dom';
import App from '../App';
import { ContentContext } from '../content/context';
import type { Content } from '../content/types';
import type { PreviewMessage, PreviewReply } from './Preview';

const reply = (message: PreviewReply) => window.parent.postMessage(message, window.location.origin);

/** Follows the page chosen in the CMS */
function Follow({ page }: { page: string }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  useEffect(() => {
    if (pathname !== page) navigate(page);
    // Only when the CMS shows another page, so that links in the preview keep working
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  useEffect(() => reply({ type: 'cms-preview-page', page: pathname }), [pathname]);

  return null;
}

/** The real site, showing the drafts it receives from the CMS around it */
export default function PreviewSite() {
  const [shown, setShown] = useState<{ content: Content; page: string } | null>(null);

  useEffect(() => {
    const receive = (event: MessageEvent<PreviewMessage>) => {
      if (event.origin !== window.location.origin || event.source !== window.parent) return;
      if (event.data.type === 'cms-content') setShown({ content: event.data.content, page: event.data.page });
    };
    window.addEventListener('message', receive);
    reply({ type: 'cms-preview-ready' });
    return () => window.removeEventListener('message', receive);
  }, []);

  if (!shown) return null;

  return (
    <ContentContext value={shown.content}>
      <MemoryRouter initialEntries={[shown.page]}>
        <Follow page={shown.page} />
        <App />
      </MemoryRouter>
    </ContentContext>
  );
}
