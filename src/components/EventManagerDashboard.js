import React, { useState, useEffect, useCallback } from "react";
import { Container, Row, Col, Form, Button, Alert, Badge, Tabs, Tab, Spinner, Table, ProgressBar } from "react-bootstrap";
import { motion } from "framer-motion";
import YourWork from "./YourWork";
import { useNavigate } from "react-router-dom";
import api, { EVENT_TYPES, CITIES, errorMessage, startChat } from "../api";

const statusVariant = { pending: "warning", accepted: "success", declined: "danger", completed: "primary", cancelled: "secondary" };
const emptyWork = { category: "", title: "", description: "", images: "", tags: "" };

const EventManagerDashboard = () => {
  const [activeTab, setActiveTab] = useState("requests");
  const [requests, setRequests] = useState([]);
  const [profile, setProfile] = useState(null);
  const [stats, setStats] = useState({ totalWorks: 0, approvedWorks: 0, pendingWorks: 0 });
  const [newWork, setNewWork] = useState(emptyWork);
  const [editingId, setEditingId] = useState(null);
  const [message, setMessage] = useState({ text: "", type: "" });
  const [loading, setLoading] = useState(true);
  const [refreshWorks, setRefreshWorks] = useState(0);
  const username = localStorage.getItem("username") || "Event Manager";
  const navigate = useNavigate();
  const openChat = async (r) => {
    const clientId = r.clientId?._id || r.clientId;
    try { navigate(`/chat/${await startChat({ clientId })}`); }
    catch (err) { setMessage({ text: errorMessage(err, "Could not start chat"), type: "danger" }); }
  };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [reqRes, worksRes, profileRes] = await Promise.allSettled([
        api.get("/bookings/incoming"), api.get("/eventworks"), api.get("/event-manager/me"),
      ]);
      if (reqRes.status === "fulfilled") setRequests(Array.isArray(reqRes.value.data) ? reqRes.value.data : []);
      if (worksRes.status === "fulfilled") {
        const works = worksRes.value.data || [];
        setStats({ totalWorks: works.length, approvedWorks: works.filter((w) => w.status === "approved").length, pendingWorks: works.filter((w) => w.status === "pending").length });
      }
      if (profileRes.status === "fulfilled") setProfile(profileRes.value.data);
      const failed = [reqRes, worksRes, profileRes].find((r) => r.status === "rejected");
      if (failed) setMessage({ text: errorMessage(failed.reason, "Some dashboard data could not be loaded."), type: "warning" });
    } finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load, refreshWorks]);

  const actOnRequest = async (id, status) => {
    if (status === "declined" && !window.confirm("Decline this hire request? The client will be notified.")) return;
    if (status === "completed" && !window.confirm("Mark this booking completed? The client can then review you.")) return;
    try { await api.patch(`/bookings/${id}/status`, { status }); setMessage({ text: `Booking ${status}.`, type: "success" }); load(); }
    catch (err) { setMessage({ text: errorMessage(err), type: "danger" }); }
  };

  const submitWork = async (e) => {
    e.preventDefault();
    const payload = { ...newWork, images: newWork.images.split(",").map((s) => s.trim()).filter(Boolean), tags: newWork.tags.split(",").map((s) => s.trim()).filter(Boolean) };
    try {
      if (editingId) await api.put(`/eventworks/${editingId}`, payload);
      else await api.post("/eventworks", payload);
      setMessage({ text: "Work saved. It will appear publicly after admin approval.", type: "success" });
      setNewWork(emptyWork); setEditingId(null); setRefreshWorks((v) => v + 1); setActiveTab("portfolio");
    } catch (err) { setMessage({ text: errorMessage(err, "Failed to save work"), type: "danger" }); }
  };

  const startEdit = (work) => {
    setEditingId(work._id);
    setNewWork({ category: work.category, title: work.title, description: work.description || "", images: (work.images || []).join(", "), tags: (work.tags || []).join(", ") });
    setActiveTab("add-work");
  };

  const saveProfile = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...profile, services: Array.isArray(profile.services) ? profile.services : String(profile.services || "").split(",").map((s) => s.trim()).filter(Boolean) };
      const res = await api.put("/event-manager/me", payload);
      setProfile(res.data.data); setMessage({ text: "Profile updated.", type: "success" });
    } catch (err) { setMessage({ text: errorMessage(err), type: "danger" }); }
  };

  const pending = requests.filter((r) => r.status === "pending").length;
  const StatCard = ({ title, value, icon, color }) => (
    <motion.div whileHover={{ y: -4 }} className="h-100"><div className="ev-card"><div className="ev-card-body" style={{ flexDirection: "row", alignItems: "center", gap: 16 }}>
      <div className={`rounded-circle bg-${color} bg-opacity-10 d-flex align-items-center justify-content-center`} style={{ width: 56, height: 56, flex: "0 0 auto" }}><i className={`bi ${icon} fs-3 text-${color}`}></i></div>
      <div><p className="ev-stat-value" style={{ fontSize: "1.6rem" }}>{value}</p><p className="ev-stat-label">{title}</p></div>
    </div></div></motion.div>
  );

  if (loading) return <Container className="py-5 text-center"><Spinner animation="border" /></Container>;
  return (
    <Container className="py-4">
      <Row className="align-items-center mb-4">
        <Col><h1 className="display-5 fw-bold">Welcome, {username}</h1>
          <p className="text-muted lead">Manage hire requests, your profile and your portfolio.</p></Col>
        <Col xs="auto">
          <Badge bg={profile?.approved ? "success" : "warning"} pill className="px-3 py-2">
            {profile?.approved ? "Approved profile" : `Profile ${profile?.status || "pending"} — awaiting admin approval`}
          </Badge>
        </Col>
      </Row>
      {message.text && <Alert variant={message.type} dismissible onClose={() => setMessage({ text: "", type: "" })}>{message.text}</Alert>}
      <Row className="g-4 mb-4">
        <Col md={3}><StatCard title="Pending requests" value={pending} icon="bi-inbox" color="warning" /></Col>
        <Col md={3}><StatCard title="Total requests" value={requests.length} icon="bi-calendar-check" color="primary" /></Col>
        <Col md={3}><StatCard title="Portfolio works" value={stats.totalWorks} icon="bi-collection" color="info" /></Col>
        <Col md={3}><StatCard title="Approved works" value={stats.approvedWorks} icon="bi-check-circle" color="success" /></Col>
      </Row>

      <Tabs activeKey={activeTab} onSelect={setActiveTab} className="mb-4" fill>
        <Tab eventKey="requests" title={`Hire Requests${pending ? ` (${pending})` : ""}`}>
          {requests.length === 0 ? <p className="text-muted py-4">No hire requests yet. Approved profiles appear in client search.</p> : (
            <Table responsive hover><thead><tr><th>Client</th><th>Event</th><th>Date</th><th>Location</th><th>Budget</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>{requests.map((r) => (
                <tr key={r._id}>
                  <td>{r.clientName}<div className="text-muted small">{r.clientEmail}</div>{r.details && <div className="small">{r.details}</div>}</td>
                  <td>{r.eventType}</td><td>{new Date(r.eventDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</td><td>{r.location}</td>
                  <td>{r.budget ? `₹${Number(r.budget).toLocaleString("en-IN")}` : "—"}</td>
                  <td><Badge bg={statusVariant[r.status]} className="text-capitalize">{r.status}</Badge></td>
                  <td className="text-nowrap">
                    {r.status === "pending" && <>
                      <Button size="sm" variant="success" className="me-1" onClick={() => actOnRequest(r._id, "accepted")}>Accept</Button>
                      <Button size="sm" variant="outline-danger" onClick={() => actOnRequest(r._id, "declined")}>Decline</Button></>}
                    {r.status === "accepted" && (new Date(r.eventDate) <= new Date()
                      ? <Button size="sm" variant="primary" className="me-1" onClick={() => actOnRequest(r._id, "completed")}>Mark completed</Button>
                      : <span className="text-muted small me-1">Completes on event date</span>)}
                    <Button size="sm" variant="outline-dark" onClick={() => openChat(r)}>Chat</Button>
                  </td>
                </tr>))}</tbody></Table>
          )}
        </Tab>
        <Tab eventKey="portfolio" title="Your Portfolio">
          <YourWork refreshKey={refreshWorks} onEdit={startEdit} onAdd={() => setActiveTab("add-work")} />
        </Tab>
        <Tab eventKey="add-work" title={editingId ? "Edit Work" : "Add New Work"}>
          <div className="ev-card"><div className="ev-card-body" style={{ padding: 28 }}>
            <h4 className="mb-4">{editingId ? "Edit portfolio work" : "Add new work to your portfolio"}</h4>
            <Form onSubmit={submitWork}>
              <Row>
                <Col md={6}><Form.Group className="mb-3"><Form.Label>Category *</Form.Label>
                  <Form.Select required value={newWork.category} onChange={(e) => setNewWork({ ...newWork, category: e.target.value })}>
                    <option value="">Select category</option>
                    {["photography", "catering", "decoration", "entertainment", "venue", "other"].map((c) => <option key={c} value={c} className="text-capitalize">{c}</option>)}
                  </Form.Select></Form.Group></Col>
                <Col md={6}><Form.Group className="mb-3"><Form.Label>Title *</Form.Label>
                  <Form.Control required value={newWork.title} onChange={(e) => setNewWork({ ...newWork, title: e.target.value })} /></Form.Group></Col>
              </Row>
              <Form.Group className="mb-3"><Form.Label>Description</Form.Label>
                <Form.Control as="textarea" rows={4} value={newWork.description} onChange={(e) => setNewWork({ ...newWork, description: e.target.value })} /></Form.Group>
              <Row>
                <Col md={6}><Form.Group className="mb-3"><Form.Label>Images (comma-separated URLs)</Form.Label>
                  <Form.Control value={newWork.images} onChange={(e) => setNewWork({ ...newWork, images: e.target.value })} /></Form.Group></Col>
                <Col md={6}><Form.Group className="mb-3"><Form.Label>Tags (comma-separated)</Form.Label>
                  <Form.Control value={newWork.tags} onChange={(e) => setNewWork({ ...newWork, tags: e.target.value })} /></Form.Group></Col>
              </Row>
              <div className="d-flex justify-content-end gap-2">
                {editingId && <Button variant="outline-secondary" onClick={() => { setEditingId(null); setNewWork(emptyWork); }}>Cancel edit</Button>}
                <Button type="submit" variant="primary">{editingId ? "Save changes" : "Add to portfolio"}</Button>
              </div>
            </Form>
          </div></div>
        </Tab>
        <Tab eventKey="profile" title="My Profile">
          {!profile ? <p className="text-muted py-4">No manager profile found.</p> : (
            <div className="ev-card"><div className="ev-card-body" style={{ padding: 28 }}>
              {(() => {
                const checks = [
                  ["Bio", !!profile.bio], ["Experience", !!profile.experience],
                  ["Location", !!profile.location], ["Phone (shown masked to clients)", !!profile.phone],
                  ["Services", (Array.isArray(profile.services) ? profile.services.length : profile.services) > 0],
                  ["Event types", (profile.eventTypes || []).length > 0],
                  ["Website", !!profile.website], ["Portfolio work", stats.totalWorks > 0],
                ];
                const done = checks.filter(([, ok]) => ok).length;
                const pct = Math.round((done / checks.length) * 100);
                const missing = checks.filter(([, ok]) => !ok).map(([label]) => label);
                return (
                  <div className="mb-4">
                    <div className="d-flex justify-content-between"><strong>Profile completeness</strong><span>{pct}%</span></div>
                    <ProgressBar now={pct} variant={pct === 100 ? "success" : "primary"} className="my-2" />
                    {missing.length > 0
                      ? <p className="text-muted small mb-0">Add {missing.join(", ")} to look more trustworthy to clients.</p>
                      : <p className="text-success small mb-0">Your profile is complete.</p>}
                  </div>
                );
              })()}
              <Form onSubmit={saveProfile}>
                <Row>
                  <Col md={6}><Form.Group className="mb-3"><Form.Label>Location (city) *</Form.Label>
                    <Form.Select required value={profile.location || ""} onChange={(e) => setProfile({ ...profile, location: e.target.value })}>
                      <option value="">Select your city</option>
                      {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
                      {profile.location && !CITIES.includes(profile.location) && <option value={profile.location}>{profile.location}</option>}
                    </Form.Select></Form.Group></Col>
                  <Col md={6}><Form.Group className="mb-3"><Form.Label>Experience</Form.Label>
                    <Form.Control value={profile.experience || ""} onChange={(e) => setProfile({ ...profile, experience: e.target.value })} /></Form.Group></Col>
                </Row>
                <Form.Group className="mb-3"><Form.Label>Bio</Form.Label>
                  <Form.Control as="textarea" rows={3} value={profile.bio || ""} onChange={(e) => setProfile({ ...profile, bio: e.target.value })} /></Form.Group>
                <Row>
                  <Col md={6}><Form.Group className="mb-3"><Form.Label>Phone</Form.Label>
                    <Form.Control type="tel" value={profile.phone || ""} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} /></Form.Group></Col>
                  <Col md={6}><Form.Group className="mb-3"><Form.Label>Website</Form.Label>
                    <Form.Control type="url" placeholder="https://yourwebsite.com" value={profile.website || ""} onChange={(e) => setProfile({ ...profile, website: e.target.value })} /></Form.Group></Col>
                </Row>
                <Form.Group className="mb-3"><Form.Label>Services (comma-separated)</Form.Label>
                  <Form.Control value={Array.isArray(profile.services) ? profile.services.join(", ") : profile.services || ""}
                    onChange={(e) => setProfile({ ...profile, services: e.target.value })} /></Form.Group>
                <Form.Group className="mb-4"><Form.Label>Event types</Form.Label>
                  <div className="d-flex flex-wrap gap-2">{EVENT_TYPES.map((t) => {
                    const active = (profile.eventTypes || []).includes(t);
                    return <Button key={t} type="button" size="sm" variant={active ? "primary" : "outline-secondary"} aria-pressed={active}
                      onClick={() => setProfile({ ...profile, eventTypes: active ? profile.eventTypes.filter((x) => x !== t) : [...(profile.eventTypes || []), t] })}>{t}</Button>;
                  })}</div></Form.Group>
                <Button type="submit" variant="primary">Save profile</Button>
              </Form>
            </div></div>
          )}
        </Tab>
      </Tabs>
    </Container>
  );
};
export default EventManagerDashboard;
