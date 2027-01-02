import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { HelmetProvider } from 'react-helmet-async';
import App from './App';
import ReactGA from 'react-ga4';
import axe from 'axe-core';

jest.mock('react-ga4', () => ({ send: jest.fn(), initialize: jest.fn() }));
jest.mock('./components/CustomCursor', () => () => null);
jest.mock('./firebase/config', () => ({ auth: {}, db: {} }));
jest.mock('firebase/firestore', () => ({
  collection: jest.fn(() => ({ collection: 'testimonials' })),
  query: jest.fn((...args) => ({ args })),
  where: jest.fn((...args) => ({ args })),
  onSnapshot: jest.fn((_query, onNext) => {
    onNext({ docs: [] });
    return jest.fn();
  }),
  addDoc: jest.fn(),
  deleteDoc: jest.fn(),
  doc: jest.fn(),
  serverTimestamp: jest.fn(),
  updateDoc: jest.fn(),
  writeBatch: jest.fn(),
  setDoc: jest.fn(),
  orderBy: jest.fn(),
  Timestamp: {},
}));

const renderApp = () => render(
  <HelmetProvider>
    <App />
  </HelmetProvider>,
);

beforeAll(() => {
  class MockIntersectionObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  window.IntersectionObserver = MockIntersectionObserver;
  window.scrollTo = jest.fn();
});

beforeEach(() => {
  jest.clearAllMocks();
  window.localStorage.removeItem('mds-analytics-preference');
  window.history.pushState({}, '', '/');
});

test('renders the MDS homepage and primary navigation after its route chunk loads', async () => {
  renderApp();

  expect(await screen.findByText('MDS')).toBeInTheDocument();
  expect(screen.getByText('BUILD • INNOVATE • BEYOND')).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: /build smarter/i })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Services', exact: true })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Testimonials', exact: true })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /skip to main content/i })).toHaveAttribute('href', '#main-content');
});

test('the About page exposes a main landmark and exactly one route-specific canonical URL', async () => {
  window.history.pushState({}, '', '/about');
  renderApp();

  const main = await screen.findByRole('main');
  expect(main).toHaveAttribute('id', 'main-content');
  await waitFor(() => {
    const canonicals = document.head.querySelectorAll('link[rel="canonical"]');
    expect(canonicals).toHaveLength(1);
    expect(canonicals[0]).toHaveAttribute('href', 'https://mdstechservices-ph.online/about');
  });
});

test('the public testimonials route renders without published testimonials', async () => {
  window.history.pushState({}, '', '/testimonials');
  renderApp();

  expect(await screen.findByRole('heading', { name: /built on trust/i })).toBeInTheDocument();
  expect(screen.getByText('MDS CLIENT EXPERIENCES')).toBeInTheDocument();
  expect(screen.getByRole('main')).toHaveAttribute('id', 'main-content');
});

test('the public Projects page does not show unpublished or legacy fallback projects', async () => {
  window.history.pushState({}, '', '/projects');
  renderApp();

  expect(await screen.findByText(/no live projects have been published yet/i)).toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: 'Romance Travel Group' })).not.toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: 'ARM Solution Enterprises' })).not.toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: '3drPrototyping' })).not.toBeInTheDocument();
});

test('the Contact page has a main landmark and an accessible inquiry form', async () => {
  window.history.pushState({}, '', '/contact');
  renderApp();

  expect(await screen.findByRole('main')).toHaveAttribute('id', 'main-content');
  expect(screen.getByRole('heading', { name: /let.s build something/i })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /send message/i })).toBeInTheDocument();
});

test('the privacy policy page explains website data use and offers analytics choices', async () => {
  window.history.pushState({}, '', '/privacy-policy');
  renderApp();

  expect(await screen.findByRole('heading', { name: /privacy policy/i })).toBeInTheDocument();
  expect(screen.getByRole('main')).toHaveAttribute('id', 'main-content');
  expect(screen.getByText(/The Packages tool calculates/i)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /change analytics preference/i })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: /reject analytics/i }));
  expect(window.localStorage.getItem('mds-analytics-preference')).toBe('rejected');
});

test('Google Analytics waits for browser idle after consent and can be rejected later', async () => {
  const originalRequestIdleCallback = window.requestIdleCallback;
  const idleCallbacks = [];
  window.requestIdleCallback = jest.fn((callback) => {
    idleCallbacks.push(callback);
    return idleCallbacks.length;
  });

  try {
    renderApp();

    expect(ReactGA.initialize).not.toHaveBeenCalled();
    fireEvent.click(await screen.findByRole('button', { name: /allow analytics/i }));
    expect(ReactGA.initialize).not.toHaveBeenCalled();
    expect(idleCallbacks).toHaveLength(1);
    expect(window.localStorage.getItem('mds-analytics-preference')).toBe('accepted');
    expect(window['ga-disable-G-32ZHW08V0K']).toBe(false);

    act(() => idleCallbacks[0]({ didTimeout: false, timeRemaining: () => 20 }));
    expect(ReactGA.initialize).toHaveBeenCalledWith('G-32ZHW08V0K', { gtagOptions: { send_page_view: false } });
    expect(ReactGA.send).toHaveBeenCalledWith(expect.objectContaining({ hitType: 'pageview' }));

    fireEvent.click(await screen.findByRole('link', { name: /privacy policy/i }));
    fireEvent.click(await screen.findByRole('button', { name: /change analytics preference/i }));
    fireEvent.click(await screen.findByRole('button', { name: /reject analytics/i }));
    expect(window.localStorage.getItem('mds-analytics-preference')).toBe('rejected');
    expect(window['ga-disable-G-32ZHW08V0K']).toBe(true);
    const sentBeforeRejection = ReactGA.send.mock.calls.length;
    window.history.pushState({}, '', '/about');
    fireEvent.popState(window);
    expect(ReactGA.send).toHaveBeenCalledTimes(sentBeforeRejection);
  } finally {
    if (originalRequestIdleCallback) window.requestIdleCallback = originalRequestIdleCallback;
    else delete window.requestIdleCallback;
  }
});



test('Package Generator uses separate accessible controls for project selection and included details', async () => {
  window.history.pushState({}, '', '/packages');
  renderApp();

  const selectWebsite = await screen.findByRole('button', { name: 'Select Website' });
  expect(selectWebsite).toHaveAttribute('aria-pressed', 'false');
  fireEvent.click(selectWebsite);
  expect(selectWebsite).toHaveAttribute('aria-pressed', 'true');

  const includesButton = screen.getAllByRole('button', { name: /what.s included/i }).find((button) => button.getAttribute('aria-controls') === 'includes-website');
  expect(includesButton).toHaveAttribute('aria-expanded', 'false');
  fireEvent.click(includesButton);
  expect(includesButton).toHaveAttribute('aria-expanded', 'true');
  expect(screen.getByText('Base Includes')).toBeInTheDocument();
});

test('public routes pass automated accessibility smoke checks', async () => {
  const paths = [
    '/', '/about', '/services', '/projects', '/packages',
    '/faq', '/testimonials', '/privacy-policy', '/contact',
  ];
  const failures = [];

  for (const path of paths) {
    window.history.pushState({}, '', path);
    const view = renderApp();
    await screen.findByRole('main');
    await waitFor(() => {
      expect(document.head.querySelectorAll('link[rel="canonical"]')).toHaveLength(1);
    });
    const expectedCanonical = `https://mdstechservices-ph.online${path === '/' ? '/' : path}`;
    expect(document.head.querySelector('link[rel="canonical"]')).toHaveAttribute('href', expectedCanonical);
    const results = await axe.run(document.body, {
      // jsdom does not implement canvas, so color contrast is reserved for
      // Lighthouse/browser verification rather than this DOM-only test.
      rules: { 'color-contrast': { enabled: false } },
    });
    if (results.violations.length) {
      failures.push({
        path,
        violations: results.violations.map((item) => ({
          id: item.id,
          impact: item.impact,
          targets: item.nodes.map((node) => node.target),
        })),
      });
    }
    view.unmount();
  }

  expect(failures).toEqual([]);
});
