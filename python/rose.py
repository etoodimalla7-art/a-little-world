"""
Procedural mathematical generator for the luminous ASCII rose target coordinates.
Every target point holds its position, character, RGB color, scale, and reveal delay
so fireworks particles visibly swirl into the curled center, layered petals, stem, and leaves.
"""

from __future__ import annotations

import math
import random
from dataclasses import dataclass
from typing import List, Tuple

import config

Color = Tuple[int, int, int]


@dataclass
class RoseTarget:
    x: float
    y: float
    char: str
    color: Color
    scale: float
    group: str          # "core", "petal", "sepal", "stem", "leaf"
    morph_delay: float  # Staggered assembly order (seconds)
    phase: float        # Gentle breathing offset


def _blend(a: Color, b: Color, t: float) -> Color:
    t = max(0.0, min(1.0, t))
    return (
        int(a[0] + (b[0] - a[0]) * t),
        int(a[1] + (b[1] - a[1]) * t),
        int(a[2] + (b[2] - a[2]) * t),
    )


def generate_rose_targets(cx: float, cy: float, radius: float) -> List[RoseTarget]:
    """
    Build a large, lush, layered ASCII rose centered at (cx, cy).
    Returns deterministic-looking organic botanical target positions.
    """
    rng = random.Random(42)
    targets: List[RoseTarget] = []

    # 1. Curled spiral inner center (tight golden-angle velvet folds)
    core_count = 96
    golden = 2.39996323
    for i in range(core_count):
        f = i / max(1, core_count - 1)
        r = radius * 0.34 * math.sqrt(f)
        angle = i * golden
        swirl = r * (0.9 + 0.16 * math.sin(angle * 3.0 + f * 7.0))
        x = cx + math.cos(angle) * swirl * 1.04
        y = cy - radius * 0.08 + math.sin(angle) * swirl * 0.88

        # Deeper velvet shadows in folds, bright rosy highlights on spiral crests
        crest = 0.5 + 0.5 * math.sin(f * 15.0 + angle)
        if f < 0.25:
            color = _blend(config.ROSE_DEEP, config.ROSE_CORE, crest * 0.65)
            char = "@" if crest > 0.55 else "#"
        elif f < 0.65:
            color = _blend(config.ROSE_RED, config.ROSE_HIGHLIGHT, crest * 0.72)
            char = rng.choice(("@", "#", "%", "&")) if crest > 0.4 else rng.choice(("o", "*", "+"))
        else:
            color = _blend(config.ROSE_RED, config.ROSE_PINK, crest)
            char = "%" if crest > 0.5 else "o"

        targets.append(
            RoseTarget(
                x=x,
                y=y,
                char=char,
                color=color,
                scale=1.08 - f * 0.1,
                group="core",
                morph_delay=f * 0.55,
                phase=angle,
            )
        )

    # 2. Five overlapping layered petal tiers (sculpted cupped rose petals)
    tiers = [
        # (petal_count, base_r, thickness, rot_offset, y_shift, color_inner, color_outer, delay)
        (5, 0.44, 0.16, 0.2, -0.05, config.ROSE_DEEP, config.ROSE_PINK, 0.35),
        (5, 0.62, 0.18, 0.85, -0.02, config.ROSE_RED, config.ROSE_HIGHLIGHT, 0.65),
        (6, 0.79, 0.19, 0.38, 0.02, config.ROSE_DEEP, config.ROSE_PINK, 0.92),
        (7, 0.96, 0.20, 1.15, 0.05, config.ROSE_RED, config.ROSE_HIGHLIGHT, 1.18),
        (8, 1.12, 0.18, 0.52, 0.08, config.ROSE_DEEP, config.ROSE_CORE, 1.42),
    ]

    for tier_idx, (count, base_r, thick, rot_off, y_shift, c_in, c_out, delay_base) in enumerate(tiers):
        for p in range(count):
            p_angle = (p / count) * math.tau + rot_off
            samples = 11 + tier_idx * 2
            for s in range(samples):
                u = (s / max(1, samples - 1)) * 2.0 - 1.0  # -1..1 across petal arc
                arc_span = (math.tau / count) * 0.62
                theta = p_angle + u * arc_span

                # Cupped petal arch with gentle pointed tip at u == 0
                cup = math.cos(u * math.pi * 0.5) ** 0.72
                lip = 1.0 - 0.14 * (u * u)

                # Fill crisp outer rim edge + delicate inner petal veil
                layers_in_petal = 2
                for lv in range(layers_in_petal):
                    lv_frac = lv / max(1, layers_in_petal - 1) if layers_in_petal > 1 else 1.0
                    rad = radius * (base_r - thick * (1.0 - lv_frac) * cup) * lip
                    # Slightly wider horizontally for romantic painterly silhouette
                    px = cx + math.cos(theta) * rad * 1.12
                    py = cy + radius * y_shift + math.sin(theta) * rad * 0.84

                    edge_factor = lv_frac
                    color = _blend(c_in, c_out, edge_factor * (0.65 + 0.35 * cup))
                    if lv_frac > 0.85:
                        char = "@" if abs(u) < 0.28 else "*"
                        scale = 1.04
                    elif lv_frac > 0.4:
                        char = rng.choice(("#", "%", "O", "o"))
                        scale = 0.94
                    else:
                        char = rng.choice(("+", ":", ";", "."))
                        scale = 0.84

                    targets.append(
                        RoseTarget(
                            x=px,
                            y=py,
                            char=char,
                            color=color,
                            scale=scale,
                            group="petal",
                            morph_delay=delay_base + abs(u) * 0.25 + (1.0 - lv_frac) * 0.2,
                            phase=theta + tier_idx * 0.7,
                        )
                    )

    # 3. Delicate calyx sepals cradling the underside of the blossom
    base_y = cy + radius * 0.86
    for side in (-1, 0, 1):
        sepal_steps = 12
        for i in range(sepal_steps):
            t = i / (sepal_steps - 1)
            sx = cx + side * radius * (0.18 + t * 0.56)
            sy = base_y + t * radius * 0.14 - math.sin(t * math.pi) * radius * (0.12 if side != 0 else -0.08)
            char = "\\" if side < 0 else ("/" if side > 0 else "v")
            color = _blend(config.STEM_DARK, config.LEAF_BRIGHT, t)
            targets.append(
                RoseTarget(
                    x=sx,
                    y=sy,
                    char=char,
                    color=color,
                    scale=0.95,
                    group="sepal",
                    morph_delay=1.55 + t * 0.25,
                    phase=side * 0.8 + t,
                )
            )

    # 4. Gracefully curved botanical stem extending downward
    stem_len = radius * 2.15
    stem_steps = 42
    for i in range(stem_steps):
        t = i / (stem_steps - 1)
        curve_x = math.sin(t * math.pi * 1.15) * radius * 0.24 - t * radius * 0.08
        sx = cx + curve_x
        sy = base_y + t * stem_len

        dx = math.cos(t * math.pi * 1.15) * 0.24
        char = "(" if dx < -0.08 else (")" if dx > 0.08 else "|")
        color = _blend(config.STEM_MID, config.STEM_DARK, t * 0.65)
        targets.append(
            RoseTarget(
                x=sx,
                y=sy,
                char=char,
                color=color,
                scale=1.02,
                group="stem",
                morph_delay=1.6 + t * 0.55,
                phase=t * 2.4,
            )
        )
        # Subtle second thickness strand near top of stem
        if i % 2 == 0 and t < 0.88:
            targets.append(
                RoseTarget(
                    x=sx + (4.5 if t < 0.5 else 3.0),
                    y=sy,
                    char=":",
                    color=config.LEAF_BRIGHT if t < 0.2 else config.STEM_DARK,
                    scale=0.82,
                    group="stem",
                    morph_delay=1.65 + t * 0.55,
                    phase=t * 2.4,
                )
            )

        # Two tiny delicate thorns
        if i in (13, 27):
            thorn_dir = -1 if i == 13 else 1
            targets.append(
                RoseTarget(
                    x=sx + thorn_dir * radius * 0.08,
                    y=sy - 2,
                    char="<" if thorn_dir < 0 else ">",
                    color=config.THORN_COLOR,
                    scale=0.85,
                    group="stem",
                    morph_delay=1.95,
                    phase=t,
                )
            )

    # 5. Two lush, veined, serrated rose leaves
    leaf_configs = [
        # (attach_t, side, angle, length, width)
        (0.38, -1, -0.45, radius * 0.92, radius * 0.36),
        (0.60, 1, 0.38, radius * 0.84, radius * 0.34),
    ]
    for attach_t, side, tilt, length, width in leaf_configs:
        ax = cx + math.sin(attach_t * math.pi * 1.15) * radius * 0.24 - attach_t * radius * 0.08
        ay = base_y + attach_t * stem_len

        u_steps = 16
        for ui in range(1, u_steps + 1):
            u = ui / u_steps  # 0 = stem attach, 1 = pointed tip
            # Tapered teardrop leaf contour
            half_w = math.sin(u * math.pi) ** 0.78 * width * (1.0 - 0.16 * u)
            base_lx = side * u * length
            base_ly = -u * length * 0.18 + math.sin(u * math.pi) * tilt * radius * 0.18

            # Center vein
            targets.append(
                RoseTarget(
                    x=ax + base_lx,
                    y=ay + base_ly,
                    char="-" if u < 0.85 else "*",
                    color=config.LEAF_BRIGHT if u > 0.35 else config.STEM_MID,
                    scale=0.9,
                    group="leaf",
                    morph_delay=1.9 + u * 0.35,
                    phase=attach_t * 3.0 + u,
                )
            )

            # Upper & lower serrated leaf edges
            for edge_sign in (-1, 1):
                px = ax + base_lx
                py = ay + base_ly + edge_sign * half_w
                edge_char = "/" if (side * edge_sign) < 0 else "\\"
                if ui == u_steps:
                    edge_char = "*"
                color = _blend(config.STEM_DARK, config.LEAF_BRIGHT, 0.35 + 0.65 * u)
                targets.append(
                    RoseTarget(
                        x=px,
                        y=py,
                        char=edge_char,
                        color=color,
                        scale=0.88,
                        group="leaf",
                        morph_delay=1.95 + u * 0.4,
                        phase=attach_t * 3.0 + u * 1.4,
                    )
                )
                # Soft interior leaf shading dots
                if ui % 2 == 0 and half_w > 12:
                    targets.append(
                        RoseTarget(
                            x=px,
                            y=ay + base_ly + edge_sign * half_w * 0.5,
                            char=rng.choice(("+", ".", ";", "~")),
                            color=config.STEM_MID,
                            scale=0.78,
                            group="leaf",
                            morph_delay=2.0 + u * 0.38,
                            phase=attach_t * 3.0 + u,
                        )
                    )

    return targets
