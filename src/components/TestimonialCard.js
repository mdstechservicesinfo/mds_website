import React from "react";

function getInitials(name = "") {
  return String(name).trim().split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join("") || "M";
}

function TestimonialCard({ item, featured = false }) {
  const rating = Number(item.rating || 0);
  return (
    <article className={`public-testimonial-card ${featured ? "is-featured" : ""}`}>
      <div className="public-testimonial-card-top">
        {rating > 0 ? (
          <div className="public-testimonial-rating" role="img" aria-label={`Client-provided rating: ${rating} out of 5`}>
            {Array.from({ length: 5 }, (_, index) => <span key={index} className={index < rating ? "filled" : "empty"} aria-hidden="true">★</span>)}
          </div>
        ) : <span className="public-testimonial-label">CLIENT FEEDBACK</span>}
        {featured && <span className="public-testimonial-featured-label">FEATURED</span>}
      </div>
      <blockquote>“{item.quote}”</blockquote>
      <div className="public-testimonial-author">
        <div className="public-testimonial-avatar" aria-hidden="true">{getInitials(item.clientName)}</div>
        <div className="public-testimonial-author-details">
          <strong>{item.clientName}</strong>
          {(item.role || item.company) && <span>{[item.role, item.company].filter(Boolean).join(" · ")}</span>}
          {item.project && <small>{item.project}</small>}
        </div>
      </div>
    </article>
  );
}

export default TestimonialCard;
