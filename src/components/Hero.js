import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Container, Row, Col, Card, Button, Badge, Spinner } from "react-bootstrap";
import api from "../api";

const Hero = () => {
  const [managers, setManagers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/event-manager")
      .then((res) => setManagers(Array.isArray(res.data) ? res.data.slice(0, 6) : []))
      .catch(() => setManagers([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <section style={{ backgroundImage: "url('https://images.pexels.com/photos/265947/pexels-photo-265947.jpeg')", backgroundSize: "cover", backgroundPosition: "center", height: "60vh", color: "white" }}
        className="d-flex align-items-center justify-content-center text-center">
        <div style={{ backgroundColor: "rgba(0,0,0,0.5)", padding: "20px" }}>
          <h1 className="display-4 fw-bold">Welcome to Evana</h1>
          <p className="lead">Connect with the best event managers and organizers near you.</p>
          <Link to="/hire" className="btn btn-danger btn-lg mt-3 me-2">Find an Event Manager</Link>
          <Link to="/register-organizer" className="btn btn-outline-light btn-lg mt-3">Join as an Organizer</Link>
        </div>
      </section>

      <Container className="mt-5">
        <h2 className="mb-4 fw-bold">Featured Event Managers</h2>
        {loading ? (
          <div className="text-center py-4"><Spinner animation="border" /></div>
        ) : managers.length === 0 ? (
          <Card className="border-0 shadow-sm"><Card.Body className="text-center py-5">
            <h5>No approved event managers yet</h5>
            <p className="text-muted">Be the first to list your services on Evana.</p>
            <Link to="/register-organizer" className="btn btn-primary">Register as an Organizer</Link>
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
