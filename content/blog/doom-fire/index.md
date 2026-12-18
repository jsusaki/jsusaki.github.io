+++
title = "Doom Fire"
date = 2026-11-30
summary = "The PSX Doom fire effect in C and SDL3: a grid of heat values, a 37-colour palette and one rule."
repo = "https://github.com/jsusaki/doom_fire"
+++

This is the fire in the title screen of PSX Doom. It seems as a fluid dynamics, but it is a grid of numbers with one rule applied to every cell every frame. 
This is implemented in C99 with [SDL3](https://wiki.libsdl.org/SDL3/FrontPage), following Fabien Sanglard's, [How DOOM fire was done](https://fabiensanglard.net/doom_fire_psx).

![Doom fire, scarlet rot palette](cover.gif)

## Heat and palette

The fire is a grid of `FIRE_W * FIRE_H` heat values, one byte per cell, stored row by row:

```c
u8 fire_pixels[FIRE_W * FIRE_H]; // cell (x, y) is fire_pixels[y * FIRE_W + x]
```

A heat runs from 0 (cold) to 36 (hottest), and is used directly as an index into a 37-colour palette. The original Doom palette goes from black through red, orange and yellow to white:

```c
static const u32 fire_palette[37] = {
    0x070707, 0x1F0303, 0x2F0C03, 0x470B03, 0x571403, 0x671C03, 0x771C03,
    0x8F2403, 0x9F2C03, 0xAF3C03, 0xBF4403, 0xC74403, 0xDF4C03, 0xDF5403,
    0xDF5403, 0xD75D03, 0xD75D03, 0xD76206, 0xCF6B06, 0xCF7306, 0xCF7B06,
    0xCF820A, 0xC7820A, 0xC78B0A, 0xC7920D, 0xBF9B0D, 0xBF9B0D, 0xBFA311,
    0xBFA311, 0xBFAC14, 0xB7AD14, 0xB7B714, 0xB7B718, 0xCFCF37, 0xDFDF58,
    0xEFEF7A, 0xFFFFFF
};
```

Row 0 is the top of the screen; the bottom row is the fire source.

## The algorithm

### 1. Initialize

The bottom row is set to maximum heat, everything else to 0:

```c
for (s32 i = 0; i < FIRE_W * FIRE_H; i++)
    fire_pixels[i] = 0;

for (s32 i = 0; i < FIRE_W; i++)
    fire_pixels[(FIRE_H - 1) * FIRE_W + i] = 36;
```

### 2. Spread

Each frame, every cell copies its heat into the row above, shifted sideways by a random amount. The same random number decides whether the heat drops by one on the way up, so the flame cools as it rises and fades to black:

```c
for (s32 x = 0; x < FIRE_W; x++)
{
    for (s32 y = 1; y < FIRE_H; y++)
    {
        u8  src      = fire_pixels[y * FIRE_W + x];
        s32 rand_idx = (s32)(xorshift32() % (u32)flame_spread); // 0 .. flame_spread - 1
        s32 dst_x    = x - rand_idx + wind;                     // flicker, pushed by the wind
        if (dst_x < 0 || dst_x >= FIRE_W) continue;             // off screen
        u8  decay    = rand_idx & 1;                            // cool by 1 on odd numbers
        fire_pixels[(y - 1) * FIRE_W + dst_x] = src > decay ? src - decay : 0;
    }
}
```

- `wind` pushes the flames left or right.
- `flame_spread` sets how far they jitter sideways.
- The random numbers come from a [xorshift](https://en.wikipedia.org/wiki/Xorshift) generator: three shifts and three XORs, cheap enough to call for every cell.

### 3. Render

Each cell's heat is looked up in the palette and written to a framebuffer, which SDL uploads to a texture and scales up with nearest-neighbour filtering, so the pixels stay sharp:

```c
for (s32 y = 0; y < FIRE_H; y++)
    for (s32 x = 0; x < FIRE_W; x++)
        set_pixel(x, y, fire_palette[fire_pixels[y * FIRE_W + x]]);
```

That is the whole effect. The shape of the flames, the tongues breaking off and the flicker all come from that one random shift and decay.

## Palettes

Besides the original, I added three palettes of my own, switched with keys 1–4: *doom*, *ibis* (black to crimson to pale pink), *teal* (black through sea green to lavender) and *scarlet rot* (black to scarlet to pale rose). The fire above uses scarlet rot. Each strip runs from heat 0 on the left to 36 on the right:

![The four palettes, heat 0 to 36](palettes.png)

## Controls

| Key | Action |
|---|---|
| TAB | start/stop the fire |
| LEFT / RIGHT | wind |
| UP / DOWN | flame spread |
| SPACE | reset |
| 1–4 | palette |
| ESC | quit |

## Build and run

It needs [CMake](https://cmake.org/download) 3.24 or newer and a C compiler. CMake uses an installed SDL3 if it finds one, and otherwise downloads and builds it.

```sh
./build.sh run    # Linux
.\build run       # Windows
```

## References

- [How DOOM fire was done](https://fabiensanglard.net/doom_fire_psx), Fabien Sanglard
- [Game Engine Black Book: DOOM](https://fabiensanglard.net/gebbdoom), Fabien Sanglard
- [DOOM source code](https://github.com/id-Software/DOOM), id Software
