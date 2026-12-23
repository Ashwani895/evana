import React, { useCallback, useEffect, useRef, useState } from "react";
import { Container, Row, Col, Card, Button, Form, Badge, Spinner, Alert, Modal, ListGroup } from "react-bootstrap";
import { Link, useNavigate, useParams } from "react-router-dom";
import api, { errorMessage } from "../api";

const ChatPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [conversations, setConversations] = useState([]);
  const [messages, setMessages] = useState([]);
  const [active, setActive] = useState(null);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const [contactForm, setContactForm] = useState({ name: "", email: "", phone: "" });
  const bottomRef = useRef(null);
  const myName = localStorage.getItem("username") || "";

  const loadConversations = useCallback(async () => {
    try {
      const res = await api.get("/chat/conversations");
      setConversations(Array.isArray(res.data) ? res.data : []);
    } catch (err) { setError(errorMessage(err, "Failed to load chats")); }
  }, []);

  const loadMessages = useCallback(async (conversationId) => {
    if (!conversationId) { setMessages([]); setActive(null); return; }
    try {
      const res = await api.get(`/chat/conversations/${conversationId}/messages`);
      setActive(res.data.conversation);
      setMessages(Array.isArray(res.data.messages) ? res.data.messages : []);
    } catch (err) { setError(errorMessage(err, "Failed to load messages")); }
  }, []);

  useEffect(() => {
    setLoading(true);
    Promise.all([loadConversations(), loadMessages(id)]).finally(() => setLoading(false));
  }, [id, loadConversations, loadMessages]);

  // Simple polling so new messages appear without a refresh.
  useEffect(() => {
    const t = setInterval(() => { if (!document.hidden) { loadConversations(); if (id) loadMessages(id); } }, 5000);
    return () => clearInterval(t);
  }, [id, loadConversations, loadMessages]);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages.length, id]);

  const send = async (e) => {
    e.preventDefault();
    if (!text.trim() || !id) return;
    setSending(true);
    try {
      await api.post(`/chat/conversations/${id}/messages`, { text: text.trim() });
      setText("");
      await Promise.all([loadMessages(id), loadConversations()]);
    } catch (err) { setError(errorMessage(err, "Could not send message")); }
    finally { setSending(false); }
  };

  const openShare = async () => {
    let name = myName; let email = localStorage.getItem("email") || ""; let phone = "";
    try {
      const me = await api.get("/auth/me");
      name = me.data.user?.name || me.data.name || name;
      email = me.data.user?.email || me.data.email || email;
    } catch { /* fall back to stored values */ }
    if (localStorage.getItem("role") === "event_manager") {
      try { const profile = await api.get("/event-manager/me"); phone = profile.data.phone || ""; } catch { /* optional */ }
    }
    setContactForm({ name, email, phone });
    setShowShare(true);
  };

  const shareContact = async (e) => {
    e.preventDefault();
    setSending(true);
    try {
      await api.post(`/chat/conversations/${id}/share-contact`, contactForm);
      setShowShare(false);
      await Promise.all([loadMessages(id), loadConversations()]);
    } catch (err) { setError(errorMessage(err, "Could not share contact")); }
    finally { setSending(false); }
  };

  const isMine = (m) => active && String(m.senderId) !== String(active.otherParty.id);

  if (loading) return <Container className="py-5 text-center"><Spinner animation="border" /></Container>;

  return (
    <Container className="py-4">
      <h2 className="fw-bold mb-3">Chat</h2>
      {error && <Alert variant="danger" dismissible onClose={() => setError("")}>{error}</Alert>}
      <Row className="g-3">
        <Col md={4}>
          <Card className="shadow-sm border-0">
            <Card.Header className="fw-bold bg-white">Conversations</Card.Header>
            {conversations.length === 0 ? (
              <Card.Body className="text-muted">
                No conversations yet. Find an organizer and tap <strong>Chat</strong> to start one.
                <div className="mt-3"><Link to="/hire" className="btn btn-primary btn-sm">Browse organizers</Link></div>
              </Card.Body>
            ) : (
              <ListGroup variant="flush">
                {conversations.map((c) => (
                  <ListGroup.Item key={c._id} action active={String(c._id) === String(id)}
                    onClick={() => navigate(`/chat/${c._id}`)}>
                    <div className="d-flex justify-content-between align-items-center">
                      <strong>{c.otherParty.name}</strong>
                      {c.unreadCount > 0 && <Badge bg="danger" pill>{c.unreadCount}</Badge>}
                    </div>
                    <div className="small text-muted text-truncate">
                      {c.otherParty.location ? `${c.otherParty.location} · ` : ""}{c.lastMessagePreview || "Say hello 👋"}
                    </div>
                  </ListGroup.Item>
                ))}
              </ListGroup>
            )}
          </Card>
        </Col>
        <Col md={8}>
          <Card className="shadow-sm border-0 d-flex flex-column" style={{ minHeight: "65vh" }}>
            {!id || !active ? (
              <Card.Body className="d-flex align-items-center justify-content-center text-muted text-center">
                <div>
                  <div style={{ fontSize: "2.5rem" }}>💬</div>
                  <p>Select a conversation{conversations.length === 0 ? " or start one from an organizer's profile" : ""} to chat here.</p>
                </div>
              </Card.Body>
            ) : (
              <>
                <Card.Header className="bg-white d-flex justify-content-between align-items-center">
                  <div>
                    <strong>{active.otherParty.name}</strong>
                    <span className="text-muted small">
                      {active.otherParty.role === "event_manager" ? " · Event organizer" : " · Client"}
                      {active.otherParty.location ? ` · ${active.otherParty.location}` : ""}
                    </span>
                  </div>
                  <Button size="sm" variant="outline-primary" onClick={openShare}>📇 Share my contact</Button>
                </Card.Header>
                <Card.Body style={{ overflowY: "auto", maxHeight: "55vh" }}>
                  {messages.length === 0 && <p className="text-muted text-center">No messages yet — say hello!</p>}
                  {messages.map((m) => (
                    <div key={m._id} className={`d-flex mb-2 ${isMine(m) ? "justify-content-end" : "justify-content-start"}`}>
                      {m.type === "contact" ? (
                        <Card className="border-primary" style={{ maxWidth: "75%", minWidth: "240px" }}>
                          <Card.Body className="py-2">
                            <div className="small text-muted mb-1">📇 Contact card{isMine(m) ? " (shared by you)" : ""}</div>
                            <div className="fw-bold">{m.contact?.name || "Contact"}</div>
                            {m.contact?.phone && <div><a href={`tel:${m.contact.phone}`}>{m.contact.phone}</a></div>}
                            {m.contact?.email && <div><a href={`mailto:${m.contact.email}`}>{m.contact.email}</a></div>}
                            <div className="small text-muted mt-1">{new Date(m.createdAt).toLocaleString()}</div>
                          </Card.Body>
                        </Card>
                      ) : (
                        <div className={`px-3 py-2 rounded ${isMine(m) ? "bg-primary text-white" : "bg-light"}`} style={{ maxWidth: "75%", overflowWrap: "anywhere" }}>
                          <div>{m.text}</div>
                          <div className={`small ${isMine(m) ? "text-white-50" : "text-muted"}`}>
                            {new Date(m.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                  <div ref={bottomRef} />
                </Card.Body>
                <Card.Footer className="bg-white">
                  <Form onSubmit={send} className="d-flex gap-2">
                    <Form.Control placeholder={`Message ${active.otherParty.name}...`} aria-label="Message" maxLength={2000} value={text}
                      onChange={(e) => setText(e.target.value)} />
                    <Button type="submit" variant="primary" disabled={sending || !text.trim()}>Send</Button>
                  </Form>
                </Card.Footer>
              </>
            )}
          </Card>
        </Col>
      </Row>

      <Modal show={showShare} onHide={() => setShowShare(false)}>
        <Modal.Header closeButton><Modal.Title>Share my contact</Modal.Title></Modal.Header>
        <Form onSubmit={shareContact}>
          <Modal.Body>
            <p className="text-muted">This contact card will be sent in the chat so you can continue the conversation directly.</p>
            <Form.Group className="mb-3"><Form.Label>Name</Form.Label>
              <Form.Control value={contactForm.name} onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })} /></Form.Group>
            <Form.Group className="mb-3"><Form.Label>Email</Form.Label>
              <Form.Control type="email" value={contactForm.email} onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })} /></Form.Group>
            <Form.Group><Form.Label>Phone</Form.Label>
              <Form.Control type="tel" placeholder="+91 ..." value={contactForm.phone}
                onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })} /></Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowShare(false)}>Cancel</Button>
            <Button type="submit" variant="primary" disabled={sending}>{sending ? "Sharing..." : "Share contact"}</Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </Container>
  );
};
export default ChatPage;
