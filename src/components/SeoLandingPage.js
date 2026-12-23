import React, { useState, useEffect } from "react";
import { Container, Row, Col, Button, Spinner, Alert, Accordion } from "react-bootstrap";
import { Link, useNavigate, useLocation } from "react-router-dom";
import api, { errorMessage, startChat, usePageMeta } from "../api";
import OrganizerCard from "./OrganizerCard";
import HireModal from "./HireModal";
import "./SeoLandingPage.css";

// SEO landing pages: one config per city + category route. Organizer cards
// are live data from the same public API as the Hire page, filtered by
// city and event type. Copy is deliberately claim-free (no invented
// numbers, ratings or guarantees).
const PAGES = {
  "wedding-organizers-delhi": {
    city: "Delhi", eventType: "Weddings", label: "Wedding Organizers in Delhi",
    intro: "Planning a wedding in Delhi? Evana helps you discover wedding organizers based in the city, compare their profiles, services and reviews, and send a hire request with your date and budget — without endless calls. Chat with organizers inside Evana and share contact details only when you are ready.",
    faqs: [
      ["How do I hire a wedding organizer in Delhi on Evana?", "Browse the organizers listed on this page, open a profile to see services and reviews, then send a hire request with your wedding date, venue area and budget. The organizer can accept or decline, and you can chat inside Evana to discuss details."],
      ["What does it cost to use Evana?", "Browsing organizers and sending a hire request is free for clients. The organizer's own charges depend on your wedding's scale and services, which you agree directly with them."],
      ["Can I see an organizer's past work and reviews?", "Yes. Organizer profiles show their portfolio of past events and reviews from clients who completed a booking through Evana."],
      ["Why is the organizer's phone number hidden?", "Contact details are masked in search so conversations start on Evana. Once you send a hire request or start a chat, you can share contact cards with each other when you are comfortable."],
      ["I am a wedding organizer in Delhi. How do I get listed?", "Register as an organizer on Evana, complete your profile with services and portfolio, and once approved your profile becomes visible to clients searching in Delhi."],
    ],
  },
  "wedding-organizers-noida": {
    city: "Noida", eventType: "Weddings", label: "Wedding Organizers in Noida",
    intro: "Looking for a wedding organizer in Noida? On Evana you can browse organizers based in Noida, check their services, portfolio and client reviews, and send a hire request with your date and budget. Discuss everything over chat inside Evana before sharing contact details.",
    faqs: [
      ["How do I hire a wedding organizer in Noida on Evana?", "Pick an organizer from this page, view their profile, and send a hire request with your wedding date, location and budget. They respond through Evana, and you can chat to finalise details."],
      ["What does it cost to use Evana?", "Browsing and sending hire requests is free for clients. Organizer pricing varies by event scale and services and is agreed directly with the organizer."],
      ["Can organizers from Delhi also serve my Noida wedding?", "Many organizers work across Delhi NCR. If you do not find the right match in Noida, browse Delhi organizers on Evana as well and mention your venue location in the hire request."],
      ["Why is the organizer's phone number hidden?", "Numbers are masked in search to keep first contact on Evana. You can exchange contact cards inside chat once you start talking."],
      ["I am a wedding organizer in Noida. How do I join?", "Register as an organizer, add your services and portfolio, and after approval clients searching in Noida can discover and hire you."],
    ],
  },
  "corporate-event-organizers-delhi": {
    city: "Delhi", eventType: "Corporate Events", label: "Corporate Event Organizers in Delhi",
    intro: "Organising a conference, offsite, product launch or office celebration in Delhi? Evana lists corporate event organizers based in the city with their services, portfolio and reviews. Send a hire request with your event date, headcount and budget, and coordinate over chat inside Evana.",
    faqs: [
      ["How do I hire a corporate event organizer in Delhi on Evana?", "Browse the organizers on this page, open a profile to review services and past work, then send a hire request with your event type, date, location and budget. Chat inside Evana to discuss requirements."],
      ["What kinds of corporate events can I book?", "Organizers on Evana handle conferences, seminars, offsites, product launches, exhibitions, trade shows and office celebrations — check each profile's listed services for specifics."],
      ["What does it cost to use Evana?", "Sending a hire request is free for clients. The organizer's fee depends on event scale and services and is agreed directly with them."],
      ["Why is the organizer's phone number hidden?", "Contact details are masked in search so enquiries start on Evana. Exchange contact cards inside chat when you are ready to take the conversation further."],
      ["We are a corporate event company in Delhi. How do we get leads?", "Register as an organizer on Evana, complete your company profile and portfolio, and once approved you can receive hire requests from clients in Delhi."],
    ],
  },
  "corporate-event-organizers-noida": {
    city: "Noida", eventType: "Corporate Events", label: "Corporate Event Organizers in Noida",
    intro: "Planning a corporate event in Noida — a conference, team offsite, product launch or office party? Browse corporate event organizers based in Noida on Evana, compare services and reviews, and send a hire request with your date and budget. Coordinate everything through chat inside Evana.",
    faqs: [
      ["How do I hire a corporate event organizer in Noida on Evana?", "Choose an organizer from this page, view their profile, and send a hire request with your event details and budget. They can accept or decline, and you can chat inside Evana to plan."],
      ["What kinds of corporate events can I book?", "Conferences, seminars, offsites, product launches, exhibitions, trade shows and office celebrations — each organizer's profile lists the services they offer."],
      ["What does it cost to use Evana?", "Browsing and sending hire requests is free for clients. Organizer charges depend on the event and are agreed directly with the organizer."],
      ["Why is the organizer's phone number hidden?", "Numbers are masked in search to keep enquiries on Evana. Share contact cards inside chat once you start discussing your event."],
      ["We organise corporate events in Noida. How do we join?", "Register as an organizer, complete your profile and portfolio, and after approval clients searching in Noida can find and hire you."],
    ],
  },
};

const SeoLandingPage = () => {
  const { pathname } = useLocation();
  const slug = pathname.replace(/^\//, "");
  const page = PAGES[slug] || PAGES["wedding-organizers-delhi"];
  const navigate = useNavigate();
  const [managers, setManagers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [selected, setSelected] = useState(null);

  usePageMeta(page.label, `Find ${page.label.toLowerCase()} on Evana. Compare profiles, services and reviews, send a hire request and chat with organizers in ${page.city}.`);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true); setError("");
      try {
        const res = await api.get("/event-manager", { params: { location: page.city, eventType: page.eventType } });
        if (!cancelled) setManagers(Array.isArray(res.data) ? res.data : []);
      } catch (err) {
        if (!cancelled) { setError(errorMessage(err, "Failed to load organizers")); setManagers([]); }
      } finally { if (!cancelled) setLoading(false); }
    })();
    return () => { cancelled = true; };
  }, [page.city, page.eventType]);

  const openChat = async (manager) => {
    if (!localStorage.getItem("token")) { navigate(`/login?next=${encodeURIComponent(pathname)}`); return; }
    try { navigate(`/chat/${await startChat({ managerId: manager._id })}`); }
    catch (err) { setError(errorMessage(err, "Could not start chat")); }
  };

  return (
    <Container className="py-5 ev-seo">
      <h1 className="ev-seo-h1">{page.label}</h1>
      <p className="ev-seo-intro">{page.intro}</p>
      <div className="d-flex gap-2 flex-wrap mb-4">
        <Button as={Link} to={`/hire?location=${encodeURIComponent(page.city)}`} className="ev-btn-primary">
          Browse all organizers in {page.city}
        </Button>
        <Button as={Link} to="/register-organizer" className="ev-btn-ghost">
          Are you an organizer? Join Evana
        </Button>
      </div>

      {message && <Alert variant="success">{message} <Link to="/dashboard">Go to my dashboard</Link></Alert>}
      {error && <Alert variant="danger">{error}</Alert>}

      <h2 className="ev-seo-h2">{page.eventType === "Weddings" ? "Wedding" : "Corporate event"} organizers in {page.city}</h2>
      {loading ? <div className="text-center py-5"><Spinner animation="border" /></div>
        : managers.length === 0 ? (
          <div className="ev-card ev-empty"><div className="ev-card-body">
            <h5>No approved organizers here yet</h5>
            <p>We are onboarding {page.eventType === "Weddings" ? "wedding" : "corporate event"} organizers in {page.city}. Meanwhile, browse organizers across all cities, or register as an organizer to be listed here.</p>
            <div className="d-flex gap-2 flex-wrap justify-content-center mt-2">
              <Button as={Link} to={`/hire?location=${encodeURIComponent(page.city)}`} className="ev-btn-ghost">View organizers in {page.city}</Button>
              <Link to="/register-organizer" className="btn ev-btn-primary">Register as an Organizer</Link>
            </div>
          </div></div>
        ) : (
          <Row className="g-4">{managers.map((manager) => (
            <Col lg={4} md={6} key={manager._id}>
              <OrganizerCard manager={manager} onHire={setSelected} onChat={openChat} />
            </Col>
          ))}</Row>
        )}

      <section className="ev-seo-section" aria-labelledby="ev-seo-how">
        <h2 id="ev-seo-how" className="ev-seo-h2">How hiring on Evana works</h2>
        <Row className="g-4">
          {[
            ["1", "Pick your organizer", `Browse ${page.city} organizers, compare services, portfolio and reviews.`],
            ["2", "Send a hire request", "Share your event date, location and budget in minutes — free for clients."],
            ["3", "Chat and book", "Discuss details inside Evana and exchange contact cards when ready."],
          ].map(([num, title, text]) => (
            <Col md={4} key={num}>
              <div className="ev-card h-100"><div className="ev-card-body">
                <span className="ev-seo-step" aria-hidden="true">{num}</span>
                <h3 className="ev-seo-step-title">{title}</h3>
                <p className="ev-seo-step-text">{text}</p>
              </div></div>
            </Col>
          ))}
        </Row>
      </section>

      <section className="ev-seo-section" aria-labelledby="ev-seo-faq">
        <h2 id="ev-seo-faq" className="ev-seo-h2">Frequently asked questions</h2>
        <Accordion>
          {page.faqs.map(([q, a], i) => (
            <Accordion.Item eventKey={String(i)} key={q}>
              <Accordion.Header>{q}</Accordion.Header>
              <Accordion.Body>{a}</Accordion.Body>
            </Accordion.Item>
          ))}
        </Accordion>
      </section>

      <section className="ev-seo-cta" aria-label="Get started">
        <h2>Ready to plan your event in {page.city}?</h2>
        <p>Browse approved organizers, send a free hire request, and chat inside Evana.</p>
        <div className="d-flex gap-2 flex-wrap justify-content-center">
          <Button as={Link} to={`/hire?location=${encodeURIComponent(page.city)}`} className="ev-btn-primary">
            Hire an organizer in {page.city}
          </Button>
          <Button as={Link} to="/register-organizer" className="ev-btn-dark">
            Register as an Organizer
          </Button>
        </div>
      </section>

      <HireModal manager={selected} initialEventType={page.eventType} initialLocation={page.city}
        onClose={() => setSelected(null)}
        onSent={() => setMessage("Hire request sent! Track it from your dashboard.")} />
    </Container>
  );
};
export default SeoLandingPage;
