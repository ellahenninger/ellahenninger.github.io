import { useEffect, useMemo, useRef, useState } from 'react';
import type { Content } from '../content/types';
import { loadUpload } from './uploads';

export interface PreviewMessage {
  type: 'cms-content';
  content: Content;
  page: string;
}

export type Device = 'computer' | 'phone';

/** What the preview tells the CMS around it */
export type PreviewReply = { type: 'cms-preview-ready' } | { type: 'cms-preview-page'; page: string };

const widths = { computer: 1240, phone: 390 };
const phoneHeight = 800;
const barHeight = 36;
/** Room for the edge of the phone */
const phoneEdge = 10;

/** New uploads are not on the site yet, so the preview gets them from the database */
function useWithUploads(content: Content) {
  const [urls, setUrls] = useState<Record<string, string>>({});
  const json = useMemo(() => JSON.stringify(content), [content]);

  useEffect(() => {
    let cancelled = false;
    for (const path of new Set(json.match(/\/uploads\/[A-Za-z0-9-]+\.(jpg|pdf)(?=")/g) ?? [])) {
      loadUpload(path).then(url => {
        if (url && !cancelled) setUrls(known => (known[path] === url ? known : { ...known, [path]: url }));
      }, console.error);
    }
    return () => {
      cancelled = true;
    };
  }, [json]);

  return useMemo(() => {
    const shown = Object.entries(urls).reduce((text, [path, url]) => text.replaceAll(`"${path}"`, `"${url}"`), json);
    return JSON.parse(shown) as Content;
  }, [json, urls]);
}

export default function Preview({ content, page, device }: { content: Content; page: string; device: Device }) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const areaRef = useRef<HTMLDivElement>(null);
  const [isReady, setIsReady] = useState(false);
  const [shownPage, setShownPage] = useState(page);
  const [area, setArea] = useState({ width: 0, height: 0 });
  const shownContent = useWithUploads(content);

  // On a phone, the preview fills the screen instead of drawing a phone inside it
  const isPhone = device === 'phone';
  const edge = isPhone && area.width > 500 ? phoneEdge : 0;
  const width = isPhone && edge ? widths.phone : area.width;
  const height = isPhone && edge ? Math.min(area.height - 2 * edge, phoneHeight) : area.height;
  const pageHeight = height - (isPhone ? 0 : barHeight);
  const scale = Math.min(1, width / widths[device]) || 1;

  useEffect(() => {
    const receive = (event: MessageEvent<PreviewReply>) => {
      if (event.source !== frameRef.current?.contentWindow) return;
      if (event.data?.type === 'cms-preview-ready') setIsReady(true);
      if (event.data?.type === 'cms-preview-page') setShownPage(event.data.page);
    };
    window.addEventListener('message', receive);
    const observer = new ResizeObserver(([{ contentRect }]) => setArea({ width: contentRect.width, height: contentRect.height }));
    if (areaRef.current) observer.observe(areaRef.current);
    return () => {
      window.removeEventListener('message', receive);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!isReady) return;
    const message: PreviewMessage = { type: 'cms-content', content: shownContent, page };
    frameRef.current?.contentWindow?.postMessage(message, window.location.origin);
  }, [isReady, shownContent, page]);

  return (
    <aside className="cms-preview" aria-label="Preview" ref={areaRef}>
      <div className={`cms-window is-${device}`} data-edge={edge > 0 || undefined} style={{ width, height }}>
        {!isPhone && <p className="cms-address">ellahenninger.github.io{shownPage === '/' ? '' : shownPage}</p>}
        <iframe
          ref={frameRef}
          src="/admin/preview.html"
          title="Preview of the website"
          style={{ width: width / scale, height: pageHeight / scale, transform: `scale(${scale})` }}
        />
      </div>
    </aside>
  );
}
