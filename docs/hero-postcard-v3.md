# Coastal postcard hero — v3

Generated with the built-in imagegen tool on 2026-11-17. Reference direction: the user's two postcard photos (cream stationery, editorial type, grainy artwork and postal markings) plus the existing Syrena lighthouse hero. The card's print is typeset into canvas textures using the site's local Thunder font; controls and an accessible reading version remain HTML.

## Assets

- `public/images/hero/hero-coast-v3.webp`: 1600px-wide background, quality 84.
- `public/images/hero/hero-coast-v3-mobile.webp`: 756 × 940 left coastal crop for narrow screens, quality 82.
- `public/images/hero/postcard-coast-v3.webp`: 1200 × 800 print, quality 80.

Original assets were retained. Generated PNGs remain at their source locations.

## hero-coast-v3

Source: `C:\Users\Admin\.codex\generated_images\01a1b670-b9c8-7442-840b-0512d97aafa4\exec-7dc91d6e-3808-4d8c-aacf-fbe8936986a1.png`

Prompt:

Use case: stylized-concept. Asset: full-bleed wide 16:9 background for Syrena creative studio website, behind a large cream postcard in the center. Generate a quiet atmospheric coastal photograph interpreted as a vintage grainy art print. Deep navy sea in lower half, powder-blue mist and muted blue sky above, tiny white and navy striped lighthouse on a rocky breakwater at the FAR LEFT edge around 20% height. Horizon in upper third. Very restrained butter-yellow glow in the distant sky, no sunset orange. Soft optical blur and fine analog film grain, diffuse natural light, serene and tactile, not a digital painting. Broad empty blue water and haze across central 65% so a postcard will be legible over it. Sea becomes dark navy #091e39 toward bottom, upper sky muted blue #779ee8. Palette navy, powder blue, cream, tiny butter accent. No text, no letters, no cards, no frames, no logos, no foreground objects. Wide landscape composition.

## postcard-coast-v3

Source: `C:\Users\Admin\.codex\generated_images\01a1b670-b9c8-7442-840b-0512d97aafa4\exec-11fc2e66-fda4-4be7-84dd-38fa88b00874.png`

Prompt:

Use case: stylized-concept. Asset: landscape 3:2 photographic art print for the front face of a Syrena studio postcard. A dreamy close coastal view of a small striped cream and navy lighthouse on a rocky headland at right, powder-blue sea with soft cobalt waves, wispy coastal grasses and a few muted coral flowers softly out of focus at bottom left. Intentionally tactile vintage printed photograph, coarse warm paper grain, slightly soft focus, subtle halftone and imperfect faded ink, poetic and sophisticated art-school postcard aesthetic. Strong blue and cream palette: #092039 navy, #3653df cobalt, #b7d2e8 powder blue, #f7efdc cream, restrained butter-yellow sunlight and tiny coral botanical accent. Soft sun at upper left, light airy sky above water, visual depth. Entire image is artwork edge to edge, no border, no postcard mockup, no typography, no letters, no logos. The design will have separate live typography outside this image. Keep recognizable coastal shapes, not abstract.

## Implementation

`HeroPostcard` dynamically loads a real Three.js scene (`postcardStage.js`) when visible. The latest revision uses a substantially thicker beveled edge, four visible paper strata, bowed printed faces, a raised postage stamp and an embossed title bump map. Physical paper materials, directional lighting and a cast shadow respond to its orientation. `postcardTextures.js` lays out landscape and portrait versions from the same approved artwork and typography.

GSAP drives the entrance and lifted flips of the Three.js object. The card floats and rocks continuously while visible, and pointer movement adds a stronger tilt. Horizontal dragging rotates it through either face; release velocity selects the nearest front/back resting orientation. Clicking or tapping the actual model flips it through raycast hit testing. Vertical touch gestures continue to scroll the page. The Flip button remains available to keyboard users; Reset view and Escape return to the front.

The GSAP timeline is manually advanced by the renderer's visible-scene clock, so both animation and GPU work pause offscreen or in a hidden tab. Animation duration uses elapsed time independently of the clamped pointer interpolation step, keeping flips timely on slower renderers. Camera distance fits the transformed model corners through a full rotation. Pixel ratio is capped at 1.75, and timelines, meshes, materials, textures and event listeners are disposed on unmount. Reduced motion starts with a still model and immediate flips; the explicit Play motion button can opt into animation. Pause motion also stops rendering until another interaction needs a frame.

WebGL initialization failure or context loss shows a readable HTML postcard with the same flip and navigation controls, plus a quiet status identifying that the 3D view is unavailable. The full note is also available in an HTML disclosure beneath the 3D version. The contact CTA remains outside the card.

The previous `PostCard3D` files remain in the repository; Home now imports `HeroPostcard`. Other homepage sections were preserved.

## Three.js verification

- Production build and targeted Oxlint checks pass.
- Edge with software WebGL: both faces at desktop, tablet, 390 and 320px; no horizontal page overflow.
- The v4 desktop check compares rendered motion, counts WebGL draw calls for pause/play, and exercises drag-to-reverse, click-the-model flip, keyboard Enter/Escape, reset and interrupted turns.
- Mobile touch emulation checks horizontal rotation, tapping the model, native vertical scrolling, offscreen pause/resume and navigation. Native implicit touch capture transfers from the canvas to the drag host without cancelling the gesture.
- WebGL disabled: HTML front/back, flip control and readable note pass at 320px.

These checks use browser emulation, not physical-device GPU testing. Local QA scripts, screenshots and a screencast with browser frame timestamps are in the ignored `.project-player.local` directory.

