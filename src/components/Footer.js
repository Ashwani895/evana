import React from "react";
import { Link } from "react-router-dom";
import evanaLogo from "../images/evana.png";
import "./Footer.css";

const CONTACT_EMAIL = "teamevana.india@gmail.com";

const EXPLORE = [
  ["Home", "/"],
  ["Hire Organizers", "/hire"],
  ["Services", "/services"],
  ["About", "/about"],
  ["Contact", "/contact"],
];

const FOR_ORGANIZERS = [
  ["Register as Organizer", "/register-organizer"],
  ["Organizer Login", "/login"],
  ["Organizer Dashboard", "/event-manager-dashboard"],
  ["How It Works", "/#how-it-works"],
];

const POPULAR_CITIES = ["Delhi", "Noida", "Mumbai", "Bengaluru", "Hyderabad", "Chennai"];

const FooterColumn = ({ title, links }) => (
  <nav aria-label={title}>
    <h3>{title}</h3>
    <ul>
      {links.map(([label, to]) => (
        <li key={label}><Link to={to}>{label}</Link></li>
      ))}
    </ul>
  </nav>
);

const Footer = () => (
  <footer className="ev-footer">
    <div className="ev-footer-main">
      <div className="ev-footer-brand">
        <Link to="/" className="ev-footer-logo" aria-label="Evana home">
          <img src={evanaLogo} alt="" />
          <span>Evana</span>
        </Link>
        <p className="ev-footer-tagline">Hire trusted event organizers in your city.</p>
        <a className="ev-footer-email" href={`mailto:${CONTACT_EMAIL}`}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="2" y="4" width="20" height="16" rx="2" />
            <path d="m22 7-10 6L2 7" />
          </svg>
          {CONTACT_EMAIL}
        </a>
        <div className="ev-footer-social">
          <a href="https://www.instagram.com/evana.india" target="_blank" rel="noopener noreferrer" aria-label="Evana on Instagram">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="2" y="2" width="20" height="20" rx="5" />
              <circle cx="12" cy="12" r="4" />
              <circle cx="17.5" cy="6.5" r="0.5" fill="currentColor" />
            </svg>
            @evana.india
          </a>
        </div>
      </div>

      <FooterColumn title="Explore" links={EXPLORE} />
      <FooterColumn title="For Organizers" links={FOR_ORGANIZERS} />
      <FooterColumn
        title="Popular Cities"
        links={[
          ...POPULAR_CITIES.map((city) => [`Organizers in ${city}`, `/hire?location=${encodeURIComponent(city)}`]),
          ["Wedding Organizers in Delhi", "/wedding-organizers-delhi"],
          ["Wedding Organizers in Noida", "/wedding-organizers-noida"],
          ["Corporate Events in Delhi", "/corporate-event-organizers-delhi"],
          ["Corporate Events in Noida", "/corporate-event-organizers-noida"],
        ]}
      />
    </div>

    <div className="ev-footer-bottom">
      <div className="ev-footer-bottom-inner">
        <span>&copy; {new Date().getFullYear()} Evana. All rights reserved.</span>
        <span className="ev-footer-legal">
          <Link to="/terms">Terms</Link>
          <span className="sep" aria-hidden="true">|</span>
          <Link to="/privacy">Privacy</Link>
        </span>
      </div>
    </div>
  </footer>
);

export default Footer;
