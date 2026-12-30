import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import './Header.css';

const navItems = [
  { name: 'Home', path: '/' },
  { name: 'About', path: '/about' },
  { name: 'Research', path: '/research' },
  { name: 'Teaching', path: '/teaching' },
  { name: 'CV', path: '/cv' },
];

interface Place {
  left: number;
  width: number;
}

function placeOf(item: HTMLElement): Place {
  return { left: item.offsetLeft, width: item.offsetWidth };
}

function toStyle({ left, width }: Place) {
  return { transform: `translateX(${left}px)`, width };
}

export default function Header() {
  const { pathname } = useLocation();
  const listRef = useRef<HTMLUListElement>(null);
  const [marker, setMarker] = useState<Place & { glides: boolean } | null>(null);
  // Where the cursor is. The place is kept on leaving, so the highlight fades out where it was.
  const [hover, setHover] = useState<Place & { shown: boolean }>({ left: 0, width: 0, shown: false });

  // The menu belongs to the page it was opened on, so navigating closes it
  const [menuPath, setMenuPath] = useState<string | null>(null);
  const menuOpen = menuPath === pathname;

  // Keep the outline around the active link, also when fonts load or the window resizes
  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    // The first call follows a page change and glides; later ones are fonts or resizing and snap
    let glides = true;
    const observer = new ResizeObserver(() => {
      const active = list.querySelector<HTMLElement>('li.active');
      setMarker(active ? { ...placeOf(active), glides } : null);
      glides = false;
    });
    observer.observe(list);
    return () => observer.disconnect();
  }, [pathname]);

  return (
    <header className="header">
      <div className="header-title">
        <button
          type="button"
          className="menu-button"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
          aria-controls="main-nav-list"
          onClick={() => setMenuPath(menuOpen ? null : pathname)}
        >
          {menuOpen ? '✕' : '☰'}
        </button>
        <Link to="/" className="site-title">Ella Henninger</Link>
      </div>
      <nav aria-label="Main">
        <ul
          className={`nav-list${menuOpen ? ' open' : ''}`}
          id="main-nav-list"
          ref={listRef}
          onPointerLeave={() => setHover(place => ({ ...place, shown: false }))}
        >
          <li aria-hidden="true" className={`nav-hover${hover.shown ? ' shown' : ''}`} style={toStyle(hover)} />
          {marker && <li aria-hidden="true" className={`nav-marker${marker.glides ? ' glides' : ''}`} style={toStyle(marker)} />}
          {navItems.map(item => {
            const isActive =
              item.path === '/' ? pathname === '/' : pathname.startsWith(item.path);
            return (
              <li
                key={item.path}
                className={isActive ? 'active' : ''}
                onPointerEnter={event => setHover({ ...placeOf(event.currentTarget), shown: true })}
              >
                <Link to={item.path} aria-current={isActive ? 'page' : undefined}>
                  {item.name}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </header>
  );
}
