import React from "react";
import { Container, Button } from "react-bootstrap";
import { Link } from "react-router-dom";
import { usePageTitle } from "../api";

const NotFound = () => {
  usePageTitle("Page Not Found");
  return (
    <Container className="py-5 text-center">
      <div style={{ fontSize: "3.5rem" }} aria-hidden="true">🧭</div>
      <h2 className="fw-bold mt-2">Page not found</h2>
      <p className="text-muted">The page you are looking for does not exist or may have moved.</p>
      <div className="d-flex gap-2 justify-content-center flex-wrap">
        <Button as={Link} to="/" variant="primary">Go home</Button>
        <Button as={Link} to="/hire" variant="outline-primary">Browse organizers</Button>
      </div>
    </Container>
  );
};
export default NotFound;
