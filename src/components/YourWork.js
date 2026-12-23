import React, { useEffect, useState, useCallback } from "react";
import { Container, Row, Col, Badge, Spinner, Alert, Button } from "react-bootstrap";
import api, { errorMessage } from "../api";

const statusColor = { approved: "success", pending: "warning", rejected: "danger" };

const YourWork = ({ refreshKey, onEdit, onAdd }) => {
  const [works, setWorks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchWorks = useCallback(async () => {
    setLoading(true);
    try { const res = await api.get("/eventworks"); setWorks(Array.isArray(res.data) ? res.data : []); }
    catch (err) { setError(errorMessage(err, "Failed to fetch works")); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { fetchWorks(); }, [fetchWorks, refreshKey]);

  const remove = async (id) => {
    if (!window.confirm("Delete this portfolio work?")) return;
    try { await api.delete(`/eventworks/${id}`); fetchWorks(); }
    catch (err) { setError(errorMessage(err)); }
  };

  if (loading) return <Container className="py-4 text-center"><Spinner animation="border" /></Container>;
  return (
    <Container className="py-4">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div><h2 className="mb-1">Your Works</h2>
          <p className="text-muted">{works.length === 0 ? "You haven't posted any works yet" : `Showing ${works.length} work${works.length !== 1 ? "s" : ""}`}</p></div>
        <Button variant="outline-primary" onClick={fetchWorks}>Refresh</Button>
      </div>
      {error && <Alert variant="danger">{error}</Alert>}
      {works.length === 0 ? (
        <div className="ev-card ev-empty"><div className="ev-card-body">
          <h4>No Works Found</h4><p className="text-muted">Add your first portfolio work to showcase it to clients.</p>
          {onAdd && <Button className="ev-btn-primary mt-2" onClick={onAdd}>Add New Work</Button>}
        </div></div>
      ) : (
        <Row className="g-4">{works.map((work) => (
          <Col key={work._id} lg={4} md={6}>
            <article className="ev-card ev-card--hover">
              {(work.images || [])[0]
                ? <img className="ev-work-img" src={work.images[0]} alt={work.title} loading="lazy" />
                : <div className="ev-work-noimg"><i className="bi bi-image me-2"></i>No image available</div>}
              <div className="ev-card-body">
                <div className="d-flex gap-2 flex-wrap">
                  <span className="ev-chip ev-chip--accent text-capitalize">{work.category}</span>
                  <Badge bg={statusColor[work.status] || "secondary"} pill className="text-capitalize px-3">{work.status}</Badge>
                </div>
                <h3 className="ev-work-title">{work.title}</h3>
                <p className="ev-work-desc">{(work.description || "").slice(0, 120)}</p>
                {(work.tags || []).length > 0 && <div className="ev-chips">{work.tags.map((t) => <span key={t} className="ev-chip">{t}</span>)}</div>}
              </div>
              <div className="ev-card-footer">
                <div className="ev-actions">
                  {onEdit && <Button className="ev-btn-ghost" onClick={() => onEdit(work)}>Edit</Button>}
                  <Button variant="outline-danger" onClick={() => remove(work._id)}>Delete</Button>
                </div>
              </div>
            </article>
          </Col>
        ))}</Row>
      )}
    </Container>
  );
};
export default YourWork;
