import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Container, Row, Col, Card, Button, Badge, Spinner, Alert } from "react-bootstrap";
import api, { getSelectedLocation, setSelectedLocation, usePageTitle } from "../api";

const Hero = () => {
  const [managers, setManagers] = useState([]);
  const [works, setWorks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [location, setLocation] = useState(getSelectedLocation());
  usePageTitle(location ? `Hire Event Organizers in ${location}` : "");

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
          <Card className="border-0 shadow-sm"><Card.Body className="text-center py-5">
            <h5>{location ? `No approved event managers in ${location} yet` : "No approved event managers yet"}</h5>
            <p className="text-muted">{location
              ? "Organizers from other cities may still serve your event — view all locations to see everyone."
              : "Be the first to list your services on Evana."}</p>
            {location
              ? <><Button variant="primary" className="me-2" onClick={() => setSelectedLocation("")}>View all locations</Button>
                  <Link to="/register-organizer" className="btn btn-outline-primary">Register as an Organizer</Link></>
              : <Link to="/register-organizer" className="btn btn-primary">Register as an Organizer</Link>}
          </Card.Body></Card>
        ) : (
          <Row className="g-4">
            {managers.map((m) => (
              <Col md={4} key={m._id}>
                <Card className="shadow-lg border-0 h-100">
                  <Card.Body>
                    <Card.Title>{m.name}</Card.Title>
                    <Card.Subtitle className="mb-2 text-muted">
                      {m.location || "Location not set"}{m.averageRating ? ` · ★ ${m.averageRating} (${m.reviewCount})` : ""}
                    </Card.Subtitle>
                    <p>{m.bio || "Professional event management services."}</p>
                    <div className="mb-3">{(m.eventTypes || []).slice(0, 4).map((t) => <Badge key={t} bg="primary" className="me-1">{t}</Badge>)}</div>
                    <Button as={Link} to={`/managers/${m._id}`} variant="primary">View Profile</Button>
                  </Card.Body>
                </Card>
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
              <Col md={4} key={w._id}>
                <Card className="shadow-sm border-0 h-100">
                  {(w.images || [])[0] && <Card.Img variant="top" src={w.images[0]} alt={w.title} loading="lazy" style={{ height: "180px", objectFit: "cover" }} />}
                  <Card.Body>
                    <Badge bg="info" className="mb-2 text-capitalize">{w.category}</Badge>
                    <Card.Title>{w.title}</Card.Title>
                    <Card.Text className="text-muted">{w.description}</Card.Text>
                    <div className="small">by <strong>{w.managerName}</strong>{w.managerLocation ? ` · ${w.managerLocation}` : ""}</div>
                  </Card.Body>
                </Card>
              </Col>
            ))}
          </Row>
        </Container>
      )}

      <Container className="mt-5 mb-5">
        <h2 className="mb-4 fw-bold text-center">How Evana Works</h2>
        <Row className="g-4 text-center">
          {[
            ["1. Discover", "Search approved event managers by event type and location, and view their portfolio and reviews."],
            ["2. Send a hire request", "Share your event date, location, budget and details with the manager you like."],
            ["3. Track your booking", "Get notified when the manager accepts or declines, and manage everything from your dashboard."],
          ].map(([title, text]) => (
            <Col md={4} key={title}><Card className="border-0 shadow-sm h-100"><Card.Body className="p-4">
              <h5 className="fw-bold">{title}</h5><p className="text-muted mb-0">{text}</p>
            </Card.Body></Card></Col>
          ))}
        </Row>
        <div className="text-center mt-4"><Link to="/hire" className="btn btn-danger btn-lg">Explore Event Managers</Link></div>
      </Container>
    </div>
  );
};
export default Hero;
