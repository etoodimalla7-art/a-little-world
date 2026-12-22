export const PARTICLE_VERTEX_SHADER = /* glsl */ `
  attribute vec3 aColor;
  attribute float aSize;
  attribute float aAlpha;
  attribute float aPhase;
  attribute float aKind;

  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uSizeScale;
  uniform float uHeartbeat;
  uniform float uWaveRadius;
  uniform float uWaveStrength;
  uniform float uRoseBreath;
  uniform float uRoseMode;
  uniform float uHeartMode;
  uniform float uWheelMode;
  uniform float uWheelAngle;
  uniform float uHandsMode;
  uniform float uHandsMeet;
  uniform float uButterflyMode;
  uniform float uButterflyFlap;
  uniform float uEnergyPulse;
  uniform float uCandleFlicker;
  uniform float uWalkMode;
  uniform vec3 uPointer;
  uniform float uPointerActive;
  uniform vec3 uRippleOrigin;
  uniform float uRippleAge;
  uniform float uRippleStrength;
  uniform float uFocusDistance;

  varying vec3 vColor;
  varying float vAlpha;
  varying float vSoftness;
  varying float vGlowBoost;

  void main() {
    vec3 pos = position;
    float glowBoost = 1.0;

    // 1) Respiration organique de la rose 3D
    if (uRoseMode > 0.001) {
      float petalMask = smoothstep(0.5, 1.5, aKind) * (1.0 - smoothstep(2.2, 2.8, aKind));
      float rXZ = length(pos.xz);
      float breath = sin(uTime * 1.15 + aPhase * 0.4 - rXZ * 0.7) * 0.5 + 0.5;
      float openAmt = uRoseBreath * (0.045 + breath * 0.035) * petalMask;
      vec2 radialDir = rXZ > 0.001 ? normalize(pos.xz) : vec2(0.0);
      pos.xz += radialDir * openAmt * (0.4 + rXZ * 0.65);
      pos.y += sin(uTime * 0.9 + aPhase) * 0.025 * uRoseMode;
      glowBoost += petalMask * (0.08 + 0.14 * sin(uTime * 2.1 + aPhase * 3.0)) * uRoseMode;
    }

    // 2) Rotation continue de la Grande Roue (kind=5 tourne, kind=3 supports fixes !)
    if (uWheelMode > 0.001 && aKind > 4.5 && aKind < 5.5) {
      vec2 rel = vec2(pos.x, pos.y - 0.55);
      float c = cos(uWheelAngle * uWheelMode);
      float s = sin(uWheelAngle * uWheelMode);
      pos.x = rel.x * c - rel.y * s;
      pos.y = rel.x * s + rel.y * c + 0.55;
    }

    // 3) Marche douce des silhouettes
    if (uWalkMode > 0.001 && aKind > 0.5 && aKind < 2.5) {
      float bob = abs(sin(uTime * 2.4)) * 0.07 * uWalkMode;
      pos.y += bob;
      pos.z += sin(uTime * 1.2 + aPhase * 2.0) * 0.04 * uWalkMode;
    }

    // 4) Rapprochement des deux mains (kind=6 gauche, kind=7 droite)
    if (uHandsMode > 0.001) {
      float sep = (1.0 - uHandsMeet) * 1.85 * uHandsMode;
      if (aKind > 5.5 && aKind < 6.5) {
        pos.x -= sep;
      } else if (aKind > 6.5 && aKind < 7.5) {
        pos.x += sep;
      } else if (aKind > 3.5 && aKind < 4.5) {
        // Éclat lumineux intense lorsque les doigts se rencontrent
        glowBoost += uHandsMeet * uHandsMeet * 1.45 * uHandsMode;
      }
    }

    // 5) Battement d'ailes symétrique du papillon (kind=5 droite, kind=6 gauche)
    if (uButterflyMode > 0.001) {
      float hover = sin(uTime * 2.2) * 0.24 * uButterflyMode;
      pos.y += hover;
      if (aKind > 4.5 && aKind < 5.5) {
        float c = cos(uButterflyFlap * uButterflyMode);
        float s = sin(uButterflyFlap * uButterflyMode);
        float wx = pos.x;
        float wz = pos.z;
        pos.x = wx * c - wz * s;
        pos.z = wx * s + wz * c;
      } else if (aKind > 5.5 && aKind < 6.5) {
        float c = cos(-uButterflyFlap * uButterflyMode);
        float s = sin(-uButterflyFlap * uButterflyMode);
        float wx = pos.x;
        float wz = pos.z;
        pos.x = wx * c - wz * s;
        pos.z = wx * s + wz * c;
      }
    }

    // 6) Flux d'énergie continu (constellation, infini, faisceau cinéma, bougie, route avion)
    if (uEnergyPulse > 0.001 && aKind > 3.5 && aKind < 4.5) {
      float wave = sin(uTime * 3.8 + pos.x * 1.65 - aPhase * 3.2) * 0.5 + 0.5;
      glowBoost += pow(wave, 2.2) * 0.85 * uEnergyPulse;
      pos.y += sin(uTime * 2.6 + pos.x * 1.2) * 0.028 * uEnergyPulse;
    }

    // 7) Scintillement chaleureux de la bougie du dîner
    if (uCandleFlicker > 0.001 && aKind > 3.5 && aKind < 4.5) {
      float flick = sin(uTime * 9.3 + aPhase * 6.0) * 0.5 + 0.5;
      glowBoost += flick * 0.55 * uCandleFlicker;
      pos.x += sin(uTime * 7.1 + aPhase * 5.0) * 0.025 * uCandleFlicker;
    }

    // 8) Pulsation émotionnelle du cœur + onde lumineuse propagée depuis le centre
    if (uHeartMode > 0.001) {
      float distFromCenter = length(pos);
      float pulseScale = 1.0 + uHeartbeat * 0.075 * uHeartMode;
      pos *= pulseScale;

      float waveBand = abs(distFromCenter - uWaveRadius);
      float waveGlow = exp(-waveBand * waveBand * 2.2) * uWaveStrength * uHeartMode;
      pos += normalize(pos + vec3(0.0001)) * waveGlow * 0.12;
      glowBoost += waveGlow * 0.95 + uHeartbeat * 0.22 * uHeartMode;
    }

    // Perturbation douce vers le curseur ou le doigt
    if (uPointerActive > 0.001) {
      vec3 toPtr = uPointer - pos;
      float ptrDist = length(toPtr);
      float influence = exp(-ptrDist * ptrDist * 0.28) * uPointerActive;
      float dirSign = uHeartMode > 0.5 ? 0.28 : -0.2;
      pos += normalize(toPtr + vec3(0.0001)) * influence * dirSign;
      glowBoost += influence * 0.42;
    }

    // Onde lumineuse au toucher / clic
    if (uRippleStrength > 0.001) {
      vec3 fromRip = pos - uRippleOrigin;
      float dRip = length(fromRip);
      float ripFront = uRippleAge * 5.2;
      float band = abs(dRip - ripFront);
      float rip = exp(-band * band * 1.4) * uRippleStrength;
      pos += normalize(fromRip + vec3(0.0001)) * rip * 0.38;
      glowBoost += rip * 1.15;
    }

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    float viewDist = max(0.8, -mvPosition.z);

    float twinkle = 0.84 + 0.16 * sin(uTime * (1.8 + fract(aPhase) * 2.6) + aPhase * 6.2831);
    float dofDelta = abs(viewDist - uFocusDistance);
    float dofSoft = clamp(dofDelta / 16.0, 0.0, 1.0);

    float rawSize = aSize * uSizeScale * uPixelRatio * (270.0 / viewDist);
    float sizeMultiplier = 1.0 + dofSoft * 0.5 + (glowBoost - 1.0) * 0.16;
    gl_PointSize = clamp(rawSize * sizeMultiplier, 1.2, 46.0 * uPixelRatio);

    vColor = aColor * (0.86 + 0.22 * glowBoost);
    vAlpha = aAlpha * twinkle * mix(1.0, 0.58, dofSoft * 0.72);
    vSoftness = mix(0.22, 0.48, dofSoft);
    vGlowBoost = glowBoost;

    gl_Position = projectionMatrix * mvPosition;
  }
`;

export const PARTICLE_FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  varying float vSoftness;
  varying float vGlowBoost;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float dist = length(uv);
    if (dist > 0.5) discard;

    float core = smoothstep(0.5, 0.0, dist);
    float hotCore = exp(-dist * dist * (34.0 - vSoftness * 20.0));
    float halo = pow(core, 2.75 + vSoftness * 1.35);

    float alpha = (hotCore * 0.52 + halo * 0.24) * vAlpha;
    if (alpha < 0.004) discard;

    vec3 coreTint = mix(vColor, vec3(1.0, 0.96, 0.92), clamp(hotCore * 0.36 * vGlowBoost, 0.0, 0.48));
    gl_FragColor = vec4(coreTint * (0.82 + hotCore * 0.42), alpha);
  }
`;

export const AMBIENT_VERTEX_SHADER = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  attribute vec3 aColor;

  uniform float uTime;
  uniform float uPixelRatio;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec3 pos = position;
    pos.x += sin(uTime * 0.09 + aPhase * 6.2831) * 0.35;
    pos.y += cos(uTime * 0.07 + aPhase * 4.13) * 0.28;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    float dist = max(1.0, -mvPosition.z);

    float twinkle = 0.42 + 0.58 * pow(sin(uTime * (0.55 + fract(aPhase * 3.1) * 1.2) + aPhase * 12.0) * 0.5 + 0.5, 2.0);
    gl_PointSize = clamp(aSize * uPixelRatio * (280.0 / dist), 1.0, 26.0 * uPixelRatio);

    vColor = aColor;
    vAlpha = twinkle * clamp(1.0 - (dist / 85.0), 0.18, 0.85);

    gl_Position = projectionMatrix * mvPosition;
  }
`;

export const AMBIENT_FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;
    float glow = exp(-d * d * 18.0) * 0.85 + pow(1.0 - d * 2.0, 2.6) * 0.35;
    gl_FragColor = vec4(vColor, glow * vAlpha);
  }
`;
