import { useEffect } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';

import Home from './pages/Home';
import About from './pages/About';
import Research from './pages/Research';
import Teaching from './pages/Teaching';
import CV from './pages/CV';
import HazeBand from './components/HazeBand';
import Header from './components/Header';
import Footer from './components/Footer';
import ScrollToTop from './components/ScrollToTop';
import ArticlePage from './pages/articles/ArticlePage';
import NotFound from './pages/NotFound';
import { useContent } from './content/context';
import { pageTitle } from './pages';
import './App.css';

function Pages() {
  const { pathname } = useLocation();
  const title = pageTitle(pathname, useContent());

  useEffect(() => {
    document.title = title;
  }, [title]);

  return (
    // The key restarts the entrance animation on every page change
    <div className="page-enter" key={pathname}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/research" element={<Research />} />
        <Route path="/teaching" element={<Teaching />} />
        <Route path="/cv" element={<CV />} />
        <Route path="/research/:slug" element={<ArticlePage />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </div>
  );
}

/** The whole site. The router around it differs between the site and the CMS preview. */
function App() {
  return (
    <>
      <ScrollToTop />
      <div className="site-container">
        <HazeBand />
        <Header />
        <main className="main-content">
          <Pages />
        </main>
        <Footer />
      </div>
    </>
  );
}

export default App;
