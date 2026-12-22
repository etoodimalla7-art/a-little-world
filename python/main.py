"""
Fireworks to ASCII Rose — Standalone Python + Pygame Generative Animation.

One continuous seamless sequence:
  1. Quiet nearly-black night sky with twinkling ASCII stars
  2. Spectacular colorful ASCII fireworks with trails, sparks & varied depths
  3. Those EXACT same particles swirl & morph directly into a large luminous rose
     (curled center, layered red & pink petals, stem, calyx, veined leaves)
  4. Gentle breathing hold
  5. Romantic message typed character-by-character at the bottom

Controls:
  SPACE  - Replay from the beginning
  F11    - Toggle fullscreen
  ESC    - Quit
"""

from __future__ import annotations

import math
import random
import sys
from typing import Dict, List, Tuple

import pygame

import config
from fireworks import FireworksShow, Particle, brightness_char
from rose import RoseTarget, generate_rose_targets

Color = Tuple[int, int, int]


def lerp_color(a: Color, b: Color, t: float) -> Color:
    t = max(0.0, min(1.0, t))
    return (
        int(a[0] + (b[0] - a[0]) * t),
        int(a[1] + (b[1] - a[1]) * t),
        int(a[2] + (b[2] - a[2]) * t),
    )


def ease_in_out_cubic(t: float) -> float:
    if t < 0.5:
        return 4 * t * t * t
    return 1 - ((-2 * t + 2) ** 3) / 2


class GlyphCache:
    """Caches rendered ASCII glyph surfaces for silky 60 FPS on normal Windows laptops."""

    def __init__(self, font_small: pygame.font.Font, font_base: pygame.font.Font, font_big: pygame.font.Font):
        self.fonts = {
            0: font_small,
            1: font_base,
            2: font_big,
        }
        self._cache: Dict[Tuple[int, str, Tuple[int, int, int]], pygame.Surface] = {}

    def get(self, size_bucket: int, char: str, color: Color) -> pygame.Surface:
        # Quantize colors slightly so cache stays tiny and blazing fast
        q = (color[0] & 0xF8, color[1] & 0xF8, color[2] & 0xF8)
        key = (size_bucket, char, q)
        surf = self._cache.get(key)
        if surf is None:
            surf = self.fonts[size_bucket].render(char, True, q)
            self._cache[key] = surf
        return surf


def build_font(size: int) -> pygame.font.Font:
    for name in config.FONT_CANDIDATES:
        path = pygame.font.match_font(name, bold=True)
        if path:
            return pygame.font.Font(path, size)
    return pygame.font.SysFont(None, size, bold=True)


def make_sky_gradient(width: int, height: int) -> pygame.Surface:
    surf = pygame.Surface((width, height))
    for y in range(height):
        t = y / max(1, height - 1)
        c = lerp_color(config.BG_TOP, config.BG_BOTTOM, t ** 1.35)
        pygame.draw.line(surf, c, (0, y), (width, y))
    return surf


def make_glow_dot(radius: int, color: Color, alpha: int = 75) -> pygame.Surface:
    surf = pygame.Surface((radius * 2, radius * 2), pygame.SRCALPHA)
    for r in range(radius, 0, -2):
        f = 1.0 - (r / radius)
        a = int(alpha * (f ** 1.8))
        pygame.draw.circle(surf, (*color, a), (radius, radius), r)
    return surf


class AnimationApp:
    def __init__(self) -> None:
        pygame.init()
        flags = pygame.DOUBLEBUF | (pygame.FULLSCREEN if config.FULLSCREEN else pygame.RESIZABLE)
        self.screen = pygame.display.set_mode((config.WINDOW_WIDTH, config.WINDOW_HEIGHT), flags)
        pygame.display.set_caption(config.WINDOW_TITLE)

        self.width, self.height = self.screen.get_size()
        self.clock = pygame.time.Clock()
        self.fullscreen = config.FULLSCREEN

        self.font_small = build_font(max(10, config.BASE_FONT_SIZE - 4))
        self.font_base = build_font(config.BASE_FONT_SIZE)
        self.font_big = build_font(config.BASE_FONT_SIZE + 4)
        self.font_msg = build_font(config.MESSAGE_FONT_SIZE)
        self.font_hint = build_font(12)
        self.glyphs = GlyphCache(self.font_small, self.font_base, self.font_big)

        self.sky_surface = make_sky_gradient(self.width, self.height)
        self.rose_halo = make_glow_dot(210, (255, 76, 128), alpha=52)
        self.stem_halo = make_glow_dot(140, (60, 195, 118), alpha=32)

        self.fireworks = FireworksShow(self.width, self.height)
        self.stars: List[Tuple[float, float, str, Color, float, float]] = []
        self.morph_particles: List[Particle] = []
        self.morph_starts: List[Tuple[float, float, Color]] = []
        self.elapsed = 0.0
        self.next_launch_at = config.NIGHT_INTRO_END
        self.morph_initialized = False

        self._init_stars()

    def _init_stars(self) -> None:
        rng = random.Random(7)
        self.stars.clear()
        star_colors = [
            (242, 238, 255),
            (208, 196, 255),
            (255, 224, 185),
            (180, 235, 240),
        ]
        for _ in range(config.STAR_COUNT):
            self.stars.append(
                (
                    rng.random(),
                    rng.random() * 0.88,
                    rng.choice((".", ":", "+", "*")),
                    rng.choice(star_colors),
                    rng.uniform(0, math.tau),
                    rng.uniform(0.9, 2.4),
                )
            )

    def replay(self) -> None:
        self.elapsed = 0.0
        self.next_launch_at = config.NIGHT_INTRO_END
        self.morph_initialized = False
        self.morph_particles.clear()
        self.morph_starts.clear()
        self.fireworks.reset()

    def _begin_morph(self) -> None:
        self.morph_initialized = True
        cx = self.width * 0.5
        cy = self.height * 0.34
        radius = min(self.width, self.height) * 0.165
        targets: List[RoseTarget] = generate_rose_targets(cx, cy, radius)

        # Reuse the EXACT firework sparks + captured embers!
        pool = self.fireworks.harvest_all_particles_for_morph()
        random.shuffle(pool)

        # Match pool size seamlessly to rose target count (split bright embers gently if needed)
        while len(pool) < len(targets):
            if pool:
                src = random.choice(pool)
                ang = random.uniform(0, math.tau)
                pool.append(
                    Particle(
                        x=src.x + math.cos(ang) * random.uniform(6, 24),
                        y=src.y + math.sin(ang) * random.uniform(6, 24),
                        vx=0.0,
                        vy=0.0,
                        color=src.color,
                        char=src.char,
                        morphing=True,
                    )
                )
            else:
                pool.append(
                    Particle(
                        x=random.uniform(0.1, 0.9) * self.width,
                        y=random.uniform(0.1, 0.7) * self.height,
                        vx=0.0,
                        vy=0.0,
                        color=(255, 130, 175),
                        char="*",
                        morphing=True,
                    )
                )

        # Assign every rose target to a live firework particle (closest-ish radial sorting looks gorgeous)
        self.morph_particles = []
        self.morph_starts = []
        for idx, tgt in enumerate(targets):
            p = pool[idx]
            p.tx = tgt.x
            p.ty = tgt.y
            p.target_char = tgt.char
            p.target_color = tgt.color
            p.target_scale = tgt.scale
            p.morph_delay = tgt.morph_delay
            p.phase = tgt.phase
            p.group = tgt.group
            self.morph_particles.append(p)
            self.morph_starts.append((p.x, p.y, p.color))

        # Extra firework sparks drift gently away as fading night embers
        for extra in pool[len(targets):len(targets) + 180]:
            extra.tx = extra.x + random.uniform(-120, 120)
            extra.ty = max(20, extra.y - random.uniform(80, 260))
            extra.target_char = "."
            extra.target_color = (165, 145, 195)
            extra.target_scale = 0.65
            extra.morph_delay = random.uniform(0.0, 0.9)
            extra.phase = random.uniform(0, math.tau)
            extra.group = "ambient"
            self.morph_particles.append(extra)
            self.morph_starts.append((extra.x, extra.y, extra.color))

    def _draw_stars(self) -> None:
        t = self.elapsed
        for sx, sy, ch, col, phase, spd in self.stars:
            tw = 0.25 + 0.75 * (0.5 + 0.5 * math.sin(t * spd + phase))
            c = (int(col[0] * tw), int(col[1] * tw), int(col[2] * tw))
            surf = self.glyphs.get(0, ch, c)
            self.screen.blit(surf, (sx * self.width, sy * self.height))

    def _draw_fireworks(self) -> None:
        for p in self.fireworks.particles + self.fireworks.captured_embers:
            progress = min(1.0, p.life / max(0.01, p.max_life))
            fade = max(0.18 if p.gravity == 0.0 else 0.0, 1.0 - (progress ** 1.35))

            # Glowing trails
            for ti, (tx, ty) in enumerate(p.trail):
                tf = ((ti + 1) / (len(p.trail) + 1)) * fade * 0.45
                if tf < 0.05:
                    continue
                tc = (int(p.color[0] * tf), int(p.color[1] * tf), int(p.color[2] * tf))
                ts = self.glyphs.get(0, "|" if p.is_rocket else ".", tc)
                self.screen.blit(ts, (tx - ts.get_width() // 2, ty - ts.get_height() // 2))

            ch = "^" if p.is_rocket else brightness_char(fade)
            col = (int(p.color[0] * fade), int(p.color[1] * fade), int(p.color[2] * fade))
            bucket = 2 if p.depth > 1.02 else (1 if p.depth > 0.78 else 0)
            gs = self.glyphs.get(bucket, ch, col)
            self.screen.blit(gs, (p.x - gs.get_width() // 2, p.y - gs.get_height() // 2))

    def _draw_morph_and_rose(self) -> None:
        t_since = self.elapsed - config.MORPH_START
        hold_time = max(0.0, t_since - config.MORPH_DURATION)

        # Soft luminous rose glow blooming smoothly as petals assemble
        glow_alpha = min(1.0, max(0.0, (t_since - 0.8) / 3.4))
        if glow_alpha > 0.02:
            cx = int(self.width * 0.5)
            cy = int(self.height * 0.34)
            self.rose_halo.set_alpha(int(255 * glow_alpha * (0.9 + 0.1 * math.sin(hold_time * 1.6))))
            self.screen.blit(
                self.rose_halo,
                (cx - self.rose_halo.get_width() // 2, cy - self.rose_halo.get_height() // 2),
            )

            self.stem_halo.set_alpha(int(210 * glow_alpha))
            self.screen.blit(
                self.stem_halo,
                (
                    cx - self.stem_halo.get_width() // 2,
                    int(self.height * 0.62) - self.stem_halo.get_height() // 2,
                ),
            )

        for i, p in enumerate(self.morph_particles):
            sx, sy, start_col = self.morph_starts[i]
            local_t = (t_since - p.morph_delay) / max(0.2, config.MORPH_DURATION - p.morph_delay * 0.45)
            k = max(0.0, min(1.0, local_t))
            e = ease_in_out_cubic(k)

            # Gentle swirling arc so particles curve organically into place
            swirl_amp = (1.0 - e) * math.sin(k * math.pi) * 68.0
            swirl_ang = p.phase + k * 2.2
            bx = sx + (p.tx - sx) * e + math.cos(swirl_ang) * swirl_amp
            by = sy + (p.ty - sy) * e + math.sin(swirl_ang) * swirl_amp * 0.72

            # Delicate living motion once assembled
            if k >= 0.99:
                sway = math.sin(self.elapsed * 1.1 + p.phase * 0.35)
                if p.group in ("core", "petal"):
                    bx += sway * 2.8
                    by += math.cos(self.elapsed * 1.3 + p.phase * 0.5) * 1.6
                elif p.group in ("stem", "leaf", "sepal"):
                    bx += math.sin(self.elapsed * 1.05 + p.phase * 0.4) * 2.2
                elif p.group == "ambient":
                    bx += math.sin(self.elapsed * 0.6 + p.phase) * 14.0
                    by += math.cos(self.elapsed * 0.8 + p.phase) * 10.0

            col = lerp_color(start_col, p.target_color, e)
            if p.group == "ambient":
                fade = 0.25 + 0.3 * (0.5 + 0.5 * math.sin(self.elapsed * 1.6 + p.phase))
                col = (int(col[0] * fade), int(col[1] * fade), int(col[2] * fade))
            elif k >= 0.99:
                shimmer = 0.86 + 0.14 * math.sin(self.elapsed * 2.2 + p.phase)
                col = (
                    min(255, int(col[0] * shimmer)),
                    min(255, int(col[1] * shimmer)),
                    min(255, int(col[2] * shimmer)),
                )

            ch = p.target_char if k > 0.52 else p.char
            bucket = 2 if p.target_scale > 1.05 else (1 if p.target_scale > 0.86 else 0)
            gs = self.glyphs.get(bucket, ch, col)
            self.screen.blit(gs, (bx - gs.get_width() // 2, by - gs.get_height() // 2))

    def _draw_message(self) -> None:
        if self.elapsed < config.MESSAGE_DELAY:
            return
        chars = int((self.elapsed - config.MESSAGE_DELAY) * config.TYPE_CHARS_PER_SEC)
        visible = config.ROMANTIC_MESSAGE[:chars]
        done = chars >= len(config.ROMANTIC_MESSAGE)

        # Wrap neatly into centered lines if the window is narrow
        max_w = max(220, self.width - 64)
        words = visible.split(" ")
        lines: List[str] = []
        current = ""
        for word in words:
            candidate = word if not current else f"{current} {word}"
            if self.font_msg.size(candidate)[0] <= max_w:
                current = candidate
            else:
                if current:
                    lines.append(current)
                current = word
        if current or not lines:
            lines.append(current)

        line_h = self.font_msg.get_linesize() + 4
        start_y = int(self.height * 0.85) - (len(lines) - 1) * (line_h // 2)
        last_x = self.width // 2
        last_w = 0
        last_y = start_y

        for idx, line in enumerate(lines):
            surf = self.font_msg.render(line, True, config.MESSAGE_COLOR)
            lx = (self.width - surf.get_width()) // 2
            ly = start_y + idx * line_h
            self.screen.blit(surf, (lx, ly))
            last_x, last_w, last_y = lx, surf.get_width(), ly

        if not done and int(self.elapsed * 2.4) % 2 == 0:
            cur = self.font_msg.render("_", True, config.CURSOR_COLOR)
            self.screen.blit(cur, (last_x + last_w + 3, last_y))

        if done:
            hint = self.font_hint.render("SPACE  rejouer   ·   ESC  quitter", True, config.HINT_COLOR)
            self.screen.blit(hint, ((self.width - hint.get_width()) // 2, self.height - 30))

    def run(self) -> None:
        running = True
        while running:
            dt = min(0.05, self.clock.tick(config.TARGET_FPS) / 1000.0)
            self.elapsed += dt

            for event in pygame.event.get():
                if event.type == pygame.QUIT:
                    running = False
                elif event.type == pygame.KEYDOWN:
                    if event.key == pygame.K_ESCAPE:
                        running = False
                    elif event.key == pygame.K_SPACE:
                        self.replay()
                    elif event.key == pygame.K_F11:
                        self.fullscreen = not self.fullscreen
                        flags = pygame.DOUBLEBUF | (pygame.FULLSCREEN if self.fullscreen else pygame.RESIZABLE)
                        size = (0, 0) if self.fullscreen else (config.WINDOW_WIDTH, config.WINDOW_HEIGHT)
                        self.screen = pygame.display.set_mode(size, flags)
                        self.width, self.height = self.screen.get_size()
                        self.sky_surface = make_sky_gradient(self.width, self.height)
                        self.fireworks.resize(self.width, self.height)
                        self.replay()
                elif event.type == pygame.VIDEORESIZE and not self.fullscreen:
                    self.width, self.height = event.w, event.h
                    self.screen = pygame.display.set_mode((self.width, self.height), pygame.RESIZABLE | pygame.DOUBLEBUF)
                    self.sky_surface = make_sky_gradient(self.width, self.height)
                    self.fireworks.resize(self.width, self.height)

            # Fireworks sequence phase
            if not self.morph_initialized:
                if config.NIGHT_INTRO_END <= self.elapsed <= config.FIREWORKS_END:
                    if self.elapsed >= self.next_launch_at:
                        self.fireworks.launch_rocket()
                        if self.elapsed > 4.2 and random.random() > 0.48:
                            self.fireworks.launch_rocket()
                        gap = 0.58 if self.elapsed > 6.2 else random.uniform(0.75, 1.15)
                        self.next_launch_at = self.elapsed + gap

                self.fireworks.update(dt, capture_for_morph=self.elapsed > 5.0)

                if self.elapsed >= config.MORPH_START:
                    self._begin_morph()

            # Render frame
            self.screen.blit(self.sky_surface, (0, 0))
            self._draw_stars()
            if not self.morph_initialized:
                self._draw_fireworks()
            else:
                self._draw_morph_and_rose()
            self._draw_message()

            pygame.display.flip()

        pygame.quit()
        sys.exit(0)


if __name__ == "__main__":
    AnimationApp().run()
