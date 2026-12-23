import React from "react";
import { Container } from "react-bootstrap";
import { usePageTitle } from "../api";

const Privacy = () => {
  usePageTitle("Privacy Policy");
  return (
    <Container className="py-5" style={{ maxWidth: "820px" }}>
      <h2 className="fw-bold mb-4">Privacy Policy</h2>
      <p className="text-muted">Last updated: 23 December 2026</p>

      <h5 className="mt-4">What we collect</h5>
      <p>Account details (name, email, password stored only as a secure hash), organizer
        profile details (city, services, phone, portfolio), booking requests, chat messages,
        contact cards you choose to share, and reviews.</p>

      <h5 className="mt-4">How we use it</h5>
      <p>To operate the marketplace: showing approved organizer profiles to clients, passing
        hire requests and messages between clients and organizers, sending account and booking
        notifications, and moderating the platform. Contact shares made in chat are visible to
        Evana's admin for safety and quality checks.</p>

      <h5 className="mt-4">What is public</h5>
      <p>Approved organizer profiles — including name/company, city, services, portfolio,
        reviews, and the phone number on the profile — are visible to visitors so clients can
        contact organizers. Client account details are not public.</p>

      <h5 className="mt-4">Sharing</h5>
      <p>We do not sell your data. We share information only as needed to run Evana (for
        example, hosting and email providers) or when required by law.</p>

      <h5 className="mt-4">Cookies and local storage</h5>
      <p>Evana stores your login session and selected city in your browser's local storage.
        We do not use advertising trackers.</p>

      <h5 className="mt-4">Your choices</h5>
      <p>You can ask us to correct or delete your account and personal data by emailing
        <a href="mailto:ashwanimishraxyz@gmail.com"> ashwanimishraxyz@gmail.com</a>.
        Organizers can update their profile details from their dashboard.</p>

      <h5 className="mt-4">Contact</h5>
      <p>Privacy questions: <a href="mailto:ashwanimishraxyz@gmail.com">ashwanimishraxyz@gmail.com</a>.</p>
    </Container>
  );
};
export default Privacy;
