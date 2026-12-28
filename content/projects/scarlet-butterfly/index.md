+++
title = "Scarlet Butterfly"
date = 2026-12-28
summary = "A small game about falling, metamorphosis and rebirth."
toc = false # the game is wider than the text
+++

A girl in a black cloak with long scarlet hair walks to the edge of a cliff at sunset and takes a leap of faith. She dives into an abyss, a lotus closes around her, and she is reborn with the wings of a butterfly. Where she lands, flowers bloom. Then it all fades, and she leaps again.

{{< game >}}

It needs a keyboard and about 3 MB. You can also [play it in the full window](play/index.html).

## Controls

| Key | |
|:-|:-|
| A, D or ←, → | Walk, and steer in flight |
| W, ↑ or Space | Leave the lotus, and rise in flight |
| S or ↓ | Sink in flight |
| Space | Jump |
| Tab | Another set of wings |

At the edge she stops. Hold on towards the drop and she lets herself go.

## Design

It is a short, quiet experience, not a challenge: there is no score and no way to lose. A lap takes about two minutes and follows a wave. She falls from sunset into the dark, and rises again to the dawn.

- **Pixel art in 32 colours.** Scarlet is kept for her, her flowers and her butterflies.
- **A sky that is computed, not painted.** Clouds, light and shadow are drawn anew in every frame, and time passes as she moves.
- **Hair and cloak that move by themselves.** They are simulated, so they answer to her steps, the wind and the fall.

Started for PROCJAM 2025. Written in C++ with SDL3, and built for the browser with Emscripten.
