import { useLocation } from 'react-router-dom';
import './HazeBand.css';

const hazyPages = ['/about', '/research', '/teaching', '/cv'];

/**
 * Slowly drifting haze behind the site header and the page titles.
 * It lives outside the pages, so it carries on undisturbed when the page changes.
 */
export default function HazeBand() {
  const { pathname } = useLocation();
  const isShown = hazyPages.includes(pathname.replace(/\/$/, ''));

  return (
    <div className={`haze-band${isShown ? ' shown' : ''}`} aria-hidden="true">
      <span />
      <span />
      <span />
      <span />
    </div>
  );
}
