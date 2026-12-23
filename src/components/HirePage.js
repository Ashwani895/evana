import React, { useState, useEffect, useCallback } from "react";
import { Container, Row, Col, Card, Button, Form, Badge, Spinner, Alert, Modal } from "react-bootstrap";
import { Link, useSearchParams, useNavigate } from "react-router-dom";
import api, { EVENT_TYPES, CITIES, errorMessage, getSelectedLocation, setSelectedLocation, startChat, usePageTitle } from "../api";
import ContactButtons from "./ContactButtons";

const HirePage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [managers, setManagers] = useState([]);
  const [filters, setFilters] = useState({
    purpose: searchParams.get("purpose") || "",
    location: searchParams.get("location") || getSelectedLocation(),
    search: searchParams.get("search") || "",
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [selected, setSelected] = useState(null);
  const [sending, setSending] = useState(false);
  const [form, setForm] = useState({ eventType: "", eventDate: "", location: "", budget: "", details: "" });
  usePageTitle(filters.location ? `Event Organizers in ${filters.location}` : "Hire Event Organizers");

  const fetchManagers = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const params = {};
      if (filters.purpose) params.eventType = filters.purpose;
      if (filters.location) params.location = filters.location;
      if (filters.search) params.search = filters.search;
      const res = await api.get("/event-manager", { params });
      setManagers(Array.isArray(res.data) ? res.data : []);
    } catch (err) { setError(errorMessage(err, "Failed to load event managers")); setManagers([]); }
    finally { setLoading(false); }
  }, [filters]);

  useEffect(() => { fetchManagers(); }, [fetchManagers]);

  const paramLocation = searchParams.get("location");
  useEffect(() => {
    if (paramLocation !== null) setFilters((f) => (f.location === paramLocation ? f : { ...f, location: paramLocation }));
  }, [paramLocation]);

  const changeLocation = (city) => {
    setSelectedLocation(city);
    setFilters((f) => ({ ...f, location: city }));
  };

  const openChat = async (manager) => {
    if (!localStorage.getItem("token")) { navigate("/login"); return; }
    try { navigate(`/chat/${await startChat({ managerId: manager._id })}`); }
    catch (err) { setError(errorMessage(err, "Could not start chat")); }
  };

  const openHire = (manager) => {
    if (!localStorage.getItem("token")) { navigate("/login"); return; }
    setSelected(manager);
    setForm({ eventType: filters.purpose || (manager.eventTypes || [])[0] || "", eventDate: "", location: filters.location || manager.location || "", budget: "", details: "" });
  };

  const submitHire = async (e) => {
    e.preventDefault(); setSending(true); setError(""); setMessage("");
    try {
      await api.post("/bookings", { managerId: selected._id, ...form, budget: form.budget === "" ? undefined : Number(form.budget) });
      setSelected(null);
      setMessage("Hire request sent! Track it from your dashboard.");
    } catch (err) { setError(errorMessage(err, "Failed to send hire request")); }
    finally { setSending(false); }
  };

  return (
    <Container className="py-5">
      <h2 className="mb-1">{filters.location ? `Event organizers in ${filters.location}` : "Hire an Event Manager"}</h2>
      <p className="text-muted mb-4">{filters.location
        ? `Showing approved organizers based in ${filters.location}. Change the city above to see organizers elsewhere.`
        : "Browse approved organizers across all cities, or pick your city to see local organizers."}</p>
      {message && <Alert variant="success">{message} <Link to="/dashboard">Go to my dashboard</Link></Alert>}
      {error && <Alert variant="danger">{error}</Alert>}
      <Form className="mb-4" onSubmit={(e) => e.preventDefault()}>
        <Row className="g-3">
          <Col md={3}><Form.Select value={filters.purpose} onChange={(e) => setFilters({ ...filters, purpose: e.target.value })}>
            <option value="">All event types</option>{EVENT_TYPES.map((p) => <option key={p} value={p}>{p}</option>)}
          </Form.Select></Col>
          <Col md={3}><Form.Select value={filters.location} onChange={(e) => changeLocation(e.target.value)} aria-label="Location">
            <option value="">All locations</option>{CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </Form.Select></Col>
          <Col md={4}><Form.Control placeholder="Search by name, service or keyword" value={filters.search} onChange={(e) => setFilters({ ...filters, search: e.target.value })} /></Col>
          <Col md={2}><Button variant="outline-secondary" className="w-100" onClick={() => { setSelectedLocation(""); setFilters({ purpose: "", location: "", search: "" }); }}>Clear filters</Button></Col>
        </Row>
      </Form>

      {loading ? <div className="text-center py-5"><Spinner animation="border" /></div>
        : managers.length === 0 ? (
          <Card className="border-0 shadow-sm"><Card.Body className="text-center py-5">
            <h5>No event managers found</h5>
            <p className="text-muted">{filters.location
              ? `No approved organizers in ${filters.location} yet. Try another city or view all locations.`
              : "Try a different event type or location, or register as an organizer."}</p>
            {filters.location && <Button variant="outline-primary" className="me-2" onClick={() => changeLocation("")}>View all locations</Button>}
            <Link to="/register-organizer" className="btn btn-primary">Register as an Organizer</Link>
          </Card.Body></Card>
        ) : (
          <Row>{managers.map((manager) => (
            <Col md={4} key={manager._id} className="mb-4">
              <Card className="shadow-sm h-100"><Card.Body>
                <Card.Title>{manager.name}</Card.Title>
                <Card.Subtitle className="mb-2 text-muted">
                  {manager.type === "company" ? "Company" : "Individual"} · {manager.location || "Location not set"}
                  {manager.averageRating ? ` · ★ ${manager.averageRating} (${manager.reviewCount} reviews)` : ""}
                </Card.Subtitle>
                <p>{manager.bio || "Professional event management services."}</p>
                {(manager.services || []).length > 0 && <p><strong>Services:</strong> {manager.services.join(", ")}</p>}
                <p><strong>Event Types:</strong>{" "}{(manager.eventTypes || []).map((et) => <Badge key={et} bg="primary" className="me-1">{et}</Badge>)}</p>
                <div className="d-flex gap-2 flex-wrap">
                  <Button as={Link} to={`/managers/${manager._id}`} variant="outline-primary">View Profile</Button>
                  <Button variant="success" onClick={() => openHire(manager)}>Hire</Button>
                  <Button variant="outline-dark" onClick={() => openChat(manager)}>Chat</Button>
                  <ContactButtons phone={manager.phone} />
                </div>
              </Card.Body></Card>
            </Col>
          ))}</Row>
        )}

      <Modal show={!!selected} onHide={() => setSelected(null)}>
        <Modal.Header closeButton><Modal.Title>Hire {selected?.name}</Modal.Title></Modal.Header>
        <Form onSubmit={submitHire}>
          <Modal.Body>
            <Form.Group className="mb-3"><Form.Label>Event type *</Form.Label>
              <Form.Select required value={form.eventType} onChange={(e) => setForm({ ...form, eventType: e.target.value })}>
                <option value="">Select event type</option>{EVENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </Form.Select></Form.Group>
            <Form.Group className="mb-3"><Form.Label>Event date *</Form.Label>
              <Form.Control type="date" required value={form.eventDate} onChange={(e) => setForm({ ...form, eventDate: e.target.value })} /></Form.Group>
            <Form.Group className="mb-3"><Form.Label>Location *</Form.Label>
              <Form.Control required value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></Form.Group>
            <Form.Group className="mb-3"><Form.Label>Budget (₹)</Form.Label>
              <Form.Control type="number" min="0" value={form.budget} onChange={(e) => setForm({ ...form, budget: e.target.value })} /></Form.Group>
            <Form.Group><Form.Label>Details</Form.Label>
              <Form.Control as="textarea" rows={3} value={form.details} onChange={(e) => setForm({ ...form, details: e.target.value })} placeholder="Guests, venue, what you need..." /></Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setSelected(null)}>Cancel</Button>
            <Button type="submit" variant="success" disabled={sending}>{sending ? "Sending..." : "Send hire request"}</Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </Container>
  );
};
export default HirePage;
