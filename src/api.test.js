import { safeNext, websiteHref, whatsappHref } from "./api";

test("safeNext only allows internal paths", () => {
  expect(safeNext("/hire?location=Delhi")).toBe("/hire?location=Delhi");
  expect(safeNext("https://evil.example")).toBe("/dashboard");
  expect(safeNext("//evil.example")).toBe("/dashboard");
  expect(safeNext(null, "/admin")).toBe("/admin");
});

test("websiteHref normalises and rejects unsafe URLs", () => {
  expect(websiteHref("example.com")).toBe("https://example.com/");
  expect(websiteHref("https://example.com/x")).toBe("https://example.com/x");
  expect(websiteHref("javascript:alert(1)")).toBeNull();
  expect(websiteHref("")).toBeNull();
});

test("whatsappHref assumes India for 10-digit numbers", () => {
  expect(whatsappHref("98765 43210")).toBe("https://wa.me/919876543210");
  expect(whatsappHref("+91 98765 43210")).toBe("https://wa.me/919876543210");
});
