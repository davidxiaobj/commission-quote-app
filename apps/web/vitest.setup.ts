import { afterEach } from "vitest";
import { cleanup } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

// React Testing Library only auto-registers its cleanup when Vitest runs with
// `globals: true`. We don't, so register it explicitly — otherwise every
// render appends to the same document and queries match elements left over
// from earlier tests.
afterEach(cleanup);

// Radix UI (used by shadcn/ui's Select) calls these DOM APIs, which jsdom
// doesn't implement. Without them the Select tests fail with obscure errors.
if (!Element.prototype.hasPointerCapture) {
  Element.prototype.hasPointerCapture = () => false;
}
if (!Element.prototype.releasePointerCapture) {
  Element.prototype.releasePointerCapture = () => {};
}
if (!Element.prototype.scrollIntoView) {
  Element.prototype.scrollIntoView = () => {};
}
if (!globalThis.ResizeObserver) {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
}
