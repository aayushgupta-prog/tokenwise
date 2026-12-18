import {
  AdditiveBlending,
  AmbientLight,
  BufferAttribute,
  BufferGeometry,
  Color,
  DirectionalLight,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Points,
  Scene,
  ShaderMaterial,
  TorusGeometry,
  WebGLRenderer,
} from "three";

/*
 * The hero's token stream. Requests flow in from the left, narrow through a
 * thin ring where the token meter sits, and leave on the right. The indigo
 * share, repeated input, settles into a tight band once it has passed the
 * ring, the way caching would bill it. Decorative only: it carries no figure.
 *
 * Two draw calls: one Points mesh, moved entirely in the vertex shader, and
 * one lit torus. The caller owns the clock and the scroll value.
 */

/** Token kinds, in the same colour roles as the request wall. */
const KINDS = [
  { share: 0.55, color: "#7b86f0", speed: 1 }, // repeated input
  { share: 0.3, color: "#8c8c99", speed: 1.05 }, // new input
  { share: 0.15, color: "#c9c9d3", speed: 1.25 }, // output
];

const CAMERA_Z = 10;
const FOV = 30;

const vertexShader = /* glsl */ `
  attribute float aSeed;
  attribute float aLane;
  attribute float aDepth;
  attribute float aSpeed;
  attribute float aRepeated;
  attribute vec3 aColor;

  uniform float uTime;
  uniform float uProgress;
  uniform float uHalfWidth;
  uniform float uPinchY;
  uniform float uRise;
  uniform float uNarrowest;
  uniform float uLane;
  uniform float uSize;
  uniform float uPixelRatio;

  varying float vAlpha;
  varying vec3 vColor;

  void main() {
    float p = fract(aSeed + uTime * aSpeed);
    float u = p * 2.0 - 1.0;
    float u2 = u * u;

    // Scrolling away draws the stream tighter, as it pours into the meter.
    float spread = mix(uNarrowest, 1.0, u2) * mix(1.0, 0.45, uProgress);
    float lane = aLane * uLane;
    float y = uPinchY + uRise * u2 * mix(1.0, 0.7, uProgress) + lane * spread;
    float z = aDepth * uLane * spread;

    // Past the ring, repeated input gathers into one slow, cached band.
    float settle = aRepeated * smoothstep(0.05, 0.55, u);
    y = mix(y, uPinchY + uRise * 0.22 + lane * 0.12, settle);
    z = mix(z, aDepth * uLane * 0.15, settle);

    vec4 mv = modelViewMatrix * vec4(u * uHalfWidth, y, z, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * uPixelRatio * (${CAMERA_Z.toFixed(1)} / -mv.z);

    float ends = smoothstep(0.0, 0.1, p) * smoothstep(1.0, 0.88, p);
    // Quieter under the centred text, brightest where the ring is.
    float column = mix(0.7, 1.0, smoothstep(0.08, 0.45, abs(u)));
    float ring = 1.0 - smoothstep(0.0, 0.12, abs(u));
    vAlpha = ends * max(column, ring) * mix(0.9, 0.3, uProgress);
    vColor = aColor;
  }
`;

const fragmentShader = /* glsl */ `
  varying float vAlpha;
  varying vec3 vColor;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.1, d) * vAlpha;
    if (a < 0.01) discard;
    gl_FragColor = vec4(vColor * a, a);
  }
`;

export interface TokenStreamOptions {
  /** Distance from the canvas bottom to the ring centre, in CSS pixels. */
  ringFromBottom: number;
  particles: number;
  maxPixelRatio: number;
}

export interface TokenStream {
  resize(width: number, height: number): void;
  /**
   * Compiles the shaders without blocking the page where the browser can
   * compile in parallel. Resolves when the first frame can draw.
   */
  prepare(): Promise<void>;
  /** Advances the stream by `seconds` and draws one frame. */
  render(seconds: number): void;
  /** 0 with the hero in view, 1 once it has scrolled away. */
  setProgress(progress: number): void;
  dispose(): void;
}

function buildParticles(count: number) {
  const geometry = new BufferGeometry();
  const position = new Float32Array(count * 3);
  const seed = new Float32Array(count);
  const lane = new Float32Array(count);
  const depth = new Float32Array(count);
  const speed = new Float32Array(count);
  const repeated = new Float32Array(count);
  const color = new Float32Array(count * 3);
  const swatch = new Color();

  for (let i = 0; i < count; i += 1) {
    const roll = Math.random();
    const kind =
      roll < KINDS[0].share
        ? 0
        : roll < KINDS[0].share + KINDS[1].share
          ? 1
          : 2;
    seed[i] = Math.random();
    // Three random draws averaged: dense at the centre, thin at the edges.
    lane[i] = (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
    depth[i] = (Math.random() * 2 - 1) * 0.8;
    speed[i] = 0.034 * KINDS[kind].speed * (0.75 + Math.random() * 0.5);
    repeated[i] = kind === 0 ? 1 : 0;
    swatch.set(KINDS[kind].color);
    color.set([swatch.r, swatch.g, swatch.b], i * 3);
  }

  // Positions come from the shader; three still needs the attribute.
  geometry.setAttribute("position", new BufferAttribute(position, 3));
  geometry.setAttribute("aSeed", new BufferAttribute(seed, 1));
  geometry.setAttribute("aLane", new BufferAttribute(lane, 1));
  geometry.setAttribute("aDepth", new BufferAttribute(depth, 1));
  geometry.setAttribute("aSpeed", new BufferAttribute(speed, 1));
  geometry.setAttribute("aRepeated", new BufferAttribute(repeated, 1));
  geometry.setAttribute("aColor", new BufferAttribute(color, 3));
  return geometry;
}

export function createTokenStream(
  canvas: HTMLCanvasElement,
  { ringFromBottom, particles, maxPixelRatio }: TokenStreamOptions,
): TokenStream {
  const renderer = new WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  renderer.setClearColor(0x000000, 0);
  const pixelRatio = Math.min(window.devicePixelRatio || 1, maxPixelRatio);
  renderer.setPixelRatio(pixelRatio);

  const scene = new Scene();
  const camera = new PerspectiveCamera(FOV, 1, 0.1, 50);
  camera.position.z = CAMERA_Z;

  const uniforms = {
    uTime: { value: 0 },
    uProgress: { value: 0 },
    uHalfWidth: { value: 1 },
    uPinchY: { value: 0 },
    uRise: { value: 1 },
    uNarrowest: { value: 0.3 },
    uLane: { value: 1 },
    uSize: { value: 2.4 },
    uPixelRatio: { value: pixelRatio },
  };

  const particleGeometry = buildParticles(particles);
  const particleMaterial = new ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  const stream = new Points(particleGeometry, particleMaterial);
  stream.frustumCulled = false;
  scene.add(stream);

  // The ring: a fine metal band, lit from above and rimmed in indigo behind.
  const ringGeometry = new TorusGeometry(1, 0.016, 12, 160);
  const ringMaterial = new MeshStandardMaterial({
    color: "#d9d9e3",
    metalness: 0.35,
    roughness: 0.32,
    emissive: "#4f5fe6",
    emissiveIntensity: 0.22,
  });
  const ring = new Mesh(ringGeometry, ringMaterial);
  scene.add(ring);

  const key = new DirectionalLight("#ffffff", 2.4);
  key.position.set(-3, 5, 6);
  const rim = new DirectionalLight("#7b86f0", 3);
  rim.position.set(3, -2, -5);
  scene.add(key, rim, new AmbientLight("#ffffff", 0.25));

  let progress = 0;

  return {
    resize(width, height) {
      if (width === 0 || height === 0) return;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();

      const viewHeight = 2 * CAMERA_Z * Math.tan(((FOV / 2) * Math.PI) / 180);
      const perPixel = viewHeight / height;
      const narrow = width < 768;
      const laneMax = (narrow ? 40 : 120) * perPixel;
      const ringRadius = (narrow ? 24 : 34) * perPixel;
      const pinchFromTop = height - ringFromBottom;

      uniforms.uHalfWidth.value = (width / 2) * perPixel * 1.06;
      uniforms.uPinchY.value = viewHeight / 2 - pinchFromTop * perPixel;
      // On wide screens the far ends rise to a third of the way down the
      // canvas, clear of the centred text. On phones the text spans the full
      // width, so the stream stays a low ribbon in the gap under the buttons.
      uniforms.uRise.value = narrow
        ? 22 * perPixel
        : (pinchFromTop - height * 0.3) * perPixel;
      uniforms.uLane.value = laneMax;
      uniforms.uNarrowest.value = (ringRadius * 0.7) / laneMax;
      uniforms.uSize.value = narrow ? 3 : 3.6;
      ring.position.set(0, uniforms.uPinchY.value, 0);
      ring.scale.setScalar(ringRadius);
    },
    async prepare() {
      await renderer.compileAsync(scene, camera);
    },
    render(seconds) {
      uniforms.uTime.value += seconds;
      uniforms.uProgress.value = progress;
      ring.rotation.set(
        Math.sin(uniforms.uTime.value * 0.25) * 0.04,
        1.22 - progress * 0.35,
        0,
      );
      renderer.render(scene, camera);
    },
    setProgress(next) {
      progress = Math.min(1, Math.max(0, next));
    },
    dispose() {
      particleGeometry.dispose();
      particleMaterial.dispose();
      ringGeometry.dispose();
      ringMaterial.dispose();
      renderer.dispose();
      // Hand the context back now rather than at garbage collection, so
      // repeated visits never pile up live WebGL contexts.
      renderer.forceContextLoss();
    },
  };
}
