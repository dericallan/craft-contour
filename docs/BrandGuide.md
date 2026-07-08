# Brand Guide — Craft & Contour

Style: **Modern Artisan Luxury** — soft botanical, minimalist, elegant, premium, warm. Never excessive animation. Accessibility is not optional (see [NFR-A11Y](SRS.md#5-non-functional-requirements)).

## Tone of Voice
Warm, elegant, professional. Speak like a trusted artisan, not a discount retailer — no exclamation-heavy sales copy, no urgency gimmicks ("BUY NOW!!"). Confident and unhurried.

## Color Palette

| Name | Role | Hex (reference — confirm against design/ tokens before implementation) |
|---|---|---|
| Ivory | Background, primary surface | `#FAF7F2` |
| Warm Beige | Secondary surface, cards | `#EDE3D3` |
| Dusty Rose | Accent, CTAs (secondary) | `#C9A0A0` |
| Sage Green | Accent, success/confirmation states | `#A3B18A` |
| Matte Gold | Accent, premium highlights, active states | `#B7975A` |
| Charcoal | Primary text | `#2B2A28` |

Rule: accent colors (Dusty Rose, Sage Green, Matte Gold) are used sparingly — for emphasis, not as base UI color. Charcoal on Ivory is the default text/background pairing; verify contrast meets WCAG 2.1 AA (NFR-A11Y-001) for every color combination actually shipped.

## Typography
- **Display / Headings**: Playfair Display — used for product names, hero headings, section titles.
- **Body / UI**: Poppins — used for body copy, buttons, forms, navigation.
- Never mix a third typeface. Never use Playfair Display below 16px (readability).

## Photography
- Natural light only — no harsh studio flash look.
- Neutral, uncluttered backgrounds (ivory/beige surfaces, natural materials).
- Lifestyle imagery over plain product-on-white where possible, especially for social/marketing use; product detail pages may still need clean catalog shots for clarity.

## Spacing & Layout
- Generous whitespace — this is a luxury brand, not a dense marketplace.
- Consistent spacing scale (Tailwind default scale is acceptable — don't invent one-off values).
- Mobile-first: verify every layout at 360px before widening.

## Logo & Assets
Canonical logo files, favicons, and exported color/type tokens live in `design/`. This document is the rulebook; `design/` is the source of truth for actual asset files.

## Do / Don't
| Do | Don't |
|---|---|
| Use accent colors for a single CTA per view | Use 3+ accent colors in one screen |
| Let product photography breathe with whitespace | Crowd product grids edge-to-edge |
| Keep copy warm and specific | Use generic ecommerce urgency language |
| Use subtle transitions | Use bouncy/flashy animation |
