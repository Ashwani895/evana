import React, { useState, useEffect, useCallback } from "react";
import { Container, Badge, Card, Row, Col, Button, Spinner, Alert } from "react-bootstrap";
import { Link } from "react-router-dom";
import api, { errorMessage } from "../api";

const iconFor = (type) => ({
  success: "bi-check-circle-fill text-success",
  warning: "bi-exclamation-triangle-fill text-warning",
  danger: "bi-x-circle-fill text-danger",
}[type] || "bi-info-circle-fill text-info");

const Notification = () => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try { const res = await api.get("/notifications"); setNotifications(res.data.notifications || []); }
    catch (err) { setError(errorMessage(err, "Failed to load notifications")); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const act = async (fn) => { try { await fn(); load(); } catch (err) { setError(errorMessage(err)); } };
  const unread = notifications.filter((n) => !n.read).length;

  if (loading) return <Container className="py-5 text-center"><Spinner animation="border" /></Container>;
  return (
    <Container className="py-4">
      <Row className="mb-4 align-items-center">
        <Col><h2 className="mb-1">Notifications {unread > 0 && <Badge bg="danger" className="ms-2 rounded-pill">{unread} new</Badge>}</h2>
          <p className="text-muted">{notifications.length ? `You have ${notifications.length} notification${notifications.length !== 1 ? "s" : ""}` : "You're all caught up!"}</p></Col>
        {notifications.length > 0 && <Col xs="auto" className="d-flex gap-2">
          <Button size="sm" variant="outline-primary" onClick={() => act(() => api.patch("/notifications/read-all"))}>Mark all read</Button>
          <Button size="sm" variant="outline-danger" onClick={() => window.confirm("Clear all notifications?") && act(() => api.delete("/notifications"))}>Clear all</Button>
        </Col>}
      </Row>
      {error && <Alert variant="danger">{error}</Alert>}
      {notifications.length === 0 ? (
        <div className="text-center py-5 bg-light rounded shadow-sm">
          <i className="bi bi-bell-slash" style={{ fontSize: "3rem", color: "#6c757d" }}></i>
          <h4 className="mt-3">No notifications</h4><p className="text-muted">Booking and profile updates will appear here.</p>
        </div>
      ) : notifications.map((n) => (
        <Card key={n._id} className={`mb-3 shadow-sm ${!n.read ? "border-start border-4 border-primary" : ""}`}>
          <Card.Body><Row><Col>
            <h5 className={!n.read ? "fw-bold" : ""}><i className={`bi ${iconFor(n.type)} me-2`}></i>{n.title}</h5>
            <p className="mb-1">{n.message}</p>
            <small className="text-muted">{new Date(n.createdAt).toLocaleString()}</small>
            {n.link && <div className="mt-2"><Link to={n.link} onClick={() => { if (!n.read) api.patch(`/notifications/${n._id}/read`).catch(() => {}); }}>View</Link></div>}
          </Col><Col xs="auto" className="d-flex align-items-start gap-2">
            {!n.read && <Button size="sm" variant="outline-secondary" onClick={() => act(() => api.patch(`/notifications/${n._id}/read`))}>Mark read</Button>}
            <Button size="sm" variant="outline-danger" aria-label="Delete notification" onClick={() => act(() => api.delete(`/notifications/${n._id}`))}><i className="bi bi-trash"></i></Button>
          </Col></Row></Card.Body>
        </Card>
      ))}
    </Container>
  );
};
export default Notification;
