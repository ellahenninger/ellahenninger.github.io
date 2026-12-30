/** Arrow for links: diagonal when the link leaves the site */
export default function Arrow({ external = false }: { external?: boolean }) {
  return (
    <svg className="arrow" viewBox="0 0 16 16" width="0.8em" height="0.8em" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={external ? 'M4 12 12 4M5.5 4H12v6.5' : 'M2.5 8h11M9 3.5 13.5 8 9 12.5'} />
    </svg>
  );
}
