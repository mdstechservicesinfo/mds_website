import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "../firebase/config";
import TestimonialCard from "./TestimonialCard";
import "./Testimonials.css";

function TestimonialsPreview() {
  const [items, setItems] = useState([]);

  useEffect(() => {
    const testimonialQuery = query(collection(db, "testimonials"), where("published", "==", true));
    const unsubscribe = onSnapshot(testimonialQuery, (snapshot) => {
      const rows = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }))
        .filter((item) => item.featured === true)
        .sort((a, b) => Number(a.sortOrder || 0) - Number(b.sortOrder || 0))
        .slice(0, 3);
      setItems(rows);
    }, (error) => {
      console.error("Homepage testimonial listener error", error);
      setItems([]);
    });
    return unsubscribe;
  }, []);

  if (!items.length) return null;

  return (
    <section className="home-testimonials-section">
      <div className="testimonials-section-inner">
        <div className="testimonials-section-heading">
          <div>
            <span className="testimonials-eyebrow">{"// CLIENT EXPERIENCES"}</span>
            <h2>Trusted through <span>real experiences.</span></h2>
          </div>
          <p>Feedback shared by clients who have worked with MDS Software Development Services.</p>
        </div>
        <div className="home-testimonials-grid">
          {items.map((item) => <TestimonialCard key={item.id} item={item} featured />)}
        </div>
        <div className="testimonials-section-actions">
          <Link to="/testimonials" className="testimonials-secondary-link">Read client testimonials <span>→</span></Link>
          <Link to="/contact" className="testimonials-primary-link">Discuss your project</Link>
        </div>
      </div>
    </section>
  );
}

export default TestimonialsPreview;
