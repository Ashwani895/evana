import React from "react";

// Public contact display: organizer phone is masked by the backend so
// contact exchange happens via hire request / chat contact-share.
const MaskedContact = ({ maskedPhone, hasPhone, alignEnd = false }) => {
  if (!hasPhone && !maskedPhone) return null;
  return (
    <div className={`text-muted small ${alignEnd ? "text-md-end" : ""}`}>
      <div>
        <i className="bi bi-telephone me-1"></i>
        <span aria-label="Phone number hidden">{maskedPhone || "••• ••• •••"}</span>
        <i className="bi bi-lock-fill ms-1" aria-hidden="true"></i>
      </div>
      <div>Contact hidden — send a hire request or chat to connect.</div>
    </div>
  );
};
export default MaskedContact;
