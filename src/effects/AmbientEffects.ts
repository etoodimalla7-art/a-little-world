import * as THREE from 'three';
import { AMBIENT_FRAGMENT_SHADER, AMBIENT_VERTEX_SHADER } from '../particles/ParticleShaders';

export class AmbientEffects {
  readonly points: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private geometry: THREE.BufferGeometry;
  private material: THREE.ShaderMaterial;

  constructor(count: number, pixelRatio: number) {
    this.geometry = new THREE.BufferGeometry();

    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);

    const palette = [
      new THREE.Color('#fff5e8'),
      new THREE.Color('#d6dfff'),
      new THREE.Color('#f7d8b5'),
      new THREE.Color('#f3b8cb'),
      new THREE.Color('#b8c4e8'),
    ];

    for (let i = 0; i < count; i++) {
      // Distribution sphérique profonde avec dégagement autour de l'axe central proche
      const u = Math.random();
      const v = Math.random();
      const theta = u * Math.PI * 2;
      const phi = Math.acos(2 * v - 1);
      const radius = 14 + Math.pow(Math.random(), 0.72) * 44;

      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta) * 0.78;
      positions[i * 3 + 2] = radius * Math.cos(phi) - 6;

      const c = palette[Math.floor(Math.random() * palette.length)];
      const dim = 0.52 + Math.random() * 0.48;
      colors[i * 3] = c.r * dim;
      colors[i * 3 + 1] = c.g * dim;
      colors[i * 3 + 2] = c.b * dim;

      sizes[i] = 0.14 + Math.pow(Math.random(), 2.8) * 0.42;
      phases[i] = Math.random();
    }

    this.geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    this.geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    this.geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    this.material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: pixelRatio },
      },
      vertexShader: AMBIENT_VERTEX_SHADER,
      fragmentShader: AMBIENT_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.points = new THREE.Points(this.geometry, this.material);
    this.points.frustumCulled = false;
  }

  setPixelRatio(pixelRatio: number): void {
    this.material.uniforms.uPixelRatio.value = pixelRatio;
  }

  update(time: number, dt: number): void {
    this.material.uniforms.uTime.value = time;
    this.points.rotation.y += dt * 0.009;
    this.points.rotation.x += dt * 0.0025;
  }

  dispose(): void {
    this.geometry.dispose();
    this.material.dispose();
  }
}
