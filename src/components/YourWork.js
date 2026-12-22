import React, { useEffect, useState, useCallback } from "react";
import { Container, Row, Col, Card, Badge, Spinner, Alert, Button } from "react-bootstrap";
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
        <div className="text-center py-5 bg-light rounded shadow-sm">
          <h4>No Works Found</h4><p className="text-muted">Add your first portfolio work to showcase it to clients.</p>
          {onAdd && <Button variant="primary" onClick={onAdd}>Add New Work</Button>}
        </div>
      ) : (
        <Row>{works.map((work) => (
          <Col key={work._id} lg={4} md={6} className="mb-4">
            <Card className="h-100 shadow-sm">
              {(work.images || [])[0]
                ? <Card.Img variant="top" src={work.images[0]} alt={work.title} style={{ height: "200px", objectFit: "cover" }} />
                : <div className="d-flex justify-content-center align-items-center bg-light text-muted" style={{ height: "150px" }}>No image available</div>}
              <Card.Body>
                <div className="d-flex gap-2 mb-2">
                  <Badge bg="info" className="text-capitalize">{work.category}</Badge>
                  <Badge bg={statusColor[work.status] || "secondary"} className="text-capitalize">{work.status}</Badge>
                </div>
                <Card.Title>{work.title}</Card.Title>
                <Card.Text>{(work.description || "").slice(0, 120)}</Card.Text>
                {(work.tags || []).map((t) => <Badge key={t} bg="secondary" className="me-1">{t}</Badge>)}
              </Card.Body>
              <Card.Footer className="bg-white d-flex gap-2">
                {onEdit && <Button variant="outline-primary" size="sm" onClick={() => onEdit(work)}>Edit</Button>}
                <Button variant="outline-danger" size="sm" onClick={() => remove(work._id)}>Delete</Button>
              </Card.Footer>
            </Card>
          </Col>
        ))}</Row>
      )}
    </Container>
  );
};
export default YourWork;
