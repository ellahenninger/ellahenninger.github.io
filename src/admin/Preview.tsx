import { useEffect, useMemo, useRef, useState } from 'react';
import type { Content } from '../content/types';
import { loadUpload } from './uploads';

export interface PreviewMessage {
  type: 'cms-content';
  content: Content;
  page: string;
}

const widths = { computer: 1240, phone: 390 };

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

export default function Preview({ content, page }: { content: Content; page: string }) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const areaRef = useRef<HTMLDivElement>(null);
  const [isReady, setIsReady] = useState(false);
  const [device, setDevice] = useState<keyof typeof widths>('computer');
  const [area, setArea] = useState({ width: 0, height: 0 });
  const shownContent = useWithUploads(content);
  const scale = Math.min(1, area.width / widths[device]);

  useEffect(() => {
    const receive = (event: MessageEvent) => {
      if (event.source === frameRef.current?.contentWindow && event.data?.type === 'cms-preview-ready') setIsReady(true);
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
    <aside className="cms-preview" aria-label="Preview">
      <div className="cms-preview-bar">
        <h2>Preview</h2>
        <div role="group" aria-label="Preview size">
          {(['computer', 'phone'] as const).map(name => (
            <button key={name} type="button" className={device === name ? 'active' : ''} aria-pressed={device === name} onClick={() => setDevice(name)}>
              {name === 'computer' ? 'Computer' : 'Phone'}
            </button>
          ))}
        </div>
      </div>
      <div className="cms-preview-area" ref={areaRef}>
        <iframe
          ref={frameRef}
          src="/admin/preview.html"
          title="Preview of the website"
          style={{ width: widths[device], height: area.height / (scale || 1), left: Math.max(0, (area.width - widths[device]) / 2), transform: `scale(${scale})` }}
        />
      </div>
    </aside>
  );
}
