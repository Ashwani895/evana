import React from "react";
import { Container } from "react-bootstrap";
import { usePageTitle } from "../api";

const Terms = () => {
  usePageTitle("Terms of Service");
  return (
    <Container className="py-5" style={{ maxWidth: "820px" }}>
      <h2 className="fw-bold mb-4">Terms of Service</h2>
      <p className="text-muted">Last updated: 23 December 2026</p>

      <h5 className="mt-4">1. What Evana is</h5>
      <p>Evana is a marketplace that connects clients with independent event organizers.
        Evana is not an event organizer itself and is not a party to any agreement between
        a client and an organizer.</p>

      <h5 className="mt-4">2. Accounts</h5>
      <p>You must provide accurate information when creating an account and keep your
        password secure. You are responsible for activity under your account. Organizer
        profiles become publicly visible only after admin approval, and we may reject,
        suspend, or remove profiles that are inaccurate or violate these terms.</p>

      <h5 className="mt-4">3. Bookings and payments</h5>
      <p>A hire request on Evana is an enquiry, not a confirmed booking, until the organizer
        accepts it. Prices, payments, cancellations, and refunds are agreed directly between
        the client and the organizer. Evana does not currently process payments and is not
        responsible for payment disputes.</p>

      <h5 className="mt-4">4. Chat and contact sharing</h5>
      <p>Chat and contact-card sharing are provided to help clients and organizers coordinate.
        Only share contact details you are comfortable sharing. For safety and quality, Evana's
        admin may review records of contact shares made through the platform.</p>

      <h5 className="mt-4">5. Acceptable use</h5>
      <p>Do not post false information, spam, abusive content, or use Evana for unlawful
        purposes. Portfolio content you upload must be your own work or used with permission.</p>

      <h5 className="mt-4">6. Reviews</h5>
      <p>Reviews must reflect a genuine completed booking. We may remove reviews that are
        abusive, fake, or unrelated to the booking.</p>

      <h5 className="mt-4">7. Liability</h5>
      <p>Evana is provided "as is". To the extent permitted by law, Evana is not liable for
        the acts or omissions of organizers or clients, or for losses arising from events
        arranged through the platform.</p>

      <h5 className="mt-4">8. Changes and contact</h5>
      <p>We may update these terms; continued use of Evana means you accept the updated terms.
        Questions: <a href="mailto:ashwanimishraxyz@gmail.com">ashwanimishraxyz@gmail.com</a>.</p>
    </Container>
  );
};
export default Terms;
