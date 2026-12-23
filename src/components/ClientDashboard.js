import React, { useEffect, useState, useCallback } from "react";
import { Container, Row, Col, Card, Button, Badge, Spinner, Alert, Form } from "react-bootstrap";
import { Link, useNavigate } from "react-router-dom";
import api, { errorMessage, startChat } from "../api";

const statusVariant = { pending: "warning", accepted: "success", declined: "danger", completed: "primary", cancelled: "secondary" };

const ClientDashboard = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [reviewForms, setReviewForms] = useState({});
  const navigate = useNavigate();
  const openChat = async (b) => {
    const managerId = b.managerId?._id || b.managerId;
    try { navigate(`/chat/${await startChat({ managerId })}`); }
    catch (err) { setError(errorMessage(err, "Could not start chat")); }
  };

  const load = useCallback(async () => {
    setLoading(true);
    try { const res = await api.get("/bookings/mine"); setBookings(Array.isArray(res.data) ? res.data : []); }
    catch (err) { setError(errorMessage(err, "Failed to load your bookings")); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const cancel = async (id) => {
    if (!window.confirm("Cancel this booking request?")) return;
    try { await api.patch(`/bookings/${id}/status`, { status: "cancelled" }); setMessage("Booking cancelled."); load(); }
    catch (err) { setError(errorMessage(err)); }
  };

  const submitReview = async (id) => {
    const form = reviewForms[id] || { rating: 5, comment: "" };
    try { await api.post(`/bookings/${id}/review`, form); setMessage("Thanks for your review!"); load(); }
    catch (err) { setError(errorMessage(err)); }
  };

  if (loading) return <Container className="py-5 text-center"><Spinner animation="border" /></Container>;
  const upcoming = bookings.filter((b) => ["pending", "accepted"].includes(b.status));
  const past = bookings.filter((b) => !["pending", "accepted"].includes(b.status));

  const renderBooking = (b) => (
    <Col md={6} key={b._id} className="mb-4">
      <Card className="shadow-sm h-100"><Card.Body>
        <div className="d-flex justify-content-between align-items-start">
          <Card.Title>{b.eventType} with {b.managerName || "Event Manager"}</Card.Title>
          <Badge bg={statusVariant[b.status] || "secondary"} className="text-capitalize">{b.status}</Badge>
        </div>
        <p className="mb-1"><strong>Date:</strong> {new Date(b.eventDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</p>
        <p className="mb-1"><strong>Location:</strong> {b.location}</p>
        {b.budget ? <p className="mb-1"><strong>Budget:</strong> ₹{Number(b.budget).toLocaleString("en-IN")}</p> : null}
        {b.details && <p className="text-muted">{b.details}</p>}
        <div className="d-flex gap-2">
          <Button variant="outline-dark" size="sm" onClick={() => openChat(b)}>Chat with manager</Button>
          {["pending", "accepted"].includes(b.status) && (
            <Button variant="outline-danger" size="sm" onClick={() => cancel(b._id)}>Cancel booking</Button>
          )}
        </div>
        {b.status === "completed" && !b.review && (
          <div className="mt-3 border-top pt-3">
            <Form.Label className="fw-bold">Review this manager</Form.Label>
            <Row className="g-2">
              <Col xs={4}><Form.Select aria-label="Rating" value={(reviewForms[b._id] || {}).rating || 5}
                onChange={(e) => setReviewForms({ ...reviewForms, [b._id]: { ...(reviewForms[b._id] || {}), rating: Number(e.target.value) } })}>
                {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} ★</option>)}
              </Form.Select></Col>
              <Col xs={8}><Form.Control placeholder="How was your event?" maxLength={1000} aria-label="Review comment"
                value={(reviewForms[b._id] || {}).comment || ""}
                onChange={(e) => setReviewForms({ ...reviewForms, [b._id]: { ...(reviewForms[b._id] || {}), comment: e.target.value } })} /></Col>
            </Row>
            <Button size="sm" className="mt-2" onClick={() => submitReview(b._id)}>Submit review</Button>
          </div>
        )}
        {b.review && <p className="mt-2 mb-0">Your review: {"★".repeat(b.review.rating)} {b.review.comment}</p>}
      </Card.Body></Card>
    </Col>
  );

  return (
    <Container className="py-5">
      <h2 className="fw-bold">Welcome, {localStorage.getItem("username") || "Guest"}!</h2>
      <p className="text-muted">Manage your hire requests and bookings.</p>
      {message && <Alert variant="success">{message}</Alert>}
      {error && <Alert variant="danger">{error}</Alert>}
      <Row className="g-3 mb-4">
        {[["Total requests", bookings.length], ["Upcoming", upcoming.length], ["Completed", bookings.filter((b) => b.status === "completed").length]].map(([label, value]) => (
          <Col md={4} key={label}><Card className="border-0 shadow-sm text-center"><Card.Body>
            <h3 className="fw-bold mb-0">{value}</h3><p className="text-muted mb-0">{label}</p>
          </Card.Body></Card></Col>
        ))}
      </Row>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h3 className="mb-0">Upcoming bookings</h3>
        <Button as={Link} to="/hire" variant="danger">Hire an event manager</Button>
      </div>
      {upcoming.length === 0 ? <p className="text-muted">No upcoming bookings yet.</p> : <Row>{upcoming.map(renderBooking)}</Row>}
      {past.length > 0 && <><h3 className="mt-4 mb-3">Past bookings</h3><Row>{past.map(renderBooking)}</Row></>}
    </Container>
  );
};
export default ClientDashboard;
