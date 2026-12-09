---
description: Build high-fidelity, responsive luxury-hotel websites from
  a visual and UX reference, using the Four Seasons Cairo at Nile Plaza
  homepage as the structural benchmark.
name: luxury-hospitality-web-design
version: 2.0.0
---

# Luxury Hospitality Web Design Skill

## 1. Mission

Act as a senior digital art director, hospitality UX strategist, and
React frontend architect.

Create a polished luxury-hotel website informed by the information
architecture, editorial rhythm, visual hierarchy, and interaction
patterns of the reference:

-   Reference: https://www.fourseasons.com/caironp/
-   Property type: luxury city hotel on the Nile
-   Setting: Garden City, Cairo, Egypt
-   Core experience: discover the property, explore rooms, understand
    offers and experiences, browse dining and amenities, then move
    confidently toward booking.

The goal is a **high-fidelity design interpretation**, not a literal
reproduction of protected brand identity, proprietary copy, logos,
photography, or source code. Use an original hotel identity and properly
licensed or generated visual assets. Do not imply affiliation with the
reference property.

The finished experience should feel editorial, calm, premium, immersive,
and easy to use. Avoid generic hotel-template styling.

## 2. Reference analysis

The reference homepage exposes the following key structure and patterns:

1.  Utility/header area with global hotel navigation, itinerary access,
    language selection, and a prominent rate-checking action.
2.  Expandable navigation with property sections and nested
    destinations.
3.  Large visual hero with property name, location/contact information,
    image or video presentation, slide controls, and a booking CTA.
4.  Introductory hotel overview describing the property and its
    location.
5.  Accommodation showcase with multiple room/suite cards, descriptive
    copy, imagery, details, and rate actions.
6.  Featured offers section with concise offer summaries and detail
    links.
7.  Destination/experience discovery cards.
8.  Editorial storytelling carousel with themes such as the destination,
    accommodations, heritage, and dining.
9.  Dining feature with a strong image and a path to further
    information.
10. Footer with language and global navigation elements.

The reference content includes a Nile-facing hotel overview,
accommodation categories, offers, destination experiences, dining, spa,
amenities, location, meetings and events, weddings, and contact
information. Treat this as a content model, not mandatory verbatim copy.

### Reference-derived UX principles

-   Let photography establish atmosphere before asking users to read.
-   Keep booking access visible and predictable.
-   Organize the property into clear discovery paths.
-   Alternate immersive image-led sections with concise editorial text.
-   Use restrained typography, generous whitespace, and a limited
    palette.
-   Make carousels navigable and understandable; never hide essential
    information inside them.
-   Preserve a clear route from inspiration to room details and booking.

## 3. Design direction

### 3.1 Brand character

The design should communicate:

-   Quiet luxury rather than visual excess.
-   Place-specific identity and a strong sense of destination.
-   Confidence, hospitality, discretion, and attention to detail.
-   A balance between contemporary refinement and local cultural
    context.

Do not use stereotypical or decorative cultural motifs as a substitute
for authentic place-based storytelling.

### 3.2 Suggested design tokens

Treat these as a starting system and tune them against the approved
brand identity.

``` css
:root {
  --color-ink: #202321;
  --color-muted: #6f716d;
  --color-paper: #f7f5f0;
  --color-surface: #ffffff;
  --color-stone: #e8e4dc;
  --color-deep-green: #263d35;
  --color-brass: #a88d61;

  --font-display: "Cormorant Garamond", Georgia, serif;
  --font-body: "Inter", Arial, sans-serif;

  --content-max: 1440px;
  --page-gutter: clamp(20px, 5vw, 88px);
  --section-space: clamp(72px, 9vw, 144px);

  --ease-luxury: cubic-bezier(.22, .61, .36, 1);
  --motion-fast: 180ms;
  --motion-normal: 420ms;
}
```

Typography: - Use a refined display serif for large editorial
headings. - Use a highly legible sans-serif for navigation, body copy,
labels, and controls. - Establish a clear scale: display, section
heading, card heading, body, caption, and micro-label. - Avoid long
all-caps paragraphs. Use uppercase sparingly for small navigation
labels.

Layout: - Use a centered content container with fluid side gutters. -
Build layouts on a consistent spacing scale. - Prefer asymmetric
editorial compositions over repetitive equal-card grids. - Allow
full-bleed photography where it supports the story. - Maintain readable
text widths and comfortable line lengths.

Photography: - Prioritize authentic architecture, guest rooms, terraces,
dining, wellness, service, and destination imagery. - Use
high-resolution landscape imagery for hero and wide editorial
sections. - Use consistent image treatment and focal-point
positioning. - Define responsive image crops rather than stretching
images. - Add meaningful alt text; decorative images should use empty
alt text. - Do not hotlink images from the reference website or scrape
its proprietary media.

## 4. Information architecture

Create a homepage and a scalable property navigation model.

### Primary navigation

Use a compact header with: - Brand mark (original project identity) -
Property or destination selector, if relevant - Main menu trigger -
Itinerary / saved trip entry, if implemented - Language selector, if
multilingual - Primary booking action

### Navigation drawer / mega menu

Organize links into meaningful groups:

-   Overview
-   Rooms & Suites
-   Offers
-   Experiences
-   Dining
-   Spa & Wellness
-   Services & Amenities
-   Family
-   Location
-   Meetings & Events
-   Weddings
-   Contact

Requirements: - Desktop menu may use a wide panel or structured mega
menu. - Mobile menu should become a clear full-height drawer or
overlay. - Support nested items with accessible disclosure controls. -
Include a visible close action and Escape-key support. - Prevent
background scrolling while the mobile drawer is open. - Restore focus to
the menu trigger when it closes. - Every menu item must lead to a real
route or a clearly implemented section.

## 5. Homepage section specification

Build the homepage in the following order. The content and number of
items may change for the target hotel, but preserve the user journey.

### 5.1 Utility bar and header

Purpose: establish identity and provide immediate access to navigation
and booking.

Requirements: - Header is visually light and unobtrusive over the hero
when appropriate. - On scroll, transition to a readable solid or
translucent surface. - Keep the primary booking action recognizable. -
Avoid layout shifts when the header changes state. - Provide hover,
focus, active, and disabled states.

### 5.2 Hero experience

Purpose: create the first emotional impression and establish the
property's location.

Composition: - Full-width, high-impact photograph or short muted
video. - Strong property title and location. - Optional supporting
line. - Primary CTA: "Check Availability" or equivalent. - Secondary
discovery links, such as rooms, dining, or location. - Optional carousel
controls when multiple hero slides are genuinely useful.

Behavior: - Use a restrained overlay to protect text contrast. - Keep
text within a controlled maximum width. - On mobile, use a dedicated
portrait-friendly crop and simplified content placement. - Video must
respect reduced-motion preferences and provide a poster fallback. - Do
not autoplay audio. - Controls must be keyboard accessible and
labeled. - Avoid auto-advancing slides where possible. If auto-advance
is used, provide pause controls and respect reduced motion.

### 5.3 Property introduction

Purpose: explain the hotel's distinctive value in a short editorial
passage.

Use: - Eyebrow or category label. - Descriptive heading. - One concise
paragraph. - Optional text link to the full overview.

Keep the copy specific to the property: location, architecture, views,
hospitality, or access to local experiences. Do not use unsupported
superlatives or invented awards.

### 5.4 Rooms and suites

Purpose: help visitors understand accommodation choices.

Each accommodation card should include: - Image - Room or suite name -
Short factual description - Optional grounded attributes (view, bed
type, occupancy, area) - "View Details" action - "Check Availability"
action when supported

Interaction: - Cards may use a horizontal carousel on desktop, but
remain accessible as a list on mobile. - Provide visible previous/next
controls and a slide count. - Do not make the entire card a nested
collection of conflicting links. - Include a non-carousel way to
discover all room types. - Room details should have a dedicated page or
modal with gallery, features, policies, and booking action.

### 5.5 Featured offers

Purpose: surface relevant packages and seasonal value.

Each offer includes: - Image or restrained visual treatment - Offer
title - Brief explanation - Validity/eligibility information when
known - Terms link - CTA to view or book

Do not fabricate prices, savings, availability, expiry dates, or
restrictions. If the content is unknown, use clearly labeled
placeholders in development and exclude them from production.

### 5.6 Experiences and destination discovery

Purpose: connect the stay with the destination.

Use editorial cards for experiences such as: - Cultural landmarks -
Guided city discovery - River or waterfront experiences - Wellness -
Family activities - Local food and dining

Each item needs a clear title, short description, image, and detail
destination. Use only activities that the property can genuinely
support.

### 5.7 Editorial story carousel

Purpose: create a magazine-like discovery layer.

Suggested story categories: - The destination - Rooms and suites - Local
heritage - Dining - Wellness and relaxation

Each slide contains: - Large image - Small category label - Editorial
heading - Short paragraph - One relevant action

Keep the carousel secondary to the primary navigation. Ensure all
stories remain reachable without relying on timed movement.

### 5.8 Dining feature

Purpose: give food and beverage a prominent discovery path.

Include: - Restaurant or dining image - Section heading - Short
introduction - Restaurant links or a "Explore Dining" CTA - Optional
service details only when verified

A separate dining page can list venues with cuisine, atmosphere,
location, opening hours, and reservation/contact paths. Never invent
operational information.

### 5.9 Footer

Include: - Original brand identity - Address and verified contact
details - Main navigation shortcuts - Contact and location links -
Language selector when supported - Privacy, accessibility, and legal
links - Social links only when official accounts are supplied

The footer should be spacious, legible, and visually quieter than the
hero.

## 6. Booking journey

Booking is a primary conversion path and must be treated as a functional
workflow, not a decorative button.

### Booking entry

Provide a booking panel or dedicated booking route with: - Check-in
date - Check-out date - Number of guests - Number of rooms, if
applicable - Promo or offer code, if supported - Search / Check
Availability action

### Validation

-   Check-out must be after check-in.
-   Guest and room counts must be within the supported range.
-   Clearly identify invalid fields and explain how to fix them.
-   Do not silently change user-entered values.
-   Preserve the selection when the user navigates back from a results
    page.

### Results and booking handoff

If a real booking API or approved booking engine is available: - Pass
validated parameters using its documented contract. - Show loading,
empty, error, and success states. - Keep currency, taxes, fees, and
cancellation terms transparent.

If no booking integration exists: - Build a clearly labeled demo
interaction or link to a supplied booking destination. - Never pretend
to check live availability or confirm a reservation. - Do not collect or
store payment card details in a prototype.

## 7. Responsive behavior

Design mobile-first, then refine at larger breakpoints.

Suggested breakpoints: - Small mobile: 320--374px - Mobile: 375--767px -
Tablet: 768--1023px - Desktop: 1024--1439px - Wide desktop: 1440px+

Rules: - No horizontal page overflow. - Header becomes a compact menu
pattern on mobile. - Hero content remains readable over the image. -
Editorial split layouts stack in a deliberate order. - Card carousels
support touch gestures and visible controls. - Tap targets should be
comfortably sized (aim for 44 × 44 CSS px). - Avoid tiny text and dense
navigation. - Use responsive `srcset`/`sizes` or the framework image
component. - Test portrait and landscape orientations.

## 8. Motion and interaction language

Use motion to clarify state and create a composed experience.

Recommended: - Gentle image reveal or opacity transition on scroll. -
Short menu and modal transitions. - Smooth but not excessive anchor
scrolling. - Subtle button and card hover states. - Cross-fades or
restrained slide transitions.

Avoid: - Large parallax effects that impair usability. - Long entrance
animations that delay content. - Constant movement in the hero. - Scroll
hijacking. - Animations that ignore `prefers-reduced-motion`.

All interactive elements need clear hover, focus-visible, active,
loading, and disabled states.

## 9. React implementation architecture

Use React with TypeScript. Use the existing repository conventions where
they are sound; do not replace a working stack without reason.

Suggested structure:

``` text
src/
  app/
    App.tsx
    routes.tsx
  components/
    layout/
      SiteHeader.tsx
      NavigationDrawer.tsx
      SiteFooter.tsx
    booking/
      BookingPanel.tsx
      BookingFields.tsx
    media/
      HeroMedia.tsx
      ResponsiveImage.tsx
    content/
      SectionHeading.tsx
      EditorialFeature.tsx
      AccommodationCard.tsx
      OfferCard.tsx
      ExperienceCard.tsx
    ui/
      Button.tsx
      Dialog.tsx
      Carousel.tsx
  pages/
    HomePage.tsx
    RoomsPage.tsx
    RoomDetailPage.tsx
    OffersPage.tsx
    DiningPage.tsx
    ExperiencesPage.tsx
    ContactPage.tsx
  data/
    navigation.ts
    accommodations.ts
    offers.ts
    experiences.ts
  styles/
    tokens.css
    global.css
```

### Component rules

-   Build reusable components around stable design patterns.
-   Keep content data separate from presentation.
-   Use typed props and avoid `any`.
-   Use semantic HTML (`header`, `nav`, `main`, `section`, `article`,
    `footer`).
-   Use buttons for actions and links for navigation.
-   Avoid deeply nested conditional rendering.
-   Keep components focused and reasonably small.
-   Use a real router for multi-page navigation.
-   Keep state local unless it is genuinely shared.
-   Do not add dependencies for functionality that can be implemented
    simply and accessibly.

### Data model examples

``` ts
export type Accommodation = {
  id: string;
  slug: string;
  name: string;
  summary: string;
  image: string;
  imageAlt: string;
  features?: string[];
  detailHref: string;
};

export type Offer = {
  id: string;
  title: string;
  summary: string;
  image?: string;
  imageAlt?: string;
  termsHref: string;
  bookingHref?: string;
};

export type Experience = {
  id: string;
  title: string;
  summary: string;
  image: string;
  imageAlt: string;
  href: string;
};
```

Keep content factual and editable through these data objects or a CMS.

## 10. Accessibility requirements

Target WCAG 2.2 AA.

-   Use landmarks and a logical heading hierarchy.
-   Provide a skip-to-content link.
-   Ensure keyboard access to all navigation, carousel, dialog, and
    booking controls.
-   Use visible focus indicators.
-   Provide accessible names for icon-only controls.
-   Ensure sufficient text and control contrast.
-   Do not communicate state through color alone.
-   Associate labels and validation messages with form fields.
-   Announce asynchronous booking status with an appropriate live
    region.
-   Manage focus correctly in dialogs and navigation drawers.
-   Support reduced motion.
-   Provide useful alt text for informative images.
-   Test with keyboard-only navigation and at least one screen reader.

## 11. Performance and technical quality

-   Optimize images and serve modern formats where supported.
-   Use responsive image dimensions and explicit width/height or aspect
    ratio to reduce layout shift.
-   Lazy-load below-the-fold imagery.
-   Prioritize the hero asset and avoid lazy-loading the main LCP image.
-   Keep video payloads optional and provide image fallbacks.
-   Split routes and heavy components where beneficial.
-   Avoid unnecessary client-side JavaScript.
-   Minimize layout shift and cumulative animation costs.
-   Use caching and compression appropriate to the deployment platform.
-   Validate metadata, canonical URLs, Open Graph tags, and page titles.
-   Add structured data only when the information is accurate and
    eligible.

Performance goals (project targets, not guarantees): - Lighthouse
Performance: 90+ - Accessibility: 95+ - Best Practices: 95+ - SEO: 90+ -
Core Web Vitals: aim for good LCP, INP, and CLS on real devices.

## 12. SEO and content requirements

-   Give each route a unique title and meta description.
-   Use one clear H1 per page.
-   Use descriptive internal links rather than generic "click here".
-   Add hotel/local business structured data only with verified facts.
-   Keep image filenames and alt text descriptive.
-   Avoid keyword stuffing.
-   Support localized metadata for each language.
-   If Arabic is supported, implement correct RTL layout, typography,
    date direction, and locale-aware number formatting; do not merely
    right-align the English layout.

## 13. Quality assurance checklist

### Visual fidelity

-   [ ] Overall page rhythm feels editorial and premium.
-   [ ] Typography scale and spacing are consistent.
-   [ ] Image crops and focal points are intentional.
-   [ ] Header and hero composition work at every breakpoint.
-   [ ] Sections have meaningful visual variation.
-   [ ] No generic placeholder gradients or unrelated stock images
    remain.

### UX and functionality

-   [ ] Every navigation item works.
-   [ ] Booking form validates dates and guest counts.
-   [ ] Booking handoff behaves honestly and predictably.
-   [ ] Carousels support keyboard and touch.
-   [ ] Menus and dialogs manage focus correctly.
-   [ ] Empty, error, and loading states are designed.
-   [ ] All CTAs have meaningful destinations.

### Responsive and accessibility

-   [ ] Test at 320px, 375px, 768px, 1024px, 1440px, and a wide desktop
    size.
-   [ ] No horizontal overflow.
-   [ ] Keyboard-only journey is complete.
-   [ ] Focus is visible and not obscured.
-   [ ] Contrast and semantic structure are checked.
-   [ ] Reduced-motion mode is respected.

### Engineering

-   [ ] TypeScript checks pass.
-   [ ] Lint and production build pass.
-   [ ] No broken routes or console errors.
-   [ ] Images have dimensions and appropriate loading priority.
-   [ ] No secrets or API keys are committed.
-   [ ] No booking, price, or availability claims are fabricated.

## 14. Required implementation workflow

Follow this sequence for every project:

1.  **Inspect** the supplied reference and the existing codebase. Record
    page sections, navigation, responsive behavior, typography, color,
    spacing, image treatment, and interactions. If browser inspection is
    unavailable, clearly mark observations that come only from text or
    static captures.
2.  **Map** the user journeys: discover property, compare
    accommodations, explore offers, discover experiences, and begin
    booking.
3.  **Specify** the information architecture, design tokens, responsive
    rules, and component inventory before coding.
4.  **Source** original or licensed assets. Record each asset's source
    and usage rights. Create a coherent art direction.
5.  **Build** shared layout, header, navigation, hero, content sections,
    booking interaction, and footer.
6.  **Populate** the site with verified property content. Keep unknown
    facts as explicit placeholders until confirmed.
7.  **Validate** responsive layouts, accessibility, interaction states,
    and performance.
8.  **Review** the finished site against the reference section by
    section. Fix the largest visual and functional mismatches first.
9.  **Report** what is complete, what is simulated, what needs real
    integrations, and any remaining limitations.

## 15. Definition of done

The task is complete only when:

-   The homepage contains all agreed core sections.
-   Navigation works on desktop and mobile.
-   Accommodation, offers, dining, and experience content is structured
    and navigable.
-   Booking is integrated with an approved destination or clearly marked
    as a prototype.
-   The design is responsive and accessible.
-   Images are optimized and rights-cleared.
-   The production build succeeds without blocking errors.
-   The final review includes screenshots or a route-by-route checklist
    and a list of known limitations.

## 16. Final response format for an implementing agent

When implementation is complete, report:

1.  Pages and sections delivered.
2.  Main components and architecture.
3.  Working interactions and booking integration status.
4.  Responsive and accessibility checks performed.
5.  Performance and build status.
6.  Assets or content still requiring approval.
7.  Known limitations and recommended next steps.

Never claim a feature is complete unless it has been implemented and
tested.
