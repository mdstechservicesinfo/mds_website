import React from "react";
import { render, screen } from "@testing-library/react";
import TestimonialCard from "./TestimonialCard";

test("testimonial rating exposes a valid accessible image name", () => {
  render(<TestimonialCard item={{ clientName: "MDS Client", quote: "The project was delivered professionally.", rating: 5 }} />);
  expect(screen.getByRole("img", { name: "Client-provided rating: 5 out of 5" })).toBeInTheDocument();
  expect(screen.getAllByText("★")).toHaveLength(5);
});
