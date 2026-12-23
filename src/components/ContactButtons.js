import React from "react";
import { Button } from "react-bootstrap";
import { telHref, whatsappHref } from "../api";

// Call + WhatsApp buttons for a manager's phone number (hidden if none).
const ContactButtons = ({ phone, size }) => {
  if (!phone) return null;
  return (
    <>
      <Button as="a" href={telHref(phone)} variant="outline-success" size={size}>
        <i className="bi bi-telephone me-1"></i>{phone}
      </Button>
      <Button as="a" href={whatsappHref(phone)} target="_blank" rel="noreferrer" variant="success" size={size}>
        <i className="bi bi-whatsapp me-1"></i>WhatsApp
      </Button>
    </>
  );
};
export default ContactButtons;
