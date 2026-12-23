import React from "react";
import { Container, Button, Alert } from "react-bootstrap";

// Catches render errors anywhere in the app and shows a friendly fallback
// instead of a blank page.
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() { return { hasError: true }; }
  componentDidCatch(error, info) {
    console.error("Evana UI error:", error, info?.componentStack);
  }
  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <Container className="py-5 text-center">
        <Alert variant="warning" className="d-inline-block text-start">
          <h4>Something went wrong</h4>
          <p className="mb-3">Sorry, this page ran into a problem. Reloading usually fixes it.</p>
          <Button variant="primary" className="me-2" onClick={() => window.location.reload()}>Reload page</Button>
          <Button variant="outline-secondary" onClick={() => { window.location.href = "/"; }}>Go to home</Button>
        </Alert>
      </Container>
    );
  }
}
export default ErrorBoundary;
