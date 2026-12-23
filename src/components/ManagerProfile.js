import React, { useEffect, useState } from "react";
import { Container, Row, Col, Spinner, Alert, Button } from "react-bootstrap";
import { Link, useParams, useNavigate } from "react-router-dom";
import api, { errorMessage, startChat, usePageTitle, websiteHref } from "../api";
import HireModal from "./HireModal";
import MaskedContact from "./MaskedContact";

const ManagerProfile = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const openChat = async () => {
    if (!localStorage.getItem("token")) { navigate(`/login?next=${encodeURIComponent(`/managers/${id}`)}`); return; }
    try { navigate(`/chat/${await startChat({ managerId: id })}`); }
    catch (err) { setError(errorMessage(err, "Could not start chat")); }
  };
  const [data, setData] = useState(null);
  usePageTitle(data?.manager?.name || "Event Organizer");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showHire, setShowHire] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    api.get(`/event-manager/${id}`)
      .then((res) => setData(res.data))
      .catch((err) => setError(errorMessage(err, "Event manager not found")))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <Container className="py-5 text-center"><Spinner animation="border" /></Container>;
  if (error || !data) return <Container className="py-5"><Alert variant="danger">{error || "Not found"}</Alert><Link to="/hire">Back to event managers</Link></Container>;

  const { manager, works, reviews } = data;
  return (
    <Container className="py-5">
      <Link to="/hire" className="d-inline-block mb-3">← Back to event managers</Link>
      {message && <Alert variant="success">{message} <Link to="/dashboard">Go to my dashboard</Link></Alert>}
      <div className="ev-card ev-profile-head mb-4"><div className="ev-card-body">
        <Row className="g-4">
          <Col md={8}>
            <div className="ev-org-head mb-2">
              <div className={`ev-avatar ${manager.type === "company" ? "ev-avatar--company" : ""}`} style={{ width: 64, height: 64, fontSize: "1.3rem", borderRadius: 16 }} aria-hidden="true">
                {manager.name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("")}
              </div>
              <div className="ev-org-title">
                <h2 className="ev-profile-name">{manager.name}</h2>
                <div className="ev-org-sub">
                  <span><i className="bi bi-geo-alt-fill"></i>{manager.location || "Location not set"}</span>
                  <span aria-hidden="true">·</span>
                  <span>{manager.type === "company" ? "Event management company" : "Individual event manager"}</span>
                  {manager.experience && <><span aria-hidden="true">·</span><span>{manager.experience} experience</span></>}
                </div>
              </div>
              {manager.averageRating ? (
                <span className="ev-rating">★ {manager.averageRating} <small>({manager.reviewCount} reviews)</small></span>
              ) : <span className="ev-rating ev-rating--none">No reviews yet</span>}
            </div>
            <p className="mb-3" style={{ color: "#3f444c", lineHeight: 1.6 }}>{manager.bio || "Professional event management services."}</p>
            {(manager.eventTypes || []).length > 0 && (
              <div className="ev-chips mb-3">{manager.eventTypes.map((t) => <span key={t} className="ev-chip ev-chip--accent">{t}</span>)}</div>
            )}
            <div className="ev-detail-list">
              {(manager.services || []).length > 0 && <div><strong>Services:</strong> {(Array.isArray(manager.services) ? manager.services : [manager.services]).join(", ")}</div>}
              {manager.officeAddress && <div><strong>Office:</strong> {manager.officeAddress}</div>}
              {websiteHref(manager.website) && <div><strong>Website:</strong> <a href={websiteHref(manager.website)} target="_blank" rel="noreferrer">{manager.website}</a></div>}
              {(manager.socialMedia?.instagram || manager.socialMedia?.facebook || manager.socialMedia?.linkedin) && (
                <div><strong>Social:</strong>{" "}
                  {[["Instagram", manager.socialMedia.instagram], ["Facebook", manager.socialMedia.facebook], ["LinkedIn", manager.socialMedia.linkedin]]
                    .filter(([, v]) => v).map(([label, v]) => websiteHref(v)
                      ? <a key={label} href={websiteHref(v)} target="_blank" rel="noreferrer" className="me-2">{label}</a>
                      : <span key={label} className="me-2">{label}: {v}</span>)}
                </div>
              )}
            </div>
          </Col>
          <Col md={4}>
            <div className="ev-profile-actions">
              <Button className="ev-btn-primary" size="lg" onClick={() => setShowHire(true)}>Hire this manager</Button>
              <Button className="ev-btn-dark" size="lg" onClick={openChat}><i className="bi bi-chat-dots me-2"></i>Chat</Button>
              {(manager.hasPhone || manager.maskedPhone) && (
                <div className="text-center pt-1">
                  <MaskedContact maskedPhone={manager.maskedPhone} hasPhone={manager.hasPhone} />
                </div>
              )}
            </div>
          </Col>
        </Row>
      </div></div>

      <h3 className="fw-bold mb-3">Portfolio</h3>
      {works.length === 0 ? <p className="text-muted">No portfolio work published yet.</p> : (
        <Row className="g-4 mb-5">{works.map((w) => (
          <Col lg={4} md={6} key={w._id}>
            <article className="ev-card ev-card--hover">
              {(w.images || [])[0]
                ? <img className="ev-work-img" src={w.images[0]} alt={w.title} loading="lazy" />
                : <div className="ev-work-noimg"><i className="bi bi-image me-2"></i>No image</div>}
              <div className="ev-card-body">
                <div className="ev-chips"><span className="ev-chip ev-chip--accent text-capitalize">{w.category}</span></div>
                <h3 className="ev-work-title">{w.title}</h3>
                <p className="ev-work-desc">{w.description}</p>
                {(w.tags || []).length > 0 && <div className="ev-chips">{w.tags.map((t) => <span key={t} className="ev-chip">{t}</span>)}</div>}
              </div>
            </article>
          </Col>
        ))}</Row>
      )}

      <h3 className="fw-bold mb-3">Reviews</h3>
      {reviews.length === 0 ? <p className="text-muted">No reviews yet. Reviews appear after completed bookings.</p> : (
        <Row className="g-4">{reviews.map((r) => (
          <Col md={6} key={r.id}>
            <div className="ev-card"><div className="ev-card-body">
              <div className="d-flex align-items-center gap-2">
                <span className="ev-rating">{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</span>
                <span className="text-muted small">by <strong className="text-dark">{r.clientName}</strong></span>
              </div>
              <p className="mb-0" style={{ color: "#3f444c", lineHeight: 1.6 }}>{r.comment || "No comment."}</p>
            </div></div>
          </Col>
        ))}</Row>
      )}
      <HireModal manager={showHire ? manager : null} onClose={() => setShowHire(false)}
        onSent={() => setMessage("Hire request sent!")} />
    </Container>
  );
};
export default ManagerProfile;
