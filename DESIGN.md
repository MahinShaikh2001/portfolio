# Field drawings

**Mohamad Mahin Shaikh · applied AI and ML engineering**

A visitor should be able to identify the engineer, open evidence of an implementation, and download the résumé in the first few seconds. The visual reference is a technical drawing placed beside an engineer’s working notes. Give the subject, drawing and evidence room to breathe.

## Typography

- Use the bundled Space Grotesk variable for names and headings. Weight 600–700, tracking −0.04em to −0.065em, line height 1.00–1.17. Size the personal name first, the occupation second. Keep one H1 per route.
- Inter for body and navigation. Body 16–18px at 1.55–1.65 leading. Limit prose to 64–70 characters per line. Use JetBrains Mono for dimensions, controls that describe units, short technical captions and dates, 12–14px. Sentence case for instructions.
- State the problem first. Describe the decision, the alternative and why it mattered. Use only documented numbers. Keep illustrative traces, simulated workflows and employer work distinct.

## Ink and paper

Graphite background #0a0d11, raised surface #11171e, text #f1f4f8, secondary #bdc8d4, signal #84c5ff. Light theme uses paper #f6f7f8, white surfaces, ink #101720, secondary #394656, signal #124eb4. Keep fine rules quiet and use saturated blue for actions and diagram geometry. Use amber solely for exceptions. Text contrast target 4.5:1 or better. Check each theme against the actual surface it sits on.

## Layout and geometry

- Align the navigation, introduction, case index and footer on a centred shell with fluid gutters of 18–88px. Split copy and drawing at 860px when both remain legible. Keep first actions above the drawing on phones.
- Use a 4px spacing base. 8–12px between related items, 16–24px between paragraphs and actions, 32–48px between information groups, 48–96px between sections.
- Use ruled rows for comparable work, a large figure for the featured implementation and bounded surfaces for tools that accept input. Prefer 4–8px corners for controls and 8–12px for tools. Reserve pills for state or grouped preference controls.
- A project entry carries its actual name, a concise account of the technical decision, and a link to the evidence. Search and filters stay usable without hovering. Long tables scroll locally.

## Interaction and motion

Keep real links, native buttons, visible focus and keyboard access. Prefer 44px primary touch targets. Label external links and download actions. Reuse native dialogs with Escape, focus restoration and distinct names. Indicate active, pending, paused, unavailable and error states in text as well as colour.

One primary visualisation per viewport. A floor plan connects the introduction to computer vision. Its layers distinguish input geometry and detected walls. Keep the alternative neural views, keyboard controls, pointer feedback and a visible pause control. Pause offscreen or in a hidden tab. A reduced-motion preference shows a complete still state. Use 140–220ms colour/transform changes for feedback and direct control changes, with no delay before visitors can read, scroll or click. Keep case animations tied to workflow state. Avoid perpetual image zoom, decorative sweeps across text, moving skill lists and entrance choreography.

## Verification

Inspect widths 360, 390, 768, 1024, 1440 and 1920, including both colour schemes and reduced motion. Run the project tests, keyboard checks and axe on representative routes. Compare production Lighthouse runs under matching conditions. Keep canonical URLs, structured data, project paths, mail links and the supplied résumé intact.
