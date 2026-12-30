import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="page">
      <h1 className="page-title">Page not found</h1>
      <p>Sorry, this page does not exist.</p>
      <Link to="/" className="button">Go to the homepage</Link>
    </div>
  );
}
