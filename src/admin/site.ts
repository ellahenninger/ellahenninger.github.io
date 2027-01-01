import { useEffect, useState } from 'react';

const CHECK_EVERY = 5000;
/** An update normally takes about a minute */
const LATE_AFTER = 6 * 60_000;

/** Whether visitors already see the latest published version */
export type SiteStatus = 'unknown' | 'updating' | 'late' | 'live';

/** Number of the version that is online, or null if it cannot be read right now */
async function readLiveVersion(signal: AbortSignal): Promise<number | null> {
  try {
    const response = await fetch(`/content-version.json?t=${Date.now()}`, { cache: 'no-store', signal });
    return response.ok ? (await response.json()).version : null;
  } catch {
    return null;
  }
}

/** Compares the website with the published version, and keeps checking until they match */
export function useSiteStatus(version: number | null): SiteStatus {
  const [live, setLive] = useState<number | null>(null);
  const [checkedAt, setCheckedAt] = useState(0);
  const isLive = version !== null && live !== null && live >= version;

  useEffect(() => {
    if (version === null || isLive) return;
    const stop = new AbortController();
    const check = async () => {
      const found = await readLiveVersion(stop.signal);
      if (stop.signal.aborted) return;
      if (found !== null) setLive(found);
      setCheckedAt(Date.now());
    };
    void check();
    const timer = window.setInterval(check, CHECK_EVERY);
    return () => {
      stop.abort();
      window.clearInterval(timer);
    };
  }, [version, isLive]);

  if (isLive) return 'live';
  if (version === null || live === null) return 'unknown';
  // The number of a version is the time it was published
  return checkedAt - version > LATE_AFTER ? 'late' : 'updating';
}

/** The browser may keep an older copy of the page for some minutes. A new address avoids that. */
export function siteAddress(version: number | null) {
  return version === null ? '/' : `/?v=${version}`;
}
