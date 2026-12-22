export type QualityTier = 'high' | 'medium' | 'low';

export interface QualityProfile {
  tier: QualityTier;
  isSoftwareGl: boolean;
  isMobile: boolean;
  reducedMotion: boolean;
  /** Nombre principal de particules partagées (Feux -> Rose -> Cœur) */
  particleCount: number;
  /** Nombre de traînées d'éclats additionnelles pour les feux d'artifice */
  ambientCount: number;
  /** Active la passe UnrealBloomPass sur les GPU compatibles */
  enableBloom: boolean;
  /** Ratio de pixels maximal */
  maxPixelRatio: number;
  /** Active l'anticrénelage natif WebGL */
  antialias: boolean;
  /** Taille de base relative des sprites GPU */
  pointSizeScale: number;
  /** Intensité du bloom post-process si actif */
  bloomStrength: number;
  bloomRadius: number;
  bloomThreshold: number;
}

const SOFTWARE_GL_REGEX =
  /SwiftShader|llvmpipe|softpipe|Software|Basic Render|Mesa OffScreen/i;

export function detectSoftwareGl(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    if (dbg) {
      const renderer = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) ?? '');
      if (SOFTWARE_GL_REGEX.test(renderer)) {
        return true;
      }
    }
    const basicRenderer = String(gl.getParameter(gl.RENDERER) ?? '');
    return SOFTWARE_GL_REGEX.test(basicRenderer);
  } catch {
    return false;
  }
}

export function detectQualityProfile(isSoftwareGl: boolean): QualityProfile {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const isMobile =
    /iPhone|iPad|iPod|Android|Mobile/i.test(ua) ||
    (typeof window !== 'undefined' && Math.min(window.innerWidth, window.innerHeight) <= 768);
  const cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 4 : 4;
  const reducedMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (isSoftwareGl) {
    return {
      tier: 'low',
      isSoftwareGl: true,
      isMobile,
      reducedMotion,
      particleCount: 4200,
      ambientCount: 650,
      enableBloom: false,
      maxPixelRatio: 1,
      antialias: false,
      pointSizeScale: 1.28,
      bloomStrength: 0,
      bloomRadius: 0,
      bloomThreshold: 1,
    };
  }

  if (isMobile) {
    const strongMobile = cores >= 6 && (window.devicePixelRatio || 1) >= 2;
    return {
      tier: strongMobile ? 'medium' : 'low',
      isSoftwareGl: false,
      isMobile: true,
      reducedMotion,
      particleCount: strongMobile ? 6800 : 4800,
      ambientCount: strongMobile ? 900 : 650,
      enableBloom: strongMobile,
      maxPixelRatio: strongMobile ? 1.75 : 1.5,
      antialias: false,
      pointSizeScale: strongMobile ? 1.15 : 1.24,
      bloomStrength: 0.36,
      bloomRadius: 0.52,
      bloomThreshold: 0.5,
    };
  }

  if (cores >= 6) {
    return {
      tier: 'high',
      isSoftwareGl: false,
      isMobile: false,
      reducedMotion,
      particleCount: 11200,
      ambientCount: 1400,
      enableBloom: true,
      maxPixelRatio: 2,
      antialias: true,
      pointSizeScale: 1.0,
      bloomStrength: 0.4,
      bloomRadius: 0.56,
      bloomThreshold: 0.48,
    };
  }

  return {
    tier: 'medium',
    isSoftwareGl: false,
    isMobile: false,
    reducedMotion,
    particleCount: 8000,
    ambientCount: 1000,
    enableBloom: true,
    maxPixelRatio: 1.75,
    antialias: true,
    pointSizeScale: 1.08,
    bloomStrength: 0.38,
    bloomRadius: 0.54,
    bloomThreshold: 0.5,
  };
}
