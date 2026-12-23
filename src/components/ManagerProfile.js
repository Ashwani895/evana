import React, { useEffect, useState } from "react";
import { Container, Row, Col, Card, Badge, Spinner, Alert, Button } from "react-bootstrap";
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
      <Card className="shadow-sm border-0 mb-4"><Card.Body className="p-4">
        <Row>
          <Col md={8}>
            <h2 className="fw-bold">{manager.name}</h2>
            <p className="text-muted">
              {manager.type === "company" ? "Event management company" : "Individual event manager"} · {manager.location || "Location not set"}
              {manager.experience ? ` · ${manager.experience} experience` : ""}
              {manager.averageRating ? ` · ★ ${manager.averageRating} (${manager.reviewCount} reviews)` : " · No reviews yet"}
            </p>
            <p>{manager.bio || "Professional event management services."}</p>
            {(manager.services || []).length > 0 && <p><strong>Services:</strong> {manager.services.join(", ")}</p>}
            <div>{(manager.eventTypes || []).map((t) => <Badge key={t} bg="primary" className="me-1">{t}</Badge>)}</div>
            {manager.officeAddress && <p className="mt-3 mb-0"><strong>Office:</strong> {manager.officeAddress}</p>}
            {websiteHref(manager.website) && <p className="mb-0"><strong>Website:</strong> <a href={websiteHref(manager.website)} target="_blank" rel="noreferrer">{manager.website}</a></p>}
            {(manager.socialMedia?.instagram || manager.socialMedia?.facebook || manager.socialMedia?.linkedin) && (
              <p className="mb-0 mt-1"><strong>Social:</strong>{" "}
                {[["Instagram", manager.socialMedia.instagram], ["Facebook", manager.socialMedia.facebook], ["LinkedIn", manager.socialMedia.linkedin]]
                  .filter(([, v]) => v).map(([label, v]) => websiteHref(v)
                    ? <a key={label} href={websiteHref(v)} target="_blank" rel="noreferrer" className="me-2">{label}</a>
                    : <span key={label} className="me-2">{label}: {v}</span>)}
              </p>
            )}
          </Col>
          <Col md={4} className="text-md-end">
            <Button variant="success" size="lg" className="me-2" onClick={() => setShowHire(true)}>Hire this manager</Button>
            <Button variant="outline-dark" size="lg" onClick={openChat}>Chat</Button>
            {(manager.hasPhone || manager.maskedPhone) && (
              <div className="mt-3">
                <MaskedContact maskedPhone={manager.maskedPhone} hasPhone={manager.hasPhone} alignEnd />
              </div>
            )}
          </Col>
        </Row>
      </Card.Body></Card>

      <h3 className="fw-bold mb-3">Portfolio</h3>
      {works.length === 0 ? <p className="text-muted">No portfolio work published yet.</p> : (
        <Row className="g-4 mb-5">{works.map((w) => (
          <Col md={4} key={w._id}><Card className="h-100 shadow-sm border-0">
            {(w.images || [])[0] && <Card.Img variant="top" src={w.images[0]} alt={w.title} loading="lazy" style={{ height: "200px", objectFit: "cover" }} />}
            <Card.Body><Badge bg="info" className="mb-2 text-capitalize">{w.category}</Badge>
              <Card.Title>{w.title}</Card.Title><Card.Text>{w.description}</Card.Text>
              {(w.tags || []).map((t) => <Badge key={t} bg="secondary" className="me-1">{t}</Badge>)}
            </Card.Body></Card></Col>
        ))}</Row>
      )}

      <h3 className="fw-bold mb-3">Reviews</h3>
      {reviews.length === 0 ? <p className="text-muted">No reviews yet. Reviews appear after completed bookings.</p> : (
        <Row className="g-3">{reviews.map((r) => (
          <Col md={6} key={r.id}><Card className="border-0 shadow-sm h-100"><Card.Body>
            <div className="fw-bold">{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)} <span className="text-muted fw-normal">by {r.clientName}</span></div>
            <p className="mb-0 mt-2">{r.comment || "No comment."}</p>
          </Card.Body></Card></Col>
        ))}</Row>
      )}
      <HireModal manager={showHire ? manager : null} onClose={() => setShowHire(false)}
        onSent={() => setMessage("Hire request sent!")} />
    </Container>
  );
};
export default ManagerProfile;
