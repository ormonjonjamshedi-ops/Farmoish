# ADR-0007: Barcodes are read in the browser with `zxing-wasm`, the same reader on every device

- **Status:** accepted
- **Date:** 2026-12-30

## Context
A firm scans the code on a box, and in 003 a shop scans the same box and must get the same text. The browser's own
`BarcodeDetector` is off by default in Safari and missing in Firefox, so many phones need something else anyway.

## Decision
The site reads codes with `zxing-wasm` (reader build) on every device and never uses the browser's own detector.
Its `.wasm` file is served from our own site, not from the library's default CDN, and is loaded when the scanner is first opened.
Camera pictures are read on the device and never leave it.

## Alternatives considered
- **`BarcodeDetector` with a fallback** — two readers may return different text for one code (for example UPC-A with or without
  a leading zero), and the shop would then not find the product.
- **`html5-qrcode`, `@zxing/browser`** — built on the older JavaScript port of ZXing; `zxing-wasm` is the maintained C++ one.

## Consequences
One result everywhere, about 1 MB loaded once per device. The React Native app must use a ZXing-based reader too, or be checked against the same samples.
The camera works only over HTTPS (or on localhost).
