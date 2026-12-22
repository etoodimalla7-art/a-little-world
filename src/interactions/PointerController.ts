import * as THREE from 'three';

export interface PointerRipple {
  origin: THREE.Vector3;
  age: number;
  strength: number;
}

export class PointerController {
  readonly ndc = new THREE.Vector2(0, 0);
  readonly worldPoint = new THREE.Vector3(0, 0, 0);
  readonly rippleOrigin = new THREE.Vector3(0, 0, 0);

  private dom: HTMLElement;
  private camera: THREE.PerspectiveCamera;
  private onDrag: (dxYaw: number, dyPitch: number) => void;
  private onFirstInteract?: () => void;

  private _isPointerDown = false;
  private _isDragging = false;
  private _isActive = false;
  private lastX = 0;
  private lastY = 0;
  private downX = 0;
  private downY = 0;
  private hasInteracted = false;

  private rippleAge = 10;
  private rippleStrength = 0;

  private raycaster = new THREE.Raycaster();
  private plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  private planeNormal = new THREE.Vector3();
  private scratchTarget = new THREE.Vector3();

  private boundPointerDown: (e: PointerEvent) => void;
  private boundPointerMove: (e: PointerEvent) => void;
  private boundPointerUp: (e: PointerEvent) => void;
  private boundPointerLeave: () => void;

  constructor(
    dom: HTMLElement,
    camera: THREE.PerspectiveCamera,
    onDrag: (dxYaw: number, dyPitch: number) => void,
    onFirstInteract?: () => void,
  ) {
    this.dom = dom;
    this.camera = camera;
    this.onDrag = onDrag;
    this.onFirstInteract = onFirstInteract;

    this.boundPointerDown = this.handlePointerDown.bind(this);
    this.boundPointerMove = this.handlePointerMove.bind(this);
    this.boundPointerUp = this.handlePointerUp.bind(this);
    this.boundPointerLeave = this.handlePointerLeave.bind(this);

    this.dom.addEventListener('pointerdown', this.boundPointerDown, { passive: true });
    window.addEventListener('pointermove', this.boundPointerMove, { passive: true });
    window.addEventListener('pointerup', this.boundPointerUp, { passive: true });
    window.addEventListener('pointercancel', this.boundPointerUp, { passive: true });
    this.dom.addEventListener('pointerleave', this.boundPointerLeave, { passive: true });
  }

  get isDragging(): boolean {
    return this._isDragging;
  }

  get isActive(): boolean {
    return this._isActive;
  }

  get rippleProgress(): number {
    return this.rippleAge;
  }

  get rippleIntensity(): number {
    return this.rippleStrength;
  }

  update(dt: number): void {
    this.rippleAge += dt;
    if (this.rippleStrength > 0) {
      this.rippleStrength = Math.max(0, this.rippleStrength - dt * 0.45);
    }

    // Met à jour la position 3D du curseur/doigt sur le plan faisant face à la caméra
    this.camera.getWorldDirection(this.planeNormal);
    this.plane.setFromNormalAndCoplanarPoint(this.planeNormal.negate(), this.scratchTarget.set(0, 0, 0));
    this.raycaster.setFromCamera(this.ndc, this.camera);
    this.raycaster.ray.intersectPlane(this.plane, this.worldPoint);
  }

  private handlePointerDown(e: PointerEvent): void {
    this._isPointerDown = true;
    this._isDragging = false;
    this._isActive = true;
    this.downX = e.clientX;
    this.downY = e.clientY;
    this.lastX = e.clientX;
    this.lastY = e.clientY;
    this.updateNdc(e.clientX, e.clientY);
  }

  private handlePointerMove(e: PointerEvent): void {
    this._isActive = true;
    this.updateNdc(e.clientX, e.clientY);

    if (!this._isPointerDown) return;

    const dx = e.clientX - this.lastX;
    const dy = e.clientY - this.lastY;
    this.lastX = e.clientX;
    this.lastY = e.clientY;

    const totalDist = Math.hypot(e.clientX - this.downX, e.clientY - this.downY);
    if (totalDist > 6) {
      this._isDragging = true;
      if (!this.hasInteracted) {
        this.hasInteracted = true;
        this.onFirstInteract?.();
      }
    }

    const scale = Math.min(window.innerWidth, window.innerHeight) > 0
      ? 2.8 / Math.max(360, Math.min(window.innerWidth, window.innerHeight))
      : 0.005;

    this.onDrag(dx * scale, dy * scale * 0.72);
  }

  private handlePointerUp(e: PointerEvent): void {
    if (this._isPointerDown) {
      const totalDist = Math.hypot(e.clientX - this.downX, e.clientY - this.downY);
      if (totalDist <= 10) {
        // Tap / clic court -> onde lumineuse douce dans les particules
        this.updateNdc(e.clientX, e.clientY);
        this.camera.getWorldDirection(this.planeNormal);
        this.plane.setFromNormalAndCoplanarPoint(
          this.planeNormal.negate(),
          this.scratchTarget.set(0, 0, 0),
        );
        this.raycaster.setFromCamera(this.ndc, this.camera);
        this.raycaster.ray.intersectPlane(this.plane, this.rippleOrigin);
        this.rippleAge = 0;
        this.rippleStrength = 1.0;
        if (!this.hasInteracted) {
          this.hasInteracted = true;
          this.onFirstInteract?.();
        }
      }
    }
    this._isPointerDown = false;
    this._isDragging = false;
  }

  private handlePointerLeave(): void {
    if (!this._isPointerDown) {
      this._isActive = false;
    }
  }

  private updateNdc(clientX: number, clientY: number): void {
    const rect = this.dom.getBoundingClientRect();
    const w = Math.max(1, rect.width);
    const h = Math.max(1, rect.height);
    this.ndc.x = ((clientX - rect.left) / w) * 2 - 1;
    this.ndc.y = -((clientY - rect.top) / h) * 2 + 1;
  }

  dispose(): void {
    this.dom.removeEventListener('pointerdown', this.boundPointerDown);
    window.removeEventListener('pointermove', this.boundPointerMove);
    window.removeEventListener('pointerup', this.boundPointerUp);
    window.removeEventListener('pointercancel', this.boundPointerUp);
    this.dom.removeEventListener('pointerleave', this.boundPointerLeave);
  }
}
