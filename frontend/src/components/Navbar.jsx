import { Link, NavLink, useLocation } from 'react-router-dom';
import { useEffect, useState } from 'react';

import { DISPLAY_SEASONS, getSeasonLabel, resolveSeason } from '../lib/seasonTheme.js';

const navClassName = ({ isActive }) => `nav-link ${isActive ? 'active' : ''}`;

const SeasonalThemeControl = () => {
  const [season, setSeason] = useState(resolveSeason());

  useEffect(() => {
    const handleSeasonChange = (event) => {
      if (event.detail?.season) {
        setSeason(event.detail.season);
      }
    };

    window.addEventListener('portfolio-season-change', handleSeasonChange);
    setSeason(window.__PORTFOLIO_SEASON__ || resolveSeason());

    return () => {
      window.removeEventListener('portfolio-season-change', handleSeasonChange);
    };
  }, []);

  const handleChange = (event) => {
    const nextSeason = event.target.value;
    if (window.__setPortfolioSeason?.(nextSeason)) {
      setSeason(nextSeason);
    }
  };

  return (
    <div className="nav-season-control" data-season-control="">
      <label className="nav-season-label" htmlFor="site-season-select">
        <span>Seasonal theme:</span>
        <span className="nav-season-current" data-nav-season-current="">
          {getSeasonLabel(season)}
        </span>
      </label>
      <select
        id="site-season-select"
        className="nav-season-select"
        aria-label="Select seasonal theme"
        value={season}
        onChange={handleChange}
      >
        {DISPLAY_SEASONS.map((seasonOption) => (
          <option key={seasonOption} value={seasonOption}>
            {getSeasonLabel(seasonOption)}
          </option>
        ))}
      </select>
    </div>
  );
};

const Navbar = () => {
  const location = useLocation();
  const isSubconsciousRoute =
    location.pathname === '/overview' && location.hash === '#subconscious-systems';

  return (
    <nav className="navbar">
      <div className="nav-container">
        <a href="/" className="nav-brand">
          <span className="nav-brand-icon" aria-hidden="true">
            <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M13.6 4.8C10.4 4.8 8 7.3 8 10.4c0 .6.1 1.2.3 1.8A4.7 4.7 0 0 0 5 16.7c0 2 1.2 3.8 3 4.5-.1.4-.2.8-.2 1.2 0 2.7 2.2 4.8 4.9 4.8 1 0 1.9-.3 2.7-.8V4.8h-1.8Z" fill="currentColor" />
              <path d="M18.4 4.8c3.2 0 5.6 2.5 5.6 5.6 0 .6-.1 1.2-.3 1.8a4.7 4.7 0 0 1 3.3 4.5c0 2-1.2 3.8-3 4.5.1.4.2.8.2 1.2 0 2.7-2.2 4.8-4.9 4.8-1 0-1.9-.3-2.7-.8V4.8h1.8Z" fill="currentColor" opacity="0.94" />
              <path d="M16 6.2v20.1" stroke="#EAF6F0" strokeWidth="1.6" strokeLinecap="round" opacity="0.4" />
            </svg>
          </span>
          <span>Psychology-Driven Development</span>
        </a>
        <div className="nav-center">
          <ul className="nav-menu">
            <li>
              <a href="/" className="nav-link">
                Home
              </a>
            </li>
            <li>
              <a href="/visual-psychology.html" className="nav-link">
                Visual Psychology
              </a>
            </li>
            <li>
              <a href="/responsive-psychology/responsive.html" className="nav-link">
                Responsive Mind
              </a>
            </li>
            <li>
              <NavLink to="/" end className={navClassName}>
                Interactive Cognition
              </NavLink>
            </li>
            <li>
              <Link
                to="/overview#subconscious-systems"
                className={`nav-link ${isSubconsciousRoute ? 'active' : ''}`}
              >
                Subconscious Systems
              </Link>
            </li>
          </ul>
        </div>
        <div className="nav-actions">
          <SeasonalThemeControl />
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
