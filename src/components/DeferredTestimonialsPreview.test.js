import React from "react";
import { act, render, screen } from "@testing-library/react";
import DeferredTestimonialsPreview from "./DeferredTestimonialsPreview";

jest.mock("./TestimonialsPreview", () => ({
  __esModule: true,
  default: () => <section>Deferred preview content</section>,
}));

test("loads the Firestore-backed testimonial preview only near the viewport", async () => {
  let triggerIntersection;
  class MockObserver {
    constructor(callback) { triggerIntersection = callback; }
    observe() {}
    disconnect() {}
  }
  const originalObserver = window.IntersectionObserver;
  window.IntersectionObserver = MockObserver;

  try {
    render(<DeferredTestimonialsPreview />);
    expect(screen.queryByText("Deferred preview content")).not.toBeInTheDocument();

    await act(async () => {
      triggerIntersection([{ isIntersecting: true }]);
    });

    expect(await screen.findByText("Deferred preview content")).toBeInTheDocument();
  } finally {
    window.IntersectionObserver = originalObserver;
  }
});
