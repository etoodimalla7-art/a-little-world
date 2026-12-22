"""
Fireworks particle system supporting varied burst shapes, trails, sparks, depth layers,
and direct handoff of those exact same particles into the morphing rose sequence.
"""

from __future__ import annotations

import math
import random
from dataclasses import dataclass, field
from typing import List, Optional, Tuple

import config

Color = Tuple[int, int, int]
BURST_SHAPES = ("chrysanthemum", "ring", "willow", "double_shell", "sparkle")


def brightness_char(intensity: float) -> str:
    if intensity > 0.85:
        return "@"
    if intensity > 0.68:
        return "#"
    if intensity > 0.52:
        return "*"
    if intensity > 0.36:
        return "o"
    if intensity > 0.22:
        return "+"
    if intensity > 0.11:
        return ";"
    return "."


@dataclass
class Particle:
    x: float
    y: float
    vx: float
    vy: float
    color: Color
    char: str
    life: float = 0.0
    max_life: float = 2.2
    gravity: float = 95.0
    drag: float = 0.965
    depth: float = 1.0  # 0.55 = distant, 1.25 = foreground
    is_rocket: bool = False
    shape: str = "chrysanthemum"
    palette: List[Color] = field(default_factory=list)
    trail: List[Tuple[float, float]] = field(default_factory=list)

    # Morph state (activated seamlessly with zero cuts!)
    morphing: bool = False
    tx: float = 0.0
    ty: float = 0.0
    target_char: str = "*"
    target_color: Color = (255, 110, 155)
    target_scale: float = 1.0
    morph_delay: float = 0.0
    phase: float = 0.0
    group: str = "petal"


class FireworksShow:
    def __init__(self, width: int, height: int) -> None:
        self.width = width
        self.height = height
        self.particles: List[Particle] = []
        self.captured_embers: List[Particle] = []
        self._shape_idx = 0

    def resize(self, width: int, height: int) -> None:
        self.width = width
        self.height = height

    def reset(self) -> None:
        self.particles.clear()
        self.captured_embers.clear()
        self._shape_idx = 0

    def launch_rocket(
        self,
        x_ratio: Optional[float] = None,
        target_y_ratio: Optional[float] = None,
        depth: Optional[float] = None,
    ) -> None:
        xr = x_ratio if x_ratio is not None else random.uniform(0.14, 0.86)
        yr = target_y_ratio if target_y_ratio is not None else random.uniform(0.16, 0.46)
        d = depth if depth is not None else random.uniform(0.7, 1.22)
        palette = random.choice(config.FIREWORK_PALETTES)
        shape = BURST_SHAPES[self._shape_idx % len(BURST_SHAPES)]
        self._shape_idx += 1

        start_x = xr * self.width
        start_y = self.height + 10
        dist_y = start_y - yr * self.height
        max_life = random.uniform(0.78, 1.18)
        gravity = 135.0
        vy = -(dist_y / max_life + 0.5 * gravity * max_life)
        vx = random.uniform(-42, 42)

        self.particles.append(
            Particle(
                x=start_x,
                y=start_y,
                vx=vx,
                vy=vy,
                color=palette[0],
                char="^",
                max_life=max_life,
                gravity=gravity,
                drag=0.992,
                depth=d,
                is_rocket=True,
                shape=shape,
                palette=palette,
            )
        )

    def explode(self, rocket: Particle) -> None:
        if len(self.particles) > config.MAX_SPARK_PARTICLES:
            return
        depth = rocket.depth
        palette = rocket.palette or config.FIREWORK_PALETTES[0]
        base_speed = 185.0 * depth

        if rocket.shape == "chrysanthemum":
            count = int(95 * depth)
        elif rocket.shape == "double_shell":
            count = int(115 * depth)
        elif rocket.shape == "willow":
            count = int(85 * depth)
        else:
            count = int(78 * depth)

        for i in range(count):
            angle = (i / count) * math.tau + random.uniform(-0.06, 0.06)
            color = palette[i % len(palette)]
            gravity = 92.0
            drag = 0.962
            life = random.uniform(1.8, 2.9)

            if rocket.shape == "ring":
                spd = base_speed * (0.95 if i % 2 == 0 else 0.62)
                gravity = 55.0
            elif rocket.shape == "willow":
                spd = base_speed * random.uniform(0.45, 0.88)
                gravity = 155.0
                drag = 0.945
                life = random.uniform(2.5, 3.6)
                color = palette[1] if i % 3 else (255, 244, 210)
            elif rocket.shape == "double_shell":
                is_inner = i >= count // 2
                spd = base_speed * (0.52 if is_inner else 1.08) * random.uniform(0.92, 1.08)
                color = palette[2] if is_inner else palette[0]
            elif rocket.shape == "sparkle":
                spd = base_speed * random.uniform(0.32, 1.15)
                life = random.uniform(1.5, 2.6)
            else:
                spd = base_speed * random.uniform(0.68, 1.06)

            self.particles.append(
                Particle(
                    x=rocket.x,
                    y=rocket.y,
                    vx=math.cos(angle) * spd,
                    vy=math.sin(angle) * spd,
                    color=color,
                    char=random.choice(("@", "#", "*", "o")),
                    max_life=life,
                    gravity=gravity,
                    drag=drag,
                    depth=depth,
                )
            )

    def update(self, dt: float, capture_for_morph: bool) -> None:
        next_alive: List[Particle] = []
        explosions: List[Particle] = []

        for p in self.particles:
            p.life += dt
            max_trail = 7 if p.is_rocket else 4
            if len(p.trail) >= max_trail:
                p.trail.pop(0)
            p.trail.append((p.x, p.y))

            p.vy += p.gravity * dt
            damp = p.drag ** (dt * 60.0)
            p.vx *= damp
            p.vy *= damp
            p.x += p.vx * dt
            p.y += p.vy * dt

            if p.life >= p.max_life:
                if p.is_rocket:
                    explosions.append(p)
                elif capture_for_morph and len(self.captured_embers) < config.MAX_SPARK_PARTICLES:
                    # Keep the glowing particle suspended gently in the night sky to morph later!
                    p.vx *= 0.25
                    p.vy *= 0.15
                    p.gravity = 0.0
                    p.trail.clear()
                    self.captured_embers.append(p)
                continue

            if -60 <= p.x <= self.width + 60 and -60 <= p.y <= self.height + 60:
                next_alive.append(p)

        self.particles = next_alive
        for r in explosions:
            self.explode(r)

        # Gently drift suspended embers waiting to become the rose
        for e in self.captured_embers:
            e.x += e.vx * dt
            e.y += e.vy * dt
            e.vx *= 0.96
            e.vy *= 0.96

    def harvest_all_particles_for_morph(self) -> List[Particle]:
        """Collect ALL active firework sparks + captured embers so zero particles vanish."""
        pool = [p for p in self.particles if not p.is_rocket] + self.captured_embers
        self.particles.clear()
        self.captured_embers.clear()
        for p in pool:
            p.trail.clear()
            p.morphing = True
        return pool
