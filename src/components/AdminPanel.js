import React, { useEffect, useState, useCallback } from "react";
import { Container, Row, Col, Card, Tabs, Tab, Table, Badge, Button, Form, Spinner, Alert } from "react-bootstrap";
import { useNavigate } from "react-router-dom";
import api, { errorMessage, clearAuth, usePageTitle } from "../api";

const statusVariant = { pending: "warning", accepted: "success", declined: "danger", completed: "primary", cancelled: "secondary", approved: "success", rejected: "danger", suspended: "dark" };
const BadgeFor = ({ value }) => <Badge bg={statusVariant[value] || "secondary"} className="text-capitalize">{value}</Badge>;

const AdminPanel = () => {
  const navigate = useNavigate();
  const [tab, setTab] = useState("overview");
  usePageTitle("Admin Panel");
  const [stats, setStats] = useState(null);
  const [managers, setManagers] = useState([]);
  const [users, setUsers] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [works, setWorks] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [contactShares, setContactShares] = useState([]);
  const [search, setSearch] = useState("");
  const [bookingStatus, setBookingStatus] = useState("");
  const [managerStatus, setManagerStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [acting, setActing] = useState(false);

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const [s, m, u, b, w, r, cs] = await Promise.all([
        api.get("/admin/stats"),
        api.get("/admin/managers", { params: { search: search || undefined, status: managerStatus || undefined } }),
        api.get("/admin/users", { params: { search: search || undefined } }),
        api.get("/admin/bookings", { params: { search: search || undefined, status: bookingStatus || undefined } }),
        api.get("/admin/works", { params: { search: search || undefined } }),
        api.get("/admin/reviews"),
        api.get("/admin/contact-shares"),
      ]);
      setStats(s.data); setManagers(m.data); setUsers(u.data); setBookings(b.data); setWorks(w.data); setReviews(r.data); setContactShares(Array.isArray(cs.data) ? cs.data : []);
    } catch (err) { setError(errorMessage(err, "Failed to load admin data. Are you logged in as admin?")); }
    finally { setLoading(false); }
  }, [search, bookingStatus, managerStatus]);

  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);

  const act = async (fn, success) => {
    if (acting) return;
    setActing(true); setError("");
    try { await fn(); setMessage(success); await load(); }
    catch (err) { setError(errorMessage(err)); }
    finally { setActing(false); }
  };

  if (loading && !stats) return <Container className="py-5 text-center"><Spinner animation="border" /></Container>;
  const cards = stats ? [
    ["Total users", stats.users], ["Clients", stats.clients], ["Event managers", stats.managers],
    ["Pending managers", stats.pendingManagers], ["Approved managers", stats.approvedManagers],
    ["Bookings / leads", stats.bookings], ["Pending bookings", stats.bookingsByStatus.pending],
    ["Portfolio works", stats.works], ["Pending works", stats.pendingWorks], ["Reviews", stats.reviews], ["Contact shares", stats.contactShares ?? contactShares.length],
  ] : [];

  return (
    <Container className="py-5">
      <div className="d-flex justify-content-between align-items-start">
        <div>
          <h2 className="fw-bold">Admin Panel</h2>
          <p className="text-muted">Approve event managers, monitor bookings/leads, and moderate Evana.</p>
        </div>
        <Button variant="outline-danger" onClick={() => { clearAuth({ userLogout: true }); navigate("/login"); }}>Logout</Button>
      </div>
      {message && <Alert variant="success" dismissible onClose={() => setMessage("")}>{message}</Alert>}
      {error && <Alert variant="danger">{error}</Alert>}
      <Row className="g-3 mb-4">
        <Col md={6}><Form.Control aria-label="Search admin data" placeholder="Search users, managers, bookings, works..." value={search} onChange={(e) => setSearch(e.target.value)} /></Col>
        <Col md={3}><Form.Select aria-label="Manager status filter" value={managerStatus} onChange={(e) => setManagerStatus(e.target.value)}>
          <option value="">All manager statuses</option>{["pending", "approved", "rejected", "suspended"].map((s) => <option key={s} value={s}>{s}</option>)}
        </Form.Select></Col>
        <Col md={3}><Form.Select aria-label="Booking status filter" value={bookingStatus} onChange={(e) => setBookingStatus(e.target.value)}>
          <option value="">All booking statuses</option>{["pending", "accepted", "declined", "completed", "cancelled"].map((s) => <option key={s} value={s}>{s}</option>)}
        </Form.Select></Col>
      </Row>

      <Tabs activeKey={tab} onSelect={setTab} className="mb-4" fill>
        <Tab eventKey="overview" title="Overview">
          <Row className="g-3">{cards.map(([label, value]) => (
            <Col md={3} sm={6} key={label}><Card className="border-0 shadow-sm text-center h-100"><Card.Body>
              <h3 className="fw-bold mb-0">{value}</h3><p className="text-muted mb-0">{label}</p>
            </Card.Body></Card></Col>))}
          </Row>
          {stats && <Row className="g-3 mt-2">
            <Col md={4}><Card className="border-0 shadow-sm h-100"><Card.Body><h5>Bookings by status</h5>
              {Object.entries(stats.bookingsByStatus).map(([k, v]) => <div key={k} className="d-flex justify-content-between"><span className="text-capitalize">{k}</span><strong>{v}</strong></div>)}
            </Card.Body></Card></Col>
            <Col md={4}><Card className="border-0 shadow-sm h-100"><Card.Body><h5>Recent bookings</h5>
              {stats.recentActivity.bookings.length === 0 ? <p className="text-muted">None yet.</p> : stats.recentActivity.bookings.map((b) => (
                <div key={b.id} className="d-flex justify-content-between mb-1"><span>{b.eventType} · {b.clientName}</span><BadgeFor value={b.status} /></div>))}
            </Card.Body></Card></Col>
            <Col md={4}><Card className="border-0 shadow-sm h-100"><Card.Body><h5>Recent managers</h5>
              {stats.recentActivity.managers.length === 0 ? <p className="text-muted">None yet.</p> : stats.recentActivity.managers.map((m) => (
                <div key={m.id} className="d-flex justify-content-between mb-1"><span>{m.name}</span><BadgeFor value={m.status} /></div>))}
            </Card.Body></Card></Col>
          </Row>}
          <Card className="border-0 shadow-sm mt-4"><Card.Body>
            <h5>Demo data</h5>
            <p className="text-muted">Seed 5 demo clients and 6 approved demo organizers, or remove them later. Reset deletes every non-admin user and all bookings, works and reviews first.</p>
            <Button variant="outline-primary" className="me-2" disabled={acting} onClick={() => act(() => api.post("/admin/demo-data", { action: "seed" }), "Demo clients and organizers added.")}>Add demo data</Button>
            <Button variant="outline-danger" className="me-2" disabled={acting} onClick={() => window.confirm("Delete only the demo accounts and their data?") && act(() => api.post("/admin/demo-data", { action: "clear" }), "Demo data removed.")}>Remove demo data</Button>
            <Button variant="danger" disabled={acting} onClick={() => window.confirm("This deletes ALL non-admin users, bookings, works and reviews, then adds demo data. Continue?") && act(() => api.post("/admin/demo-data", { action: "reset", confirm: "DELETE" }), "All non-admin data deleted and demo data added.")}>Reset all data + demo</Button>
          </Card.Body></Card>
        </Tab>

        <Tab eventKey="managers" title={`Managers${stats?.pendingManagers ? ` (${stats.pendingManagers} pending)` : ""}`}>
          {managers.length === 0 ? <p className="text-muted py-4">No event managers found.</p> : (
            <Table responsive hover><thead><tr><th>Manager</th><th>Location</th><th>Event types</th><th>Rating</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>{managers.map((m) => (
                <tr key={m._id}>
                  <td><strong>{m.name}</strong><div className="text-muted small">{m.email} · {m.type}</div></td>
                  <td>{m.location || "—"}</td>
                  <td>{(m.eventTypes || []).join(", ") || "—"}</td>
                  <td>{m.averageRating ? `★ ${m.averageRating} (${m.reviewCount})` : "—"}</td>
                  <td><BadgeFor value={m.status} /></td>
                  <td className="text-nowrap">
                    {m.status !== "approved" && <Button size="sm" variant="success" className="me-1" onClick={() => act(() => api.patch(`/admin/managers/${m._id}/approval`, { action: "approve" }), "Manager approved and now visible to clients.")}>Approve</Button>}
                    {m.status === "pending" && <Button size="sm" variant="outline-danger" className="me-1" onClick={() => act(() => api.patch(`/admin/managers/${m._id}/approval`, { action: "reject" }), "Manager rejected.")}>Reject</Button>}
                    {m.status === "approved" && <Button size="sm" variant="outline-dark" onClick={() => act(() => api.patch(`/admin/managers/${m._id}/approval`, { action: "suspend" }), "Manager suspended and hidden from clients.")}>Suspend</Button>}
                  </td>
                </tr>))}</tbody></Table>)}
        </Tab>

        <Tab eventKey="users" title="Users">
          {users.length === 0 ? <p className="text-muted py-4">No users found.</p> : (
            <Table responsive hover><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Active</th><th>Joined</th><th>Actions</th></tr></thead>
              <tbody>{users.map((u) => (
                <tr key={u.id}><td>{u.name}</td><td>{u.email}</td><td className="text-capitalize">{String(u.role).replace("_", " ")}</td>
                  <td>{u.isActive === false ? <Badge bg="danger">Disabled</Badge> : <Badge bg="success">Active</Badge>}</td>
                  <td>{u.createdAt ? new Date(u.createdAt).toLocaleDateString() : "—"}</td>
                  <td>{u.role !== "admin" && (u.isActive === false
                    ? <Button size="sm" variant="outline-success" onClick={() => act(() => api.patch(`/admin/users/${u.id}/active`, { isActive: true }), "User enabled.")}>Enable</Button>
                    : <Button size="sm" variant="outline-danger" onClick={() => act(() => api.patch(`/admin/users/${u.id}/active`, { isActive: false }), "User disabled.")}>Disable</Button>)}</td>
                </tr>))}</tbody></Table>)}
        </Tab>

        <Tab eventKey="bookings" title="Bookings / Leads">
          {bookings.length === 0 ? <p className="text-muted py-4">No bookings/leads found.</p> : (
            <Table responsive hover><thead><tr><th>Client</th><th>Manager</th><th>Event</th><th>Date</th><th>Location</th><th>Budget</th><th>Status</th></tr></thead>
              <tbody>{bookings.map((b) => (
                <tr key={b._id}>
                  <td>{b.clientName}<div className="text-muted small">{b.clientEmail}</div></td>
                  <td>{b.managerName}<div className="text-muted small">{b.managerEmail}</div></td>
                  <td>{b.eventType}{b.details && <div className="small text-muted">{b.details}</div>}</td>
                  <td>{new Date(b.eventDate).toLocaleDateString()}</td><td>{b.location}</td>
                  <td>{b.budget ? `₹${Number(b.budget).toLocaleString("en-IN")}` : "—"}</td>
                  <td><BadgeFor value={b.status} /></td>
                </tr>))}</tbody></Table>)}
        </Tab>

        <Tab eventKey="works" title={`Works${stats?.pendingWorks ? ` (${stats.pendingWorks} pending)` : ""}`}>
          {works.length === 0 ? <p className="text-muted py-4">No portfolio works found.</p> : (
            <Table responsive hover><thead><tr><th>Title</th><th>Manager</th><th>Category</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>{works.map((w) => (
                <tr key={w._id}><td>{w.title}<div className="text-muted small">{(w.description || "").slice(0, 80)}</div></td>
                  <td>{w.userId?.name || ""}<div className="text-muted small">{w.userId?.email || ""}</div></td>
                  <td className="text-capitalize">{w.category}</td><td><BadgeFor value={w.status} /></td>
                  <td className="text-nowrap">
                    {w.status !== "approved" && <Button size="sm" variant="success" className="me-1" onClick={() => act(() => api.patch(`/admin/works/${w._id}/status`, { status: "approved" }), "Work approved.")}>Approve</Button>}
                    {w.status === "pending" && <Button size="sm" variant="outline-warning" className="me-1" onClick={() => act(() => api.patch(`/admin/works/${w._id}/status`, { status: "rejected" }), "Work rejected.")}>Reject</Button>}
                    <Button size="sm" variant="outline-danger" onClick={() => window.confirm("Delete this work?") && act(() => api.delete(`/admin/works/${w._id}`), "Work deleted.")}>Delete</Button>
                  </td></tr>))}</tbody></Table>)}
        </Tab>

        <Tab eventKey="contact-shares" title={`Contact Shares${contactShares.length ? ` (${contactShares.length})` : ""}`}>
          <p className="text-muted">Every contact card shared in chat, so you can see which accounts exchanged contact details.</p>
          {contactShares.length === 0 ? <p className="text-muted py-4">No contact details have been shared in chat yet.</p> : (
            <Table responsive hover><thead><tr><th>When</th><th>Shared by</th><th>Shared with</th><th>Contact card</th></tr></thead>
              <tbody>{contactShares.map((c) => (
                <tr key={c.id}>
                  <td className="text-nowrap">{new Date(c.createdAt).toLocaleString()}</td>
                  <td><strong>{c.sender?.name || "—"}</strong><div className="text-muted small">{c.sender?.email} · {String(c.sender?.role || "").replace("_", " ")}</div></td>
                  <td><strong>{c.receiver?.name || "—"}</strong><div className="text-muted small">{c.receiver?.email} · {String(c.receiver?.role || "").replace("_", " ")}</div></td>
                  <td>{c.contact?.name}<div className="small">{c.contact?.phone}</div><div className="small text-muted">{c.contact?.email}</div></td>
                </tr>))}</tbody></Table>)}
        </Tab>

        <Tab eventKey="reviews" title="Reviews">
          {reviews.length === 0 ? <p className="text-muted py-4">No reviews yet.</p> : (
            <Table responsive hover><thead><tr><th>Client</th><th>Manager</th><th>Rating</th><th>Comment</th><th>Actions</th></tr></thead>
              <tbody>{reviews.map((r) => (
                <tr key={r._id}><td>{r.clientName}</td><td>{r.managerName}</td><td>{"★".repeat(r.rating)}</td><td>{r.comment}</td>
                  <td><Button size="sm" variant="outline-danger" onClick={() => window.confirm("Delete this review?") && act(() => api.delete(`/admin/reviews/${r._id}`), "Review deleted.")}>Delete</Button></td></tr>))}</tbody></Table>)}
        </Tab>
      </Tabs>
    </Container>
  );
};
export default AdminPanel;
