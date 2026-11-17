# Service poster carousel

The homepage's ServiceCarousel now uses a curved CSS 3D arrangement animated with GSAP. All six original poster images, titles, descriptions, feature lists, colors and `/services` links remain unchanged. This is a local component update; the hero postcard, project console and other sections are outside its scope.

`useOrbitCarousel.js` maps a continuous offset to positions on a circular arc. The central card faces forward; neighboring cards rotate and recede. The six DOM cards are reused without cloned links or duplicate IDs. The farthest card fades out before wrapping to the opposite end. The entrance spreads outward from the central poster; the existing paper tilt and hover treatment remain on an inner element so they do not compete with the carousel transform.

Mouse/touch dragging moves the arc directly. Release velocity supplies bounded momentum, and GSAP eases to a centered card. Horizontal trackpad gestures and Shift-wheel also move the carousel. Vertical touch and wheel gestures remain page scrolling. Pointer capture transfers from a link to the track only once a horizontal drag starts, and the resulting click is suppressed so a swipe cannot navigate.

Left/Right keys loop through the services; Home/End select the first/last. Keyboard focus follows a selected link after its transition. The range control selects any service, and its accessible value includes the service name. Only the centered link enters the tab sequence; hidden cards are inert. The settled counter announces the selected service. Reduced motion disables the entrance, rotation and animated transitions. Active GSAP transitions pause outside the viewport or in a hidden tab.

Responsive sizing preserves the complete card contents, using the tallest natural poster to reserve track height. Desktop displays a wide arc; phones display a readable central poster with neighboring edges. No WebGL renderer or replacement raster artwork is needed, so text and links remain native HTML.

## Verification

- Production build and targeted lint.
- Browser layout checks at 1440, 1024, 768, 390 and 320px, including complete card contents and no page overflow.
- Forward/backward wrapping, keyboard focus, range selection, reduced motion, drag click suppression and Services navigation.
- Mobile touch rotation, vertical scrolling, fresh-tap navigation, and horizontal/vertical trackpad gestures.
- The browser's scroll anchoring may adjust absolute scrollY as other page assets load; horizontal-swipe tests verify that the carousel stays at the same viewport position.
- Motion recording and screenshots are in the ignored `.project-player.local` directory. Tests use browser emulation, not physical phone hardware.
