// jest-dom adds custom jest matchers for asserting on DOM nodes.
import '@testing-library/jest-dom';

// jsPDF's Node build uses the WHATWG encoding APIs. CRA's Jest jsdom
// environment does not expose them by default, so provide Node's implementation.
import { TextDecoder, TextEncoder } from 'util';

globalThis.TextEncoder = TextEncoder;
globalThis.TextDecoder = TextDecoder;
