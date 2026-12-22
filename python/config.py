"""
Easy-to-customize settings for the Fireworks -> ASCII Rose animation.
Edit the colors, message, timings, or window size here without touching the engine.
"""

# Window & performance
WINDOW_WIDTH = 1280
WINDOW_HEIGHT = 760
FULLSCREEN = False
TARGET_FPS = 60
WINDOW_TITLE = "Fireworks to Rose — Generative ASCII Art"

# Typography (auto-falls back cleanly on Windows/macOS/Linux)
FONT_CANDIDATES = ("Consolas", "Cascadia Mono", "DejaVu Sans Mono", "Courier New")
BASE_FONT_SIZE = 15
MESSAGE_FONT_SIZE = 24

# Particle budgets (safe & smooth on a normal Windows laptop)
STAR_COUNT = 135
MAX_SPARK_PARTICLES = 1500
MIN_ROSE_PARTICLES = 820  # Exact same pool reused directly from fireworks bursts

# Timeline in seconds
NIGHT_INTRO_END = 1.6          # Quiet twinkling sky before first rocket
FIREWORKS_END = 9.4            # Last firework launches before morph begins
MORPH_START = 10.4             # Particles begin swirling into the rose
MORPH_DURATION = 4.6           # Duration of the full spring-swirl morph
MESSAGE_DELAY = 15.6           # Hold completed rose before typing begins
TYPE_CHARS_PER_SEC = 18.0      # Typewriter speed

# The short romantic message typed character-by-character beneath the rose
ROMANTIC_MESSAGE = (
    "De toutes ces étincelles dans la nuit… il ne pouvait naître qu'une rose pour toi."
)

# Background & UI colors (RGB)
BG_TOP = (4, 4, 11)
BG_BOTTOM = (13, 10, 26)
MESSAGE_COLOR = (248, 232, 240)
CURSOR_COLOR = (255, 130, 175)
HINT_COLOR = (130, 126, 152)

# Firework color palettes (varied luminous hues)
FIREWORK_PALETTES = [
    [(255, 58, 98), (255, 132, 175), (255, 224, 236)],    # Crimson & Rose
    [(255, 209, 102), (255, 241, 184), (255, 148, 102)],  # Gold & Coral
    [(192, 132, 252), (229, 200, 255), (125, 211, 252)],  # Lavender & Sky
    [(56, 232, 216), (170, 250, 242), (255, 182, 210)],   # Turquoise & Blush
    [(255, 110, 92), (255, 214, 112), (255, 120, 180)],   # Coral & Pink
    [(255, 92, 148), (255, 178, 212), (255, 245, 220)],   # Soft Rose Pearl
]

# Botanical rose palette (RGB)
ROSE_CORE = (255, 214, 230)
ROSE_HIGHLIGHT = (255, 162, 196)
ROSE_PINK = (255, 86, 138)
ROSE_RED = (224, 34, 68)
ROSE_DEEP = (146, 18, 48)
STEM_DARK = (30, 118, 72)
STEM_MID = (56, 168, 106)
LEAF_BRIGHT = (102, 224, 152)
THORN_COLOR = (164, 92, 108)
