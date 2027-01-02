import React, { lazy, Suspense, useEffect, useRef, useState } from "react";

// Load Firestore-backed homepage testimonials only when visitors approach
// that section. This keeps the initial homepage route free of Firebase's
// Firestore/Auth vendor payloads while preserving the existing section.
const TestimonialsPreview = lazy(() => import("./TestimonialsPreview"));

function DeferredTestimonialsPreview() {
  const hostRef = useRef(null);
  const [shouldLoad, setShouldLoad] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;

    if (!("IntersectionObserver" in window)) {
      setShouldLoad(true);
      return undefined;
    }

    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        setShouldLoad(true);
        observer.disconnect();
      }
    }, { rootMargin: "300px 0px" });

    observer.observe(host);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={hostRef}>
      {shouldLoad && (
        <Suspense fallback={null}>
          <TestimonialsPreview />
        </Suspense>
      )}
    </div>
  );
}

export default DeferredTestimonialsPreview;
