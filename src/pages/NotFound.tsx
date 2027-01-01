import { Link } from 'react-router-dom';
import Arrow from '../components/Arrow';
import './NotFound.css';

export default function NotFound() {
  return (
    <div className="page not-found">
      <p className="not-found-number" aria-hidden="true">404</p>
      <h1 className="page-title">Page not found</h1>
      <div className="not-found-text">
        <p>This page has vanished into thin air.</p>
        <p>It may have moved, or there is a typo in the address.</p>
      </div>
      <div className="not-found-links">
        <Link to="/" className="button">Go to the homepage</Link>
        <Link to="/research/" className="not-found-link"><span className="text-link">Browse the research</span> <Arrow /></Link>
      </div>
    </div>
  );
}
