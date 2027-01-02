import ReactGA from "react-ga4";

const ANALYTICS_ID = "G-32ZHW08V0K";
const PREFERENCE_KEY = "mds-analytics-preference";
let initialized = false;
let initializationScheduled = false;
let idleCallbackId = null;
let fallbackTimerId = null;
let pendingPageViews = [];

function setAnalyticsDisabled(disabled) {
  if (typeof window === "undefined") return;
  // Google Analytics recognizes this flag and stops collecting for this
  // measurement ID, including when a visitor withdraws a previous choice.
  window[`ga-disable-${ANALYTICS_ID}`] = Boolean(disabled);
}

function cancelScheduledInitialization() {
  if (typeof window === "undefined") return;
  if (idleCallbackId !== null && typeof window.cancelIdleCallback === "function") {
    window.cancelIdleCallback(idleCallbackId);
  }
  if (fallbackTimerId !== null) window.clearTimeout(fallbackTimerId);
  idleCallbackId = null;
  fallbackTimerId = null;
  initializationScheduled = false;
  pendingPageViews = [];
}

function scheduleAnalyticsInitialization() {
  if (initialized || initializationScheduled || typeof window === "undefined") return;
  initializationScheduled = true;

  const initialize = () => {
    idleCallbackId = null;
    fallbackTimerId = null;
    initializationScheduled = false;

    // A visitor may change their choice while initialization is queued.
    if (getAnalyticsPreference() !== "accepted") {
      setAnalyticsDisabled(true);
      pendingPageViews = [];
      return;
    }

    try {
      ReactGA.initialize(ANALYTICS_ID, { gtagOptions: { send_page_view: false } });
      initialized = true;
      const queuedPageViews = pendingPageViews;
      pendingPageViews = [];
      queuedPageViews.forEach((path) => {
        ReactGA.send({ hitType: "pageview", page: path });
      });
    } catch (error) {
      // Analytics must never prevent the website itself from working.
      pendingPageViews = [];
      if (process.env.NODE_ENV !== "production") {
        console.warn("Google Analytics could not be initialized.", error);
      }
    }
  };

  // Wait until the browser is idle so analytics does not compete with the
  // initial hero render and LCP. The timeout prevents indefinite postponement.
  if (typeof window.requestIdleCallback === "function") {
    idleCallbackId = window.requestIdleCallback(initialize, { timeout: 4000 });
  } else {
    fallbackTimerId = window.setTimeout(initialize, 2500);
  }
}

export function getAnalyticsPreference() {
  try {
    return window.localStorage.getItem(PREFERENCE_KEY) || "unset";
  } catch (error) {
    return "unset";
  }
}

export function initializeAnalyticsIfAllowed() {
  if (getAnalyticsPreference() !== "accepted") {
    cancelScheduledInitialization();
    setAnalyticsDisabled(true);
    return false;
  }

  setAnalyticsDisabled(false);
  scheduleAnalyticsInitialization();
  return true;
}

export function trackPageView(path) {
  if (!initializeAnalyticsIfAllowed()) return false;

  if (initialized) {
    ReactGA.send({ hitType: "pageview", page: path });
  } else {
    // Keep route changes that occur before the idle callback runs.
    if (pendingPageViews[pendingPageViews.length - 1] !== path) {
      pendingPageViews.push(path);
    }
  }
  return true;
}

export function saveAnalyticsPreference(preference) {
  if (!["accepted", "rejected"].includes(preference)) return;
  try {
    window.localStorage.setItem(PREFERENCE_KEY, preference);
  } catch (error) {
    // If local storage is blocked, analytics remains disabled for this session.
    cancelScheduledInitialization();
    setAnalyticsDisabled(true);
    return;
  }

  if (preference === "rejected") {
    cancelScheduledInitialization();
    setAnalyticsDisabled(true);
  } else {
    setAnalyticsDisabled(false);
  }
}

export function reopenAnalyticsSettings() {
  try {
    window.localStorage.removeItem(PREFERENCE_KEY);
  } catch (error) {
    // The banner can still be reopened for the current session.
  }
  cancelScheduledInitialization();
  setAnalyticsDisabled(true);
  window.dispatchEvent(new CustomEvent("mds-open-analytics-settings"));
}
