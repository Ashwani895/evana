import React, { useEffect, useState } from "react";
import { Button, Form, Modal, Alert } from "react-bootstrap";
import { Link, useNavigate, useLocation } from "react-router-dom";
import api, { EVENT_TYPES, errorMessage } from "../api";

// Shared hire-request modal (Hire page + manager profile).
const HireModal = ({ manager, initialEventType = "", initialLocation = "", onClose, onSent }) => {
  const navigate = useNavigate();
  const route = useLocation();
  const [form, setForm] = useState({ eventType: "", eventDate: "", location: "", budget: "", details: "" });
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (manager) {
      setError("");
      setForm({
        eventType: initialEventType || (manager.eventTypes || [])[0] || "",
        eventDate: "",
        location: initialLocation || manager.location || "",
        budget: "",
        details: "",
      });
    }
  }, [manager, initialEventType, initialLocation]);

  if (!manager) return null;
  const today = new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD local

  const submit = async (e) => {
    e.preventDefault();
    if (!localStorage.getItem("token")) {
      navigate(`/login?next=${encodeURIComponent(route.pathname + route.search)}`);
      return;
    }
    setSending(true); setError("");
    try {
      await api.post("/bookings", {
        managerId: manager._id, ...form,
        budget: form.budget === "" ? undefined : Number(form.budget),
      });
      onClose();
      onSent && onSent();
    } catch (err) { setError(errorMessage(err, "Failed to send hire request")); }
    finally { setSending(false); }
  };

  return (
    <Modal show onHide={onClose}>
      <Modal.Header closeButton><Modal.Title>Hire {manager.name}</Modal.Title></Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          {error && <Alert variant="danger">{error}</Alert>}
          <Form.Group className="mb-3" controlId="hire-event-type"><Form.Label>Event type *</Form.Label>
            <Form.Select required value={form.eventType} onChange={(e) => setForm({ ...form, eventType: e.target.value })}>
              <option value="">Select event type</option>{EVENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </Form.Select></Form.Group>
          <Form.Group className="mb-3" controlId="hire-event-date"><Form.Label>Event date *</Form.Label>
            <Form.Control type="date" required min={today} value={form.eventDate}
              onChange={(e) => setForm({ ...form, eventDate: e.target.value })} />
            <Form.Text className="text-muted">The organizer will confirm availability for this date.</Form.Text></Form.Group>
          <Form.Group className="mb-3" controlId="hire-location"><Form.Label>Location *</Form.Label>
            <Form.Control required maxLength={120} value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })} /></Form.Group>
          <Form.Group className="mb-3" controlId="hire-budget"><Form.Label>Budget (₹)</Form.Label>
            <Form.Control type="number" min="0" max="100000000" value={form.budget}
              onChange={(e) => setForm({ ...form, budget: e.target.value })} placeholder="Optional" /></Form.Group>
          <Form.Group controlId="hire-details"><Form.Label>Details</Form.Label>
            <Form.Control as="textarea" rows={3} maxLength={2000} value={form.details}
              onChange={(e) => setForm({ ...form, details: e.target.value })}
              placeholder="Guests, venue, what you need..." /></Form.Group>
          {!localStorage.getItem("token") && (
            <Alert variant="info" className="mt-3 mb-0">
              You will be asked to <Link to={`/login?next=${encodeURIComponent(route.pathname)}`}>log in</Link> before sending.
            </Alert>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="success" disabled={sending}>{sending ? "Sending..." : "Send hire request"}</Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
};
export default HireModal;
