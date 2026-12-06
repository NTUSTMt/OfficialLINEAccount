---
name: NTUST Hiking Club Admin Workstation
colors:
  background: '#f8fafc'
  surface: '#ffffff'
  surface-alt: '#f1f5f9'
  primary: '#059669'
  on-primary: '#ffffff'
  secondary: '#2563eb'
  warning: '#d97706'
  danger: '#dc2626'
  border: '#e2e8f0'
  border-light: '#cbd5e1'
  on-surface: '#0f172a'
  on-surface-variant: '#64748b'
typography:
  headline-lg:
    fontFamily: Inter
    fontSize: 22px
    fontWeight: '700'
    lineHeight: 28px
  headline-md:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '700'
    lineHeight: 24px
  table-header:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: '600'
    lineHeight: 18px
  table-cell:
    fontFamily: Inter
    fontSize: 13.4px
    fontWeight: '400'
    lineHeight: 19px
  badge:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 15px
rounded:
  badge: 4px
  control: 6px
  card: 8px
  drawer: 18px
  full: 9999px
spacing:
  unit: 4px
  cell-x: 12px
  cell-y: 8px
  drawer-gap: 16px
  drawer-inset: 16px
---

# Design System: NTUST Hiking Club Admin Workstation

## 1. Visual Theme & Atmosphere
Light Clean Notion / Linear enterprise workstation for NTUST Hiking Club (臺灣科技大學登山社) officers, locked to light mode (`color-scheme: light`). Pairs a cool slate canvas (`#F8FAFC`) with crisp pure-white spreadsheet containers and floating rounded workspace drawers. Visible spreadsheet cell gridlines keep dense financial rows aligned, while detached 18px-rounded slide-over panels float above a blurred backdrop for focused receipt verification.

## 2. Color Palette & Roles
- **Foundation**: Cool Slate Canvas (`#F8FAFC`) for main backdrop and light-gallery preview; Pure White (`#FFFFFF`) for nav, toolbar, table, inputs, and drawers; Soft Slate Alt (`#F1F5F9`) for side-panel headers and hover states; Hairline Border (`#E2E8F0`) and Control Outline (`#CBD5E1`) for cell gridlines and `2px` header rules.
- **Accent & Interactive**: Forest Emerald (`#059669`, hover `#047857`) for primary CTAs, active nav underline, focus rings, and selected row tint (`rgba(5, 150, 105, 0.06)`).
- **Text Hierarchy**: Deep Slate Ink (`#0F172A`) primary text; Slate Header (`#475569`) column titles; Muted Slate (`#64748B`) timestamps and borderless icons; Subtle Slate (`#94A3B8`) placeholders.
- **Category Tags & Status Badges**:
  - Activity Tag: `#ECFDF5` / `#065F46` / `#A7F3D0` border
  - Equipment Tag: `#EFF6FF` / `#1E40AF` / `#BFDBFE` border
  - Membership Tag: `#FFFBEB` / `#92400E` / `#FDE68A` border
  - Confirmed: `rgba(5,150,105,0.1)` / `#047857`; Checking: `rgba(217,119,6,0.1)` / `#B45309`; Unpaid: `rgba(220,38,38,0.1)` / `#B91C1C`

## 3. Typography Rules
`Inter`, `Noto Sans TC`, system-ui; use `font-variant-numeric: tabular-nums` on `NT$` amounts, last-5 digits, and `YYYY/MM/DD HH:mm` timestamps. Drawer titles `18px` bold, sticky headers `13px` semibold, nowrap table cells `13.4px`, compact tags/badges `12px` semibold.

## 4. Component Stylings
- **High-Density Sheets Grid Table**: White container (`8px` radius, `1px solid #E2E8F0`). Every cell has **full spreadsheet gridlines** (`1px solid #E2E8F0` right and bottom borders). Sticky `#F8FAFC` header with `2px solid #CBD5E1` bottom rule. Tight `8px 12px` padding, `nowrap` cells, pure white checkboxes, `#F8FAFC` hover, `rgba(5,150,105,0.06)` selected tint, borderless `6px` icon actions.
- **Floating Rounded Dual-Panel Slide-Over Drawers**: Blurred dark-slate backdrop (`rgba(15,23,42,0.45)`, `blur(2px)`) with `16px` outer inset framing **two detached floating cards** separated by a `16px` gap, both with generous `18px` rounded corners, `1px solid #E2E8F0` borders, and soft shadows:
  - *Left Side Photo Lightbox (`480px`)*: `#F1F5F9` header, `#F8FAFC` light-gallery canvas centering the receipt image (`8px` radius).
  - *Right Main Drawer (`640px`)*: White header (`18px 24px`) with ghost close icon; scrollable body (`24px`) with `#F8FAFC` inset form cards (`8px` radius, `1px solid #E2E8F0`, `16px` padding) and pure white `6px` inputs; sticky white footer (`16px 24px`).
- **Notion-Style Minimalist Toolbar**: White bar (`8px` radius, `12px 18px`) with `30px`-tall search input (`6px` radius), flat borderless filter/sort triggers, and `6px`-radius primary actions.
- **Compact Rectangular Tags & Badges**: Sharp-soft `4px` radius for dense table scannability.

## 5. Layout Principles & Stitch Notes
Sticky `62px` top nav above a `12px 24px 24px` workspace (`14px` gap). Render tables as true spreadsheets with vertical and horizontal cell borders and `4px` tags; render drawers as two detached `18px`-rounded floating cards separated by a `16px` gap over a blurred backdrop.
