import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Container, Row, Col, Button, Spinner, Alert } from "react-bootstrap";
import OrganizerCard from "./OrganizerCard";
import api, { getSelectedLocation, setSelectedLocation, usePageTitle } from "../api";

const Hero = () => {
  const [managers, setManagers] = useState([]);
  const [works, setWorks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [location, setLocation] = useState(getSelectedLocation());
  usePageTitle(location ? `Hire Event Organizers in ${location}` : "");

  // Footer "How It Works" link lands on /#how-it-works.
  useEffect(() => {
    if (window.location.hash === "#how-it-works") {
      document.getElementById("how-it-works")?.scrollIntoView({ behavior: "smooth" });
    }
  }, []);

  useEffect(() => {
    const sync = () => setLocation(getSelectedLocation());
    window.addEventListener("evana-location-changed", sync);
    return () => window.removeEventListener("evana-location-changed", sync);
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = location ? { location } : {};
    Promise.allSettled([
      api.get("/event-manager", { params }),
      api.get("/eventworks/public", { params }),
    ]).then(([m, w]) => {
      setLoadError(m.status === "rejected");
      setManagers(m.status === "fulfilled" && Array.isArray(m.value.data) ? m.value.data.slice(0, 6) : []);
      setWorks(w.status === "fulfilled" && Array.isArray(w.value.data) ? w.value.data.slice(0, 6) : []);
    }).finally(() => setLoading(false));
  }, [location, reloadKey]);

  return (
    <div>
      <section style={{
          backgroundImage: "linear-gradient(rgba(10,10,15,0.62), rgba(10,10,15,0.62)), url('https://images.pexels.com/photos/265947/pexels-photo-265947.jpeg')",
          backgroundSize: "cover", backgroundPosition: "center", backgroundColor: "#191922",
          minHeight: "62vh", color: "white",
        }}
        className="d-flex align-items-center justify-content-center text-center px-3">
        <div style={{ maxWidth: "760px", padding: "48px 16px" }}>
          <h1 className="display-4 fw-bold mb-3">Welcome to Evana</h1>
          <p className="lead mb-4">Connect with the best event managers and organizers near you.</p>
          <div className="d-flex flex-wrap justify-content-center" style={{ gap: "12px" }}>
            <Link to="/hire" className="btn btn-danger btn-lg px-4" style={{ borderRadius: "999px", fontWeight: 600 }}>Find an Event Manager</Link>
            <Link to="/register-organizer" className="btn btn-outline-light btn-lg px-4" style={{ borderRadius: "999px", fontWeight: 600 }}>Join as an Organizer</Link>
          </div>
        </div>
      </section>

      <Container className="mt-5">
        <h2 className="mb-4 fw-bold">{location ? `Event Managers in ${location}` : "Featured Event Managers"}</h2>
        {loadError && !loading && (
          <Alert variant="warning" className="d-flex justify-content-between align-items-center flex-wrap gap-2">
            <span>Organizers could not be loaded right now — the server may be waking up. Please try again in a moment.</span>
            <Button size="sm" variant="outline-dark" onClick={() => setReloadKey((v) => v + 1)}>Retry</Button>
          </Alert>
        )}
        {loading ? (
          <div className="text-center py-4"><Spinner animation="border" /></div>
        ) : managers.length === 0 ? (
          <div className="ev-card ev-empty"><div className="ev-card-body">
            <h5>{location ? `No approved event managers in ${location} yet` : "No approved event managers yet"}</h5>
            <p>{location
              ? "Organizers from other cities may still serve your event — view all locations to see everyone."
              : "Be the first to list your services on Evana."}</p>
            <div className="d-flex gap-2 flex-wrap justify-content-center mt-2">
              {location && <Button className="ev-btn-primary" onClick={() => setSelectedLocation("")}>View all locations</Button>}
              <Link to="/register-organizer" className={`btn ${location ? "ev-btn-ghost" : "ev-btn-primary"}`}>Register as an Organizer</Link>
            </div>
          </div></div>
        ) : (
          <Row className="g-4">
            {managers.map((m) => (
              <Col lg={4} md={6} key={m._id}>
                <OrganizerCard manager={m} actions="simple" />
              </Col>
            ))}
          </Row>
        )}
      </Container>

      {works.length > 0 && (
        <Container className="mt-5">
          <h2 className="mb-4 fw-bold">{location ? `Recent work in ${location}` : "Recent work by Evana organizers"}</h2>
          <Row className="g-4">
            {works.map((w) => (
              <Col lg={4} md={6} key={w._id}>
                <article className="ev-card ev-card--hover">
                  {(w.images || [])[0]
                    ? <img className="ev-work-img" src={w.images[0]} alt={w.title} loading="lazy" />
                    : <div className="ev-work-noimg"><i className="bi bi-image me-2"></i>No image</div>}
                  <div className="ev-card-body">
                    <div className="ev-chips"><span className="ev-chip ev-chip--accent text-capitalize">{w.category}</span></div>
                    <h3 className="ev-work-title">{w.title}</h3>
                    <p className="ev-work-desc">{w.description}</p>
                    <div className="ev-work-by">by <strong>{w.managerName}</strong>{w.managerLocation ? ` · ${w.managerLocation}` : ""}</div>
                  </div>
                </article>
              </Col>
            ))}
          </Row>
        </Container>
      )}

      <Container className="mt-5 mb-5" id="how-it-works">
        <h2 className="mb-4 fw-bold text-center">How Evana Works</h2>
        <Row className="g-4 text-center">
          {[
            ["1", "Discover", "Search approved event managers by event type and location, and view their portfolio and reviews."],
            ["2", "Send a hire request", "Share your event date, location, budget and details with the manager you like."],
            ["3", "Track your booking", "Get notified when the manager accepts or declines, and manage everything from your dashboard."],
          ].map(([num, title, text]) => (
            <Col md={4} key={title}>
              <div className="ev-card"><div className="ev-card-body text-center" style={{ padding: "30px 24px" }}>
                <div className="ev-step-num">{num}</div>
                <h5 className="fw-bold mb-0">{title}</h5>
                <p className="text-muted mb-0">{text}</p>
              </div></div>
            </Col>
          ))}
        </Row>
        <div className="text-center mt-4"><Link to="/hire" className="btn btn-danger btn-lg">Explore Event Managers</Link></div>
      </Container>
    </div>
  );
};
export default Hero;
