import React, { useState, useEffect, useCallback } from "react";
import { Container, Row, Col, Button, Form, Spinner, Alert } from "react-bootstrap";
import { Link, useSearchParams, useNavigate } from "react-router-dom";
import api, { EVENT_TYPES, CITIES, errorMessage, getSelectedLocation, setSelectedLocation, startChat, usePageTitle } from "../api";
import OrganizerCard from "./OrganizerCard";
import HireModal from "./HireModal";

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
  const [searchInput, setSearchInput] = useState(searchParams.get("search") || "");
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
  useEffect(() => {
    const t = setTimeout(() => setFilters((f) => (f.search === searchInput ? f : { ...f, search: searchInput })), 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const paramLocation = searchParams.get("location");
  useEffect(() => {
    if (paramLocation !== null) setFilters((f) => (f.location === paramLocation ? f : { ...f, location: paramLocation }));
  }, [paramLocation]);

  const changeLocation = (city) => {
    setSelectedLocation(city);
    setFilters((f) => ({ ...f, location: city }));
  };

  const openChat = async (manager) => {
    if (!localStorage.getItem("token")) { navigate("/login?next=/hire"); return; }
    try { navigate(`/chat/${await startChat({ managerId: manager._id })}`); }
    catch (err) { setError(errorMessage(err, "Could not start chat")); }
  };

  const openHire = (manager) => setSelected(manager);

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
          <Col md={3}><Form.Select aria-label="Event type" value={filters.purpose} onChange={(e) => setFilters({ ...filters, purpose: e.target.value })}>
            <option value="">All event types</option>{EVENT_TYPES.map((p) => <option key={p} value={p}>{p}</option>)}
          </Form.Select></Col>
          <Col md={3}><Form.Select value={filters.location} onChange={(e) => changeLocation(e.target.value)} aria-label="Location">
            <option value="">All locations</option>{CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </Form.Select></Col>
          <Col md={4}><Form.Control placeholder="Search by name, service or keyword" aria-label="Search organizers" value={searchInput} onChange={(e) => setSearchInput(e.target.value)} /></Col>
          <Col md={2}><Button variant="outline-secondary" className="w-100" onClick={() => { setSelectedLocation(""); setSearchInput(""); setFilters({ purpose: "", location: "", search: "" }); }}>Clear filters</Button></Col>
        </Row>
      </Form>

      {loading ? <div className="text-center py-5"><Spinner animation="border" /></div>
        : managers.length === 0 ? (
          <div className="ev-card ev-empty"><div className="ev-card-body">
            <h5>No event managers found</h5>
            <p>{filters.location
              ? `No approved organizers in ${filters.location} yet. Try another city or view all locations.`
              : "Try a different event type or location, or register as an organizer."}</p>
            <div className="d-flex gap-2 flex-wrap justify-content-center mt-2">
              {filters.location && <Button className="ev-btn-ghost" onClick={() => changeLocation("")}>View all locations</Button>}
              <Link to="/register-organizer" className="btn ev-btn-primary">Register as an Organizer</Link>
            </div>
          </div></div>
        ) : (
          <Row className="g-4">{managers.map((manager) => (
            <Col lg={4} md={6} key={manager._id}>
              <OrganizerCard manager={manager} onHire={openHire} onChat={openChat} />
            </Col>
          ))}</Row>
        )}

      <HireModal manager={selected} initialEventType={filters.purpose} initialLocation={filters.location}
        onClose={() => setSelected(null)}
        onSent={() => setMessage("Hire request sent! Track it from your dashboard.")} />
    </Container>
  );
};
export default HirePage;
