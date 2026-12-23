import React from "react";
import { Link } from "react-router-dom";
import { Button } from "react-bootstrap";

const initials = (name = "") =>
  name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("") || "E";

// Shared organizer card used on Hire page and home featured section.
// actions: "full" (View/Hire/Chat + masked contact), "simple" (View Profile only)
const OrganizerCard = ({ manager, actions = "full", onHire, onChat }) => {
  const m = manager;
  const services = Array.isArray(m.services) ? m.services : m.services ? [m.services] : [];
  return (
    <article className="ev-card ev-card--hover">
      <div className="ev-card-body">
        <div className="ev-org-head">
          <div className={`ev-avatar ${m.type === "company" ? "ev-avatar--company" : ""}`} aria-hidden="true">
            {initials(m.name)}
          </div>
          <div className="ev-org-title">
            <h3 className="ev-org-name" title={m.name}>{m.name}</h3>
            <div className="ev-org-sub">
              <span><i className="bi bi-geo-alt-fill"></i>{m.location || "Location not set"}</span>
              <span aria-hidden="true">·</span>
              <span>{m.type === "company" ? "Company" : "Individual"}</span>
            </div>
          </div>
          {m.averageRating ? (
            <span className="ev-rating" aria-label={`Rated ${m.averageRating} from ${m.reviewCount} reviews`}>
              ★ {m.averageRating} <small>({m.reviewCount})</small>
            </span>
          ) : (
            <span className="ev-rating ev-rating--none">New</span>
          )}
        </div>

        <p className="ev-bio">{m.bio || "Professional event management services."}</p>

        {(m.eventTypes || []).length > 0 && (
          <div className="ev-chips">
            {m.eventTypes.slice(0, 4).map((t) => <span key={t} className="ev-chip ev-chip--accent">{t}</span>)}
            {m.eventTypes.length > 4 && <span className="ev-chip">+{m.eventTypes.length - 4} more</span>}
          </div>
        )}

        {services.length > 0 && (
          <p className="ev-services"><strong>Services:</strong> {services.join(", ")}</p>
        )}

        <div className="ev-meta-row">
          <span>{m.experience ? <><i className="bi bi-award"></i>{m.experience} experience</> : <><i className="bi bi-patch-check"></i>Approved organizer</>}</span>
          {(m.hasPhone || m.maskedPhone) && (
            <span className="ev-masked" title="Contact hidden — send a hire request or chat to connect">
              <i className="bi bi-telephone"></i>
              <span className="ev-masked-num" aria-label="Phone number hidden">{m.maskedPhone || "••• ••• •••"}</span>
              <i className="bi bi-lock-fill" aria-hidden="true"></i>
            </span>
          )}
        </div>
        {(m.hasPhone || m.maskedPhone) && actions === "full" && (
          <div className="ev-masked-note">Contact hidden — send a hire request or chat to connect.</div>
        )}
      </div>

      <div className="ev-card-footer">
        {actions === "full" ? (
          <div className="ev-actions">
            <Button as={Link} to={`/managers/${m._id}`} className="ev-btn-ghost">View Profile</Button>
            <Button className="ev-btn-primary" onClick={() => onHire && onHire(m)}>Hire</Button>
            <Button className="ev-btn-dark" onClick={() => onChat && onChat(m)}>
              <i className="bi bi-chat-dots me-1"></i>Chat
            </Button>
          </div>
        ) : (
          <div className="ev-actions">
            <Button as={Link} to={`/managers/${m._id}`} className="ev-btn-primary">View Profile</Button>
          </div>
        )}
      </div>
    </article>
  );
};
export default OrganizerCard;
