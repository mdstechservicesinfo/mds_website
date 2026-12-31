import React from 'react';
import { render, screen } from '@testing-library/react';
import { HelmetProvider } from 'react-helmet-async';
import App from './App';

jest.mock('react-ga4', () => ({ send: jest.fn() }));
jest.mock('./components/CustomCursor', () => () => null);

beforeAll(() => {
  class MockIntersectionObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  window.IntersectionObserver = MockIntersectionObserver;
  window.scrollTo = jest.fn();
});

test('renders the MDS homepage and primary navigation', () => {
  render(
    <HelmetProvider>
      <App />
    </HelmetProvider>,
  );

  expect(screen.getByText('MDS')).toBeInTheDocument();
  expect(screen.getByText('BUILD • INNOVATE • BEYOND')).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: /build smarter/i })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Services', exact: true })).toBeInTheDocument();
});
