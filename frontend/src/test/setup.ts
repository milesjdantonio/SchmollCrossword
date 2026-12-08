import "@testing-library/jest-dom/vitest";
// jsdom has no layout, so it has no scrolling
if (typeof Element !== "undefined") Element.prototype.scrollIntoView ??= () => {};
