/**
 * ============================================================================
 * THE FOREST — a walkable, photoreal cedar wood rendered with Three.js
 * ============================================================================
 * This file is the whole 3D engine for the homepage. It knows nothing about
 * Angular: the component hands it a <canvas>, tells it how far along the path
 * the visitor has scrolled (0 → 1), and asks it where each stop is on screen
 * so it can position the HTML labels.
 *
 * Where the realism comes from, in order of how much it matters:
 *
 *   1. A REAL PHOTOGRAPH. The distance is a 360° photo of a misty pine wood
 *      (Poly Haven "Misty Pines", CC0), projected onto a ground dome so its
 *      floor sits under your feet instead of floating like wallpaper.
 *   2. SCANNED MATERIALS. Everything near the camera uses photographed,
 *      physically based textures: Japanese cedar bark, mossy rock, forest
 *      litter, scanned ferns and boulders (all Poly Haven, CC0).
 *   3. ATMOSPHERE. Exponential fog tuned to the colour of the mist in the
 *      photo, drifting ground mist, dust in the air and soft light shafts,
 *      so the 3D trees dissolve into the photographed ones.
 *   4. NIGHT. The photo is graded day-for-night into moonlit blue. A cool
 *      moon and sky fill keep the foliage readable; the lanterns throw real
 *      warm light (a few shared point lights) plus bloom, and fireflies
 *      drift over the grass.
 *   5. A CAMERA THAT BEHAVES LIKE A PERSON. It walks a gently curving path at
 *      eye height, eases rather than jumps, and turns slightly toward the
 *      pointer the way your head turns toward movement.
 *
 * Later (see the plan): the photograph is replaced by Gaussian-splat captures
 * of the full path, which gives true 3D parallax at every distance.
 * ============================================================================
 */

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GroundedSkybox } from 'three/addons/objects/GroundedSkybox.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

/* ------------------------------------------------------------------ setup */

/** Everything the world loads lives under public/world. */
const ASSETS = 'world/';

/** Eye height, metres. */
const EYE = 1.62;

/** Where the walk starts and ends along the z axis (the path runs toward -z). */
const START_Z = 6;
const END_Z = -75;

/** The colour of the mist in the photograph, sampled from its horizon. */
const MIST = new THREE.Color('#a9aaa8');

/**
 * Day-for-night. The photograph was taken on a misty day; like a film crew
 * shooting "night" at noon, the dome is desaturated and pushed down into
 * moonlit blue. The same tint colours the fog, so 3D and photo still meet.
 * Linear RGB multipliers.
 */
const NIGHT_TINT = new THREE.Color().setRGB(0.13, 0.18, 0.27, THREE.LinearSRGBColorSpace);
const NIGHT_MIST = MIST.clone().multiply(NIGHT_TINT);

/** Where the moon hangs: high, ahead and to the left, behind the canopy. */
const MOON_DIR = new THREE.Vector3(-0.42, 0.55, -0.72).normalize();

/** Warm lantern light. */
const LANTERN = new THREE.Color('#ffab66');

/** A stop on the path: a place in the forest that stands for a page. */
export interface StopAnchor {
  id: string;
  /** Distance along the path, in metres (negative z). */
  z: number;
  /** The kanji carved on its stone. */
  glyph: string;
  /** Which side of the path the stone stands on. */
  side: -1 | 1;
}

/** Where a stop's label should be drawn this frame. */
export interface ScreenAnchor {
  id: string;
  x: number;
  y: number;
  /** 0 = hidden, 1 = fully shown. Fades with distance. */
  presence: number;
}

export interface WorldOptions {
  stops: readonly StopAnchor[];
  /** Lighter settings for phones and weak GPUs. */
  lite: boolean;
  onProgress?: (loaded: number) => void;
  onFrame?: (anchors: ScreenAnchor[]) => void;
}

/**
 * The line the path follows: a slow S-curve, so the trees ahead keep
 * revealing themselves instead of lining up like a corridor.
 */
export function pathX(z: number): number {
  return 1.3 * Math.sin(z * 0.045) + 0.55 * Math.sin(z * 0.11 + 1.3);
}

/**
 * Smooth 2D value noise with three octaves, in [0, 1]. Each seed gives an
 * independent field, so density, height and colour never line up.
 */
function fbm(seed: number): (x: number, z: number) => number {
  const hash = (i: number, j: number) => {
    const h = Math.sin(i * 127.1 + j * 311.7 + seed * 74.7) * 43758.5453;
    return h - Math.floor(h);
  };
  const smooth = (t: number) => t * t * (3 - 2 * t);
  const noise = (x: number, z: number) => {
    const i = Math.floor(x);
    const j = Math.floor(z);
    const fx = smooth(x - i);
    const fz = smooth(z - j);
    const a = hash(i, j);
    const b = hash(i + 1, j);
    const c = hash(i, j + 1);
    const d = hash(i + 1, j + 1);
    return a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz;
  };
  // Octaves average towards 0.5; stretch the result back out to use the full range.
  return (x, z) => {
    const v = noise(x, z) * 0.57 + noise(x * 2.03 + 17.1, z * 2.03 - 3.7) * 0.29 + noise(x * 4.11 - 9.2, z * 4.11 + 5.3) * 0.14;
    return Math.min(1, Math.max(0, (v - 0.22) / 0.56));
  };
}

/** A small seeded random, so the forest is the same on every visit. */
function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ================================================================== world */

export class ForestWorld {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera: THREE.PerspectiveCamera;
  private composer?: EffectComposer;
  private grainPass?: ShaderPass;

  private readonly clock = new THREE.Timer();
  private readonly manager = new THREE.LoadingManager();
  private readonly textures = new THREE.TextureLoader(this.manager);
  private readonly gltf = new GLTFLoader(this.manager);

  private skybox?: GroundedSkybox;
  private sun!: THREE.DirectionalLight;
  private shafts: THREE.Mesh[] = [];
  private mist: THREE.Mesh[] = [];
  private fireflies?: THREE.Points;
  private moon?: THREE.Sprite;
  private glows: THREE.Sprite[] = [];
  /** Every lantern's flame, in world space. */
  private readonly lanternSpots: THREE.Vector3[] = [];
  /** A few real lights that follow the nearest lanterns (see updateLanternLights). */
  private readonly lanternLights: THREE.PointLight[] = [];
  private readonly grassTime = { value: 0 };
  private paperMaterial?: THREE.MeshStandardMaterial;
  private poolMaterial?: THREE.MeshBasicMaterial;

  /** Where the visitor has scrolled to (target) and where the camera is (eased). */
  private target = 0;
  private progress = 0;
  private pointer = new THREE.Vector2();
  private look = new THREE.Vector2();

  private running = false;
  private frame = 0;
  private disposed = false;
  private readonly anchors: { id: string; position: THREE.Vector3 }[] = [];
  private readonly tmp = new THREE.Vector3();

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly options: WorldOptions,
  ) {
    const { lite } = options;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !lite,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, lite ? 1.25 : 1.75));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    // Neutral tone mapping keeps the photograph's colours almost untouched,
    // which is what lets the 3D objects sit inside it without a visible seam.
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.shadowMap.enabled = !lite;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    this.camera = new THREE.PerspectiveCamera(52, 1, 0.1, 400);
    this.scene.fog = new THREE.FogExp2(NIGHT_MIST, lite ? 0.04 : 0.036);
    this.scene.background = NIGHT_MIST.clone();

    this.manager.onProgress = (_url, loaded, total) =>
      options.onProgress?.(total ? loaded / total : 0);

    for (const stop of options.stops) {
      this.anchors.push({
        id: stop.id,
        // Each stop's link hangs just above the lantern on its side of the path.
        position: new THREE.Vector3(pathX(stop.z) + stop.side * 1.55, 1.85, stop.z + 2.2),
      });
    }

    this.build();
    this.resize();
  }

  /* -------------------------------------------------------- public API */

  /** 0 at the foot of the path, 1 at the end. */
  setProgress(value: number): void {
    this.target = THREE.MathUtils.clamp(value, 0, 1);
  }

  /** -1..1 in each axis, from the pointer position over the canvas. */
  setPointer(x: number, y: number): void {
    this.pointer.set(x, y);
  }

  /** Resolves once every texture and model has arrived. */
  ready(): Promise<void> {
    return new Promise((resolve) => {
      if (this.pending === 0) resolve();
      else this.manager.onLoad = () => resolve();
    });
  }

  start(): void {
    if (this.running || this.disposed) return;
    this.running = true;
    this.clock.reset();
    const tick = (time: number) => {
      if (!this.running) return;
      this.frame = requestAnimationFrame(tick);
      this.clock.update(time);
      this.update(Math.min(this.clock.getDelta(), 0.05), this.clock.getElapsed());
    };
    this.frame = requestAnimationFrame(tick);
  }

  stop(): void {
    this.running = false;
    cancelAnimationFrame(this.frame);
  }

  resize(): void {
    const width = this.canvas.clientWidth || window.innerWidth;
    const height = this.canvas.clientHeight || window.innerHeight;
    this.renderer.setSize(width, height, false);
    this.composer?.setSize(width, height);
    this.camera.aspect = width / height;
    // Narrow screens get a wider lens so the path is not a slit.
    this.camera.fov = width < height ? 68 : 52;
    this.camera.updateProjectionMatrix();
    // Pixels per metre at one metre away, so fireflies keep their real size.
    if (this.fireflies) {
      const pixels = height * this.renderer.getPixelRatio() / (2 * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)));
      (this.fireflies.material as THREE.ShaderMaterial).uniforms['scale'].value = pixels;
    }
  }

  /** Renders one frame immediately; used for the first paint and for tests. */
  renderOnce(): void {
    this.update(0, 0);
  }

  dispose(): void {
    this.disposed = true;
    this.stop();
    this.scene.traverse((object) => {
      const mesh = object as THREE.Mesh;
      mesh.geometry?.dispose();
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const material of materials) {
        if (!material) continue;
        for (const value of Object.values(material)) {
          if (value instanceof THREE.Texture) value.dispose();
        }
        material.dispose();
      }
    });
    this.composer?.dispose();
    this.renderer.dispose();
  }

  /* --------------------------------------------------------- building */

  private pending = 0;

  private build(): void {
    const rand = seeded(20190722);
    this.buildSky();
    this.buildLight();
    this.buildGround();
    this.buildTrunks(rand);
    this.buildTorii();
    this.buildStops();
    this.buildShafts(rand);
    this.buildMist(rand);
    this.buildFireflies(rand);
    this.buildMoon();
    this.buildLanternLights();
    this.buildGrass(rand);
    this.loadModels(rand);
    this.buildPost();
  }

  private texture(path: string, srgb: boolean, repeat?: [number, number]): THREE.Texture {
    this.pending++;
    const texture = this.textures.load(ASSETS + path, () => this.pending--);
    texture.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    texture.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    if (repeat) {
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      texture.repeat.set(repeat[0], repeat[1]);
    }
    return texture;
  }

  /** Diffuse + normal + packed AO/roughness/metal, as Poly Haven ships them. */
  private pbr(name: string, repeat: [number, number], extra: THREE.MeshStandardMaterialParameters = {}) {
    const arm = this.texture(`tex/${name}/arm.jpg`, false, repeat);
    return new THREE.MeshStandardMaterial({
      map: this.texture(`tex/${name}/diff.jpg`, true, repeat),
      normalMap: this.texture(`tex/${name}/nor.jpg`, false, repeat),
      aoMap: arm,
      roughnessMap: arm,
      metalness: 0,
      ...extra,
    });
  }

  private buildSky(): void {
    const sky = this.texture(
      this.options.lite ? 'sky/misty_pines_1k.jpg' : 'sky/misty_pines_4k.jpg',
      true,
    );
    sky.mapping = THREE.EquirectangularReflectionMapping;

    // Lighting comes from the same photograph, so the light on every 3D
    // object matches the light the photo was taken in.
    const env = this.texture('sky/misty_pines_1k.jpg', true);
    env.mapping = THREE.EquirectangularReflectionMapping;
    this.scene.environment = env;
    // At night the sky barely lights anything; it only lifts the blacks.
    this.scene.environmentIntensity = 0.08;

    // Height = how high the photographer's camera was; radius = how far away
    // the photographed ground meets the horizon. Tuned by eye.
    this.skybox = new GroundedSkybox(sky, 2.2, 70, this.options.lite ? 48 : 96);
    const material = this.skybox.material as THREE.MeshBasicMaterial;
    material.fog = false;
    material.depthWrite = false;
    material.onBeforeCompile = (shader) => {
      shader.uniforms['nightTint'] = { value: NIGHT_TINT };
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform vec3 nightTint;')
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
          // Day-for-night: drain the colour, then push into moonlit blue. The
          // bright mist between the trunks becomes a faint luminous haze.
          float l = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
          diffuseColor.rgb = mix(vec3(l), diffuseColor.rgb, 0.35) * nightTint;
          diffuseColor.rgb *= 0.75 + 0.5 * smoothstep(0.25, 0.7, l);`,
        );
    };
    this.skybox.renderOrder = -1;
    this.skybox.position.y = 2.2;
    this.scene.add(this.skybox);
  }

  private buildLight(): void {
    // Night: a cool, dim sky fill keeps every leaf readable in the dark...
    this.scene.add(new THREE.HemisphereLight('#6f86b4', '#1b1712', 0.9));

    // ...and the moon, filtered through the canopy, throws soft blue shadows.
    this.sun = new THREE.DirectionalLight('#a9bfe6', 1.1);
    this.sun.position.copy(MOON_DIR).multiplyScalar(40);
    this.sun.castShadow = !this.options.lite;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.02;
    this.sun.shadow.radius = 4;
    const cam = this.sun.shadow.camera;
    cam.left = -24;
    cam.right = 24;
    cam.top = 24;
    cam.bottom = -24;
    cam.near = 1;
    cam.far = 90;
    this.scene.add(this.sun, this.sun.target);
  }

  /**
   * The forest floor near the camera. It fades out with distance so the
   * photographed floor in the dome takes over without a visible edge.
   */
  private buildGround(): void {
    const geometry = new THREE.PlaneGeometry(140, 220, 70, 110);
    geometry.rotateX(-Math.PI / 2);
    geometry.translate(0, 0, -70);

    // A gentle, uneven floor: lower along the path, small swells elsewhere.
    const pos = geometry.attributes['position'] as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const fromPath = Math.abs(x - pathX(z));
      const swell =
        0.18 * Math.sin(x * 0.31) * Math.cos(z * 0.27) + 0.1 * Math.sin(x * 0.9 + z * 0.7);
      pos.setY(i, THREE.MathUtils.smoothstep(fromPath, 1.2, 6) * (0.12 + swell));
    }
    geometry.computeVertexNormals();

    // Moss and pine needles under the trees, as in the photograph; a worn
    // strip of leaf litter and earth along the path itself.
    const material = this.pbr('forrest_ground_01', [40, 62], { transparent: true });
    const pathMap = this.texture('tex/forest_leaves_02/diff.jpg', true);
    pathMap.wrapS = pathMap.wrapT = THREE.RepeatWrapping;
    material.onBeforeCompile = (shader) => {
      shader.uniforms['pathMap'] = { value: pathMap };
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vWorldPos;')
        .replace(
          '#include <worldpos_vertex>',
          '#include <worldpos_vertex>\nvWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;',
        );
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vWorldPos;\nuniform sampler2D pathMap;')
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
          float pathCentre = 1.3 * sin(0.045 * vWorldPos.z) + 0.55 * sin(0.11 * vWorldPos.z + 1.3);
          float wobble = 0.5 * sin(vWorldPos.z * 0.8) * sin(vWorldPos.x * 1.3 + 2.0);
          float worn = 1.0 - smoothstep(0.9, 2.4, abs(vWorldPos.x - pathCentre) + wobble);
          vec3 litter = texture2D(pathMap, vWorldPos.xz * 0.33).rgb;
          diffuseColor.rgb *= mix(vec3(0.82, 1.0, 0.7), vec3(1.0), worn); // greener moss away from the path
          diffuseColor.rgb = mix(diffuseColor.rgb, litter * vec3(0.85, 0.8, 0.75), worn * 0.85);
          // Break up the tiling with slow patches of darker, damper ground.
          float patchA = sin(vWorldPos.x * 0.21) * sin(vWorldPos.z * 0.17);
          float patchB = sin(vWorldPos.x * 0.07 + 1.7) * sin(vWorldPos.z * 0.05 + 0.4);
          diffuseColor.rgb *= 0.82 + 0.18 * (0.5 + 0.5 * patchA) + 0.12 * patchB;`,
        )
        .replace(
          '#include <dithering_fragment>',
          `#include <dithering_fragment>
          float d = distance(vWorldPos.xz, cameraPosition.xz);
          gl_FragColor.a *= 1.0 - smoothstep(34.0, 62.0, d);`,
        );
    };

    const ground = new THREE.Mesh(geometry, material);
    ground.receiveShadow = true;
    ground.renderOrder = 0;
    this.scene.add(ground);
  }

  /**
   * Cedar trunks. Each of three shapes is a tall cylinder that tapers,
   * swells into root buttresses at the foot, and bends a little, so no two
   * read as the same pole. Bark is the 2k scan on desktop.
   */
  private trunkGeometry(rand: () => number): THREE.BufferGeometry {
    const height = 30;
    const g = new THREE.CylinderGeometry(1, 1, height, 28, 60, true);
    g.translate(0, height / 2 - 0.4, 0);
    const p = g.attributes['position'] as THREE.BufferAttribute;
    const lobes = 4 + Math.floor(rand() * 3);
    const lobePhase = rand() * Math.PI * 2;
    const bendA = (rand() - 0.5) * 0.5;
    const bendB = (rand() - 0.5) * 0.4;
    const phase = rand() * 10;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const y = p.getY(i);
      const z = p.getZ(i);
      const angle = Math.atan2(z, x);
      // Taper: full width at the foot, about 60% by the top of the frame.
      let r = THREE.MathUtils.lerp(1, 0.62, Math.min(1, Math.max(0, y) / height));
      // Root buttresses: lobes that flare out over the first metre or so.
      const foot = Math.exp(-Math.max(0, y + 0.4) * 2.2);
      r *= 1 + foot * (0.55 + 0.45 * Math.max(0, Math.sin(angle * lobes + lobePhase)));
      // Low ridges running up the trunk, like the fluting on old cedars.
      r *= 1 + 0.035 * Math.sin(angle * 7 + y * 0.15 + phase) + 0.02 * Math.sin(angle * 13 - y * 0.3);
      // A slow bend, so the trunk is not a ruler-straight pole.
      const t = Math.max(0, y) / height;
      const bx = bendA * Math.sin(t * 2.4 + phase) * t * 3;
      const bz = bendB * Math.sin(t * 1.7 + phase * 0.5) * t * 3;
      p.setXYZ(i, Math.cos(angle) * r + bx, y, Math.sin(angle) * r + bz);
    }
    g.computeVertexNormals();
    return g;
  }

  private buildTrunks(rand: () => number): void {
    const lite = this.options.lite;
    const material = this.pbr(lite ? 'japanese_cedar_bark' : 'japanese_cedar_bark2k', [3, 18], {
      color: '#bdb2a4',
      normalScale: new THREE.Vector2(1.6, 1.6),
      transparent: true,
    });
    this.forestShader(material, true);

    const clear = this.options.stops.map((s) => s.z);
    const spots: THREE.Matrix4[] = [];
    const count = lite ? 200 : 360;
    let attempts = 0;
    while (spots.length < count && attempts++ < count * 12) {
      const z = THREE.MathUtils.lerp(26, -130, rand());
      const x = THREE.MathUtils.lerp(-40, 40, rand());
      const fromPath = Math.abs(x - pathX(z));
      if (fromPath < 3) continue;
      if (clear.some((cz) => Math.hypot(x - pathX(cz), z - cz) < 6.5)) continue;
      if (fromPath > 22 && rand() < 0.5) continue;
      // Keep trunks from overlapping each other.
      const pos = new THREE.Vector3(x, 0, z);
      if (spots.some((m) => new THREE.Vector3().setFromMatrixPosition(m).distanceTo(pos) < 1.6)) continue;

      const radius = THREE.MathUtils.lerp(0.22, 0.5, rand() * rand());
      spots.push(
        new THREE.Matrix4().compose(
          pos,
          new THREE.Quaternion().setFromEuler(
            new THREE.Euler((rand() - 0.5) * 0.03, rand() * Math.PI * 2, (rand() - 0.5) * 0.03),
          ),
          new THREE.Vector3(radius, 1, radius),
        ),
      );
    }

    // Trees near the path are real scanned pines; the far ones, which fade
    // into the photo anyway, stay as cheap procedural trunks.
    const near: THREE.Vector3[] = [];
    const far: THREE.Matrix4[] = [];
    for (const m of spots) {
      const pos = new THREE.Vector3().setFromMatrixPosition(m);
      if (Math.abs(pos.x - pathX(pos.z)) < (lite ? 9 : 15)) near.push(pos);
      else far.push(m);
    }
    this.realTrees(near, rand, () => this.proceduralTrunks(near.map((p) => new THREE.Matrix4().makeTranslation(p.x, 0, p.z).scale(new THREE.Vector3(0.35, 1, 0.35))), material, rand));
    this.proceduralTrunks(far, material, rand);
  }

  private proceduralTrunks(spots: THREE.Matrix4[], material: THREE.Material, rand: () => number): void {
    const lite = this.options.lite;
    const variants = [0, 1, 2].map(() => this.trunkGeometry(rand));
    variants.forEach((geometry, v) => {
      const mine = spots.filter((_, i) => i % variants.length === v);
      const trunks = new THREE.InstancedMesh(geometry, material, mine.length);
      mine.forEach((m, i) => trunks.setMatrixAt(i, m));
      trunks.castShadow = !lite;
      trunks.receiveShadow = true;
      this.scene.add(trunks);
    });
  }

  /**
   * Shared tree shading: fade smoothly into the photograph's own trees past
   * about 22 m (no speckle), and optionally darken with damp moss near the
   * ground. Works for instanced meshes.
   */
  private forestShader(material: THREE.Material, moss: boolean): void {
    material.transparent = true;
    material.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vWorldPos;')
        .replace(
          '#include <worldpos_vertex>',
          `#include <worldpos_vertex>
          #ifdef USE_INSTANCING
            vWorldPos = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
          #else
            vWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
          #endif`,
        );
      let fragment = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWorldPos;');
      if (moss) {
        fragment = fragment.replace(
          '#include <map_fragment>',
          `#include <map_fragment>
          float damp = 1.0 - smoothstep(0.0, 1.8, vWorldPos.y);
          diffuseColor.rgb *= mix(1.0, 0.6, damp);
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.72, 0.92, 0.55), damp * 0.7);`,
        );
      }
      shader.fragmentShader = fragment.replace(
        '#include <dithering_fragment>',
        `#include <dithering_fragment>
        float treeDist = distance(vWorldPos.xz, cameraPosition.xz);
        gl_FragColor.a *= 1.0 - smoothstep(22.0, 36.0, treeDist);`,
      );
    };
    material.needsUpdate = true;
  }

  /**
   * Real trees: Poly Haven's scanned pine (three shapes), cut down for the
   * web. Trunks and branches are kept; the millions of needle triangles are
   * replaced by a few thousand needle cards placed where the real tufts were.
   */
  private realTrees(spots: THREE.Vector3[], rand: () => number, fallback: () => void): void {
    const lite = this.options.lite;
    this.pending++;
    this.gltf.load(
      ASSETS + 'models/pine_tree_01/pine_tree_01_web.gltf',
      (gltf) => {
        this.pending--;
        gltf.scene.updateMatrixWorld(true);
        const shapes = gltf.scene.children;
        const tuned = new Set<THREE.Material>();
        shapes.forEach((shape, v) => {
          const mine = spots.filter((_, i) => i % shapes.length === v);
          const places = mine.map((p) =>
            new THREE.Matrix4().compose(
              p,
              new THREE.Quaternion().setFromEuler(new THREE.Euler((rand() - 0.5) * 0.04, rand() * Math.PI * 2, (rand() - 0.5) * 0.04)),
              new THREE.Vector3().setScalar(0.95 + rand() * 0.45),
            ),
          );
          shape.traverse((o) => {
            const source = o as THREE.Mesh;
            if (!source.isMesh) return;
            const material = source.material as THREE.MeshStandardMaterial;
            const needles = material.name.includes('foliage');
            if (!tuned.has(material)) {
              tuned.add(material);
              material.envMapIntensity = 0.6;
              if (needles) {
                material.color.set('#b9c4a4');
                material.alphaToCoverage = true;
                material.roughness = 0.95;
              } else {
                material.color.set('#c4bcb0');
              }
              this.forestShader(material, !needles);
            }
            // The scan's own node transform (including quantisation scale) is
            // folded into each instance's matrix.
            const local = source.matrixWorld;
            const mesh = new THREE.InstancedMesh(source.geometry, material, places.length);
            places.forEach((m, i) => mesh.setMatrixAt(i, new THREE.Matrix4().multiplyMatrices(m, local)));
            mesh.castShadow = !lite;
            mesh.receiveShadow = true;
            mesh.frustumCulled = false;
            this.scene.add(mesh);
          });
        });
      },
      undefined,
      () => {
        this.pending--;
        fallback();
      },
    );
  }

  /**
   * A soft carpet of grass: a few hundred thousand thin, tapered blades drawn
   * as one instanced mesh, in patchy clumps that thin out on the worn path,
   * each blade a slightly different green, all swaying gently in the breeze.
   */
  private buildGrass(rand: () => number): void {
    const lite = this.options.lite;
    // One instance is a small tuft of three blades leaning slightly apart.
    const parts: THREE.BufferGeometry[] = [];
    for (let k = 0; k < 3; k++) {
      const g = new THREE.PlaneGeometry(0.03, 1, 1, 3);
      g.translate(0, 0.5, 0);
      const gp = g.attributes['position'] as THREE.BufferAttribute;
      const gn = g.attributes['normal'] as THREE.BufferAttribute;
      const lean = (k - 1) * 0.22;
      const h = 1 - Math.abs(k - 1) * 0.25;
      for (let i = 0; i < gp.count; i++) {
        const y = gp.getY(i);
        gp.setX(i, gp.getX(i) * (1 - Math.pow(y, 1.4) * 0.92) + lean * y * y);
        gp.setY(i, y * h);
        gp.setZ(i, y * y * 0.18);
        // Normals point mostly up, so blades take the same soft light as the ground.
        gn.setXYZ(i, 0, 0.92, 0.38);
      }
      g.rotateY((k * Math.PI * 2) / 3);
      parts.push(g);
    }
    const blade = mergeGeometries(parts);

    // Three independent, irregular noise fields (no repeating pattern):
    // where the grass is thick, how tall it grows, and what colour it is.
    const thick = fbm(11);
    const tall = fbm(23);
    const tint = fbm(37);
    const dryness = fbm(51);
    const clumps = fbm(67);
    // Shades of green found on a forest floor, dark to light, plus straw.
    const palette = [
      [0.29, 0.5, 0.13], // deep shade green
      [0.26, 0.52, 0.19], // forest green
      [0.32, 0.36, 0.2], // cool blue-green
      [0.22, 0.55, 0.24], // fresh green
      [0.19, 0.48, 0.25], // olive
      [0.2, 0.62, 0.32], // sunlit yellow-green
    ];

    const count = lite ? 150000 : 560000;
    const grass = new THREE.InstancedMesh(blade, this.grassMaterial(), count);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const colour = new THREE.Color();
    const clear = this.options.stops.map((s) => s.z);
    let n = 0;
    for (let tries = 0; n < count && tries < count * 5; tries++) {
      const z = THREE.MathUtils.lerp(16, -104, rand());
      const offset = (rand() < 0.5 ? -1 : 1) * 14 * Math.pow(rand(), 1.7);
      const x = pathX(z) + offset;
      const fromPath = Math.abs(offset);
      if (fromPath < 0.5) continue;
      if (fromPath < 1.5 && rand() < 0.7) continue;
      if (clear.some((cz) => Math.hypot(x - pathX(cz), z - cz) < 1.2)) continue;

      // Density: broad thick and thin regions, with tight crowded clumps inside.
      const d = thick(x * 0.09, z * 0.09);
      const c = clumps(x * 0.45, z * 0.45);
      const density = THREE.MathUtils.clamp(0.1 + 0.95 * Math.pow(d, 1.2) + 0.6 * Math.max(0, c - 0.6), 0, 1);
      if (rand() > density) continue;

      // Length: some stretches cropped short, others long and unkempt.
      const t = tall(x * 0.07, z * 0.07);
      const height = (0.08 + 0.62 * Math.pow(t, 1.3)) * (0.8 + 0.4 * d) * (0.7 + rand() * 0.6);

      e.set((rand() - 0.5) * 0.7, rand() * Math.PI * 2, (rand() - 0.5) * 0.7);
      q.setFromEuler(e);
      m.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(0.5 + rand() * 1.0, height, 1));
      grass.setMatrixAt(n, m);

      // Colour: drift through the palette across the floor, jitter per blade,
      // and let a few patches dry out to straw.
      const pick = THREE.MathUtils.clamp(tint(x * 0.06, z * 0.06) * (palette.length - 1) + (rand() - 0.5) * 1.6, 0, palette.length - 1);
      const i = Math.floor(pick);
      const f = pick - i;
      const a1 = palette[i];
      const a2 = palette[Math.min(i + 1, palette.length - 1)];
      let h = a1[0] + (a2[0] - a1[0]) * f;
      let sat = a1[1] + (a2[1] - a1[1]) * f;
      let l = (a1[2] + (a2[2] - a1[2]) * f) * (0.85 + rand() * 0.3);
      const dry = THREE.MathUtils.smoothstep(dryness(x * 0.05, z * 0.05), 0.68, 0.85) * (0.5 + rand() * 0.5);
      if (rand() < 0.04) h -= 0.06; // the odd yellowing blade anywhere
      h = h + (0.12 - h) * dry;
      sat = sat + (0.32 - sat) * dry;
      l = l + (0.34 - l) * dry;
      colour.setHSL(h, sat, l);
      grass.setColorAt(n, colour);
      n++;
    }
    grass.count = n;
    grass.frustumCulled = false;
    grass.receiveShadow = true;
    this.scene.add(grass);
  }

  private grassMaterial(): THREE.MeshStandardMaterial {
    const material = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.92,
      side: THREE.DoubleSide,
      envMapIntensity: 0.7,
    });
    material.onBeforeCompile = (shader) => {
      shader.uniforms['uTime'] = this.grassTime;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uTime;\nvarying float vBladeY;')
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          vBladeY = position.y;
          vec3 root = instanceMatrix[3].xyz;
          float gust = sin(uTime * 0.7 + root.x * 0.15 + root.z * 0.1) * 0.5 + 0.5;
          float sway = sin(uTime * 1.9 + root.x * 0.8 + root.z * 0.6) * (0.05 + 0.09 * gust);
          transformed.x += sway * position.y * position.y;
          transformed.z += sway * 0.6 * position.y * position.y;`,
        );
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vBladeY;')
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          // Darker, damper at the root; light catches the tips.
          diffuseColor.rgb *= mix(0.4, 1.0, smoothstep(0.0, 1.0, vBladeY));`,
        );
    };
    return material;
  }

  /** A weathered stone torii at the foot of the path. */
  private buildTorii(): void {
    const z = -8;
    const stone = this.pbr('mossy_rock', [1, 2], { color: '#a9a89f' });
    const group = new THREE.Group();

    for (const side of [-1, 1]) {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.3, 4.3, 20), stone);
      pillar.position.set(side * 1.85, 2.15, 0);
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.32, 20), stone);
      foot.position.set(side * 1.85, 0.12, 0);
      group.add(pillar, foot);
    }

    // The top lintel lifts at the ends; that curve is what reads as "torii".
    const kasagi = new THREE.BoxGeometry(5.8, 0.34, 0.52, 40, 1, 1);
    const p = kasagi.attributes['position'] as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const t = p.getX(i) / 2.9;
      p.setY(i, p.getY(i) + 0.22 * Math.pow(Math.abs(t), 3.2));
    }
    kasagi.computeVertexNormals();
    const top = new THREE.Mesh(kasagi, stone);
    top.position.y = 4.48;

    const shimaki = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.24, 0.42), stone);
    shimaki.position.y = 4.18;
    const nuki = new THREE.Mesh(new THREE.BoxGeometry(4.7, 0.28, 0.24), stone);
    nuki.position.y = 3.35;
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.6, 0.22), stone);
    strut.position.y = 3.78;
    group.add(top, shimaki, nuki, strut);

    group.traverse((o) => {
      o.castShadow = !this.options.lite;
      o.receiveShadow = true;
    });
    group.position.set(pathX(z), 0, z);
    group.rotation.y = Math.atan2(pathX(z - 1) - pathX(z), -1) + Math.PI;
    this.scene.add(group);
  }

  /** Each stop: a carved stone marker and a pair of lit stone lanterns. */
  private buildStops(): void {
    const stone = this.pbr('mossy_rock', [1, 1.6], { color: '#aeada4' });
    const lanternStone = this.pbr('mossy_rock', [1, 1], { color: '#b5b3a8' });
    const flame = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffe2b0').multiplyScalar(3), fog: false });
    const halo = new THREE.SpriteMaterial({
      map: this.radialTexture('#ffcf8a'),
      color: '#ffa65a',
      transparent: true,
      opacity: 0.6,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });

    for (const stop of this.options.stops) {
      const x = pathX(stop.z);

      // The marker stone, with its kanji cut into the face.
      const stele = new THREE.Group();
      const slab = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.9, 0.26, 1, 6, 1), stone);
      slab.position.y = 0.95;
      const carving = new THREE.Mesh(
        new THREE.PlaneGeometry(0.5, 0.5),
        new THREE.MeshStandardMaterial({
          map: this.glyphTexture(stop.glyph),
          transparent: true,
          roughness: 1,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -2,
        }),
      );
      carving.position.set(0, 1.35, 0.131);
      stele.add(slab, carving);
      stele.position.set(x + stop.side * 2.1, 0, stop.z);
      stele.rotation.y = -stop.side * 0.55;
      stele.traverse((o) => {
        o.castShadow = !this.options.lite;
        o.receiveShadow = true;
      });
      this.scene.add(stele);

      // Two lanterns facing each other across the path, a little before the stone.
      for (const side of [-1, 1] as const) {
        const lantern = this.lantern(lanternStone, flame, halo);
        lantern.position.set(x + side * 1.55, 0, stop.z + 2.2);
        this.scene.add(lantern);
        this.lanternSpots.push(new THREE.Vector3(x + side * 1.55, 1.07, stop.z + 2.2));
      }
    }

    // The end of the path: a round stone dais with one tall lantern on it,
    // where the walk stops and the quote appears.
    const z = END_Z - 11;
    const x = pathX(z);
    const dais = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.85, 0.22, 10), stone);
    dais.position.set(x, 0.11, z);
    const step = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.45, 0.12, 10), stone);
    step.position.set(x, 0.06, z);
    for (const mesh of [dais, step]) {
      mesh.castShadow = !this.options.lite;
      mesh.receiveShadow = true;
      this.scene.add(mesh);
    }
    const shrine = this.lantern(lanternStone, flame, halo);
    shrine.scale.setScalar(1.9);
    shrine.position.set(x, 0.22, z);
    this.scene.add(shrine);
    this.lanternSpots.push(new THREE.Vector3(x, 0.22 + 1.07 * 1.9, z));
  }

  /**
   * A tōrō: plinth, post, platform, a paper-screened firebox with a small
   * flame inside, layered eaves, and a jewel finial. Each one flickers on its
   * own and throws a warm pool of light on the ground.
   */
  private lantern(
    stone: THREE.Material,
    flame: THREE.Material,
    halo: THREE.SpriteMaterial,
  ): THREE.Group {
    const group = new THREE.Group();
    const add = (geometry: THREE.BufferGeometry, y: number, material = stone) => {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.y = y;
      mesh.castShadow = !this.options.lite;
      mesh.receiveShadow = true;
      group.add(mesh);
      return mesh;
    };
    add(new THREE.CylinderGeometry(0.34, 0.4, 0.12, 6), 0.06);
    add(new THREE.CylinderGeometry(0.24, 0.3, 0.1, 6), 0.17);
    add(new THREE.CylinderGeometry(0.095, 0.12, 0.56, 16), 0.5);
    add(new THREE.TorusGeometry(0.11, 0.025, 6, 16), 0.62).rotation.x = Math.PI / 2;
    add(new THREE.CylinderGeometry(0.3, 0.18, 0.13, 6), 0.84);

    // Firebox: four stone posts, a lintel, and paper screens lit from inside.
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const post = add(new THREE.BoxGeometry(0.075, 0.32, 0.075), 1.07);
      post.position.x = Math.cos(a) * 0.17;
      post.position.z = Math.sin(a) * 0.17;
    }
    add(new THREE.CylinderGeometry(0.27, 0.25, 0.05, 6), 1.25);
    const paper = this.paperMaterial ??= new THREE.MeshStandardMaterial({
      color: '#3a2a1c',
      emissive: new THREE.Color('#ffae5c'),
      emissiveMap: this.shojiTexture(),
      emissiveIntensity: 3.2,
      roughness: 1,
      side: THREE.DoubleSide,
    });
    for (let i = 0; i < 4; i++) {
      const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.23, 0.26), paper);
      const a = (i / 4) * Math.PI * 2;
      screen.position.set(Math.cos(a) * 0.12, 1.07, Math.sin(a) * 0.12);
      screen.rotation.y = -a + Math.PI / 2;
      group.add(screen);
    }
    add(new THREE.SphereGeometry(0.035, 10, 8), 1.05, flame).scale.y = 1.6;

    // Roof: thick eave slab, then a sloped cap whose corners lift slightly.
    add(new THREE.CylinderGeometry(0.5, 0.5, 0.045, 6), 1.3);
    const cap = new THREE.ConeGeometry(0.49, 0.3, 6, 3);
    const cp = cap.attributes['position'] as THREE.BufferAttribute;
    for (let i = 0; i < cp.count; i++) {
      const r = Math.hypot(cp.getX(i), cp.getZ(i));
      if (r > 0.4) cp.setY(i, cp.getY(i) + (r - 0.4) * 0.9);
    }
    cap.computeVertexNormals();
    add(cap, 1.47);
    add(new THREE.CylinderGeometry(0.05, 0.08, 0.08, 8), 1.65);
    add(new THREE.SphereGeometry(0.075, 14, 10), 1.74).scale.y = 1.25;

    const glow = new THREE.Sprite(halo.clone());
    glow.scale.setScalar(1.7);
    glow.position.y = 1.07;
    group.add(glow);
    this.glows.push(glow);

    // Warm pool of light on the ground around the lantern.
    const pool = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 3.2),
      (this.poolMaterial ??= new THREE.MeshBasicMaterial({
        map: this.radialTexture('#ff9a45'),
        transparent: true,
        opacity: 0.2,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -4,
      })),
    );
    pool.rotation.x = -Math.PI / 2;
    pool.position.y = 0.03;
    group.add(pool);
    return group;
  }

  /** Washi paper over a lattice: the screen pattern seen in the firebox. */
  private shojiTexture(): THREE.Texture {
    return this.canvasTexture(128, (ctx) => {
      const g = ctx.createRadialGradient(64, 70, 4, 64, 64, 80);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(1, '#8a6a4a');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
      ctx.strokeStyle = 'rgba(30,18,8,0.85)';
      ctx.lineWidth = 6;
      for (const t of [42, 86]) {
        ctx.beginPath();
        ctx.moveTo(t, 0);
        ctx.lineTo(t, 128);
        ctx.moveTo(0, t);
        ctx.lineTo(128, t);
        ctx.stroke();
      }
      ctx.lineWidth = 12;
      ctx.strokeRect(0, 0, 128, 128);
    });
  }

  /** Soft beams of moonlight coming down through gaps in the canopy. */
  private buildShafts(rand: () => number): void {
    const texture = this.shaftTexture();
    for (let i = 0; i < (this.options.lite ? 5 : 9); i++) {
      const material = new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
        side: THREE.DoubleSide,
        color: '#9fbbe8',
      });
      const shaft = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
      const z = THREE.MathUtils.lerp(-2, END_Z - 10, (i + rand() * 0.6) / 9);
      const width = 1.8 + rand() * 2.6;
      shaft.scale.set(width, 26, 1);
      shaft.position.set(pathX(z) + (rand() - 0.5) * 10, 11, z);
      shaft.userData = { base: 0.07 + rand() * 0.07, phase: rand() * 10, lean: 0.32 + rand() * 0.1 };
      this.shafts.push(shaft);
      this.scene.add(shaft);
    }
  }

  /** Low sheets of drifting mist between the trees. */
  private buildMist(rand: () => number): void {
    const texture = this.noiseTexture();
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    for (let i = 0; i < (this.options.lite ? 6 : 12); i++) {
      const map = texture.clone();
      map.needsUpdate = true;
      map.repeat.set(1.5, 1);
      const material = new THREE.MeshBasicMaterial({
        map,
        color: '#55657e',
        transparent: true,
        opacity: 0.2 + rand() * 0.16,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const sheet = new THREE.Mesh(new THREE.PlaneGeometry(36, 5), material);
      const z = THREE.MathUtils.lerp(4, END_Z - 14, i / 11) + (rand() - 0.5) * 4;
      sheet.position.set(pathX(z) + (rand() - 0.5) * 8, 0.9 + rand() * 1.2, z);
      sheet.userData = { speed: 0.004 + rand() * 0.006 };
      this.mist.push(sheet);
      this.scene.add(sheet);
    }
  }

  /**
   * Fireflies drifting over the grass along the whole path. Each one wanders
   * on its own slow loop and glows for a moment, then goes dark, so the wood
   * always has a few sparks of life in it.
   */
  private buildFireflies(rand: () => number): void {
    const count = this.options.lite ? 220 : 520;
    const positions = new Float32Array(count * 3);
    const phases = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const z = THREE.MathUtils.lerp(START_Z + 2, END_Z - 14, rand());
      const side = rand() < 0.5 ? -1 : 1;
      positions[i * 3] = pathX(z) + side * (0.9 + Math.pow(rand(), 0.7) * 8);
      positions[i * 3 + 1] = 0.25 + Math.pow(rand(), 1.6) * 2.6;
      positions[i * 3 + 2] = z;
      phases[i] = rand();
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('phase', new THREE.BufferAttribute(phases, 1));
    this.fireflies = new THREE.Points(
      geometry,
      new THREE.ShaderMaterial({
        uniforms: {
          time: { value: 0 },
          scale: { value: 800 },
          color: { value: new THREE.Color('#d6ff6b') },
        },
        vertexShader: `
          attribute float phase;
          uniform float time;
          uniform float scale;
          varying float vGlow;
          void main() {
            vec3 p = position;
            float t = time * (0.18 + phase * 0.14);
            p.x += sin(t + phase * 31.0) * 0.6 + sin(t * 2.3 + phase * 7.0) * 0.15;
            p.y += sin(t * 1.3 + phase * 17.0) * 0.3;
            p.z += cos(t * 0.9 + phase * 23.0) * 0.6;
            // Mostly dark, with a slow swell of light every few seconds.
            float blink = sin(time * (0.5 + phase * 0.7) + phase * 60.0);
            vGlow = 0.06 + pow(max(blink, 0.0), 4.0);
            vec4 mv = modelViewMatrix * vec4(p, 1.0);
            vGlow *= exp(-max(-mv.z - 4.0, 0.0) * 0.06);
            // A firefly's glow is a few centimetres across, more while it is lit.
            gl_PointSize = min(scale * (0.06 + 0.1 * vGlow) / -mv.z, 48.0);
            gl_Position = projectionMatrix * mv;
          }`,
        fragmentShader: `
          uniform vec3 color;
          varying float vGlow;
          void main() {
            float d = length(gl_PointCoord - 0.5) * 2.0;
            float core = smoothstep(1.0, 0.0, d);
            gl_FragColor = vec4(color * vGlow * core * core * 4.0, 1.0);
          }`,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    this.fireflies.frustumCulled = false;
    this.scene.add(this.fireflies);
  }

  /** A soft moon glow high in the canopy; the trees in front of it cut it up. */
  private buildMoon(): void {
    this.moon = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.radialTexture('#dce8ff'),
        color: '#9db4dc',
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      }),
    );
    this.moon.scale.setScalar(34);
    this.scene.add(this.moon);
  }

  /**
   * Twenty lanterns cannot all be real lights: every light costs every
   * blade of grass. Instead a handful of point lights are shared out. Light
   * k always serves a lantern whose index is k modulo the light count, and
   * picks whichever of those is nearest, so the hand-over happens far away,
   * where its light has already faded to nothing.
   */
  private buildLanternLights(): void {
    const count = Math.min(this.lanternSpots.length, this.options.lite ? 4 : 8);
    for (let i = 0; i < count; i++) {
      const light = new THREE.PointLight(LANTERN, 0, 8, 2);
      this.lanternLights.push(light);
      this.scene.add(light);
    }
  }

  private updateLanternLights(elapsed: number): void {
    const n = this.lanternLights.length;
    if (!n) return;
    // Lanterns sharing a light stand n/2 stops apart; the hand-over happens
    // halfway, so each light must have faded out by then.
    const reach = (n / 4) * this.stopSpacing();
    for (let k = 0; k < n; k++) {
      let best: THREE.Vector3 | undefined;
      let bestD = Infinity;
      for (let i = k; i < this.lanternSpots.length; i += n) {
        const d = this.lanternSpots[i].distanceTo(this.camera.position);
        if (d < bestD) {
          bestD = d;
          best = this.lanternSpots[i];
        }
      }
      const light = this.lanternLights[k];
      if (!best) {
        light.intensity = 0;
        continue;
      }
      light.position.copy(best);
      const flicker = 1 + 0.08 * Math.sin(elapsed * 3.1 + k * 1.7) + 0.05 * Math.sin(elapsed * 7.3 + k * 4.1);
      light.intensity = 3.4 * flicker * (1 - THREE.MathUtils.smoothstep(bestD, reach * 0.55, reach * 0.95));
    }
  }

  /** Average distance between stops along the path, in metres. */
  private stopSpacing(): number {
    const zs = this.options.stops.map((s) => s.z);
    if (zs.length < 2) return 10;
    return (Math.max(...zs) - Math.min(...zs)) / (zs.length - 1);
  }

  /** Scanned boulders and a fallen log. */
  private loadModels(rand: () => number): void {
    for (const set of ['rock_moss_set_01', 'rock_moss_set_02']) {
      this.pending++;
      this.gltf.load(ASSETS + `models/${set}/${set}_1k.gltf`, (gltf) => {
        this.pending--;
        const rocks: THREE.Mesh[] = [];
        gltf.scene.traverse((o) => {
          if ((o as THREE.Mesh).isMesh) rocks.push(o as THREE.Mesh);
        });
        for (let i = 0; i < 26; i++) {
          const source = rocks[Math.floor(rand() * rocks.length)];
          const rock = new THREE.Mesh(source.geometry, source.material);
          const z = THREE.MathUtils.lerp(10, -95, rand());
          const side = rand() < 0.5 ? -1 : 1;
          const x = pathX(z) + side * THREE.MathUtils.lerp(1.4, 12, Math.pow(rand(), 1.4));
          const scale = 0.35 + rand() * 0.75;
          rock.position.set(x, -0.12 * scale, z);
          rock.rotation.y = rand() * Math.PI * 2;
          rock.scale.setScalar(scale);
          rock.castShadow = !this.options.lite;
          rock.receiveShadow = true;
          this.scene.add(rock);
        }
      });
    }

    this.loadScanned(rand);

    this.pending++;
    this.gltf.load(ASSETS + 'models/dead_tree_trunk/dead_tree_trunk_1k.gltf', (gltf) => {
      this.pending--;
      const placements: [number, number, number][] = [
        [-3.6, -15, 0.4],
        [4.2, -31, -0.9],
        [-5, -47, 1.2],
        [3.4, -62, 0.2],
      ];
      for (const [dx, z, ry] of placements) {
        const log = gltf.scene.clone();
        log.position.set(pathX(z) + dx, 0, z);
        log.rotation.y = ry;
        log.scale.setScalar(1.4);
        log.traverse((o) => {
          o.castShadow = !this.options.lite;
          o.receiveShadow = true;
        });
        this.scene.add(log);
      }
    });
  }

  /**
   * Scanned foliage reads as plastic when it is too saturated, too even and
   * lit from both sides at full strength. Calm it down to match the photo.
   */
  private naturalFoliage(material: THREE.MeshStandardMaterial): void {
    material.side = THREE.DoubleSide;
    material.color.set('#c2c6ae');
    material.roughness = 0.95;
    material.envMapIntensity = 0.55;
    if (material.transparent || material.alphaMap || material.alphaTest > 0) {
      material.transparent = false;
      material.alphaTest = 0.45;
      material.alphaToCoverage = true;
    }
    material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        // Pull saturation down and let the undersides fall into shadow.
        float luma = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
        diffuseColor.rgb = mix(vec3(luma), diffuseColor.rgb, 0.72);
        diffuseColor.rgb *= gl_FrontFacing ? 1.0 : 0.6;`,
      );
    };
    material.needsUpdate = true;
  }

  /**
   * Loads a Poly Haven scan and lays copies of it out as instanced meshes.
   * The model is first centred and scaled so its largest side is 1 m, which
   * makes the sizes passed in real metres whatever the scan's own units.
   */
  private scatter(
    name: string,
    spots: { x: number; z: number; size: number; height?: number; sink?: number; ry: number; tilt?: number }[],
    tune?: (material: THREE.MeshStandardMaterial) => void,
    shadows = true,
  ): void {
    this.pending++;
    this.gltf.load(ASSETS + `models/${name}/${name}_1k.gltf`, (gltf) => {
      this.pending--;
      gltf.scene.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(gltf.scene);
      const size = box.getSize(new THREE.Vector3());
      const centre = box.getCenter(new THREE.Vector3());
      const unit = 1 / Math.max(size.x, size.y, size.z);
      const normalise = new THREE.Matrix4()
        .makeScale(unit, unit, unit)
        .multiply(new THREE.Matrix4().makeTranslation(-centre.x, -box.min.y, -centre.z));

      const tuned = new Set<THREE.Material>();
      gltf.scene.traverse((o) => {
        const source = o as THREE.Mesh;
        if (!source.isMesh) return;
        const geometry = source.geometry.clone();
        geometry.applyMatrix4(new THREE.Matrix4().multiplyMatrices(normalise, source.matrixWorld));
        const material = source.material as THREE.MeshStandardMaterial;
        if (tune && !tuned.has(material)) {
          tune(material);
          tuned.add(material);
        }
        const mesh = new THREE.InstancedMesh(geometry, material, spots.length);
        spots.forEach((spot, i) => {
          const height = spot.height ?? spot.size;
          mesh.setMatrixAt(
            i,
            new THREE.Matrix4().compose(
              new THREE.Vector3(spot.x, -(spot.sink ?? 0) * height * size.y * unit, spot.z),
              new THREE.Quaternion().setFromEuler(new THREE.Euler(spot.tilt ?? 0, spot.ry, (spot.tilt ?? 0) * 0.7)),
              new THREE.Vector3(spot.size, height, spot.size),
            ),
          );
        });
        mesh.castShadow = shadows && !this.options.lite;
        mesh.receiveShadow = true;
        this.scene.add(mesh);
      });
    });
  }

  /** Scanned stepping stones, boulders, small rocks, stumps, shrubs and grass. */
  private loadScanned(rand: () => number): void {
    const lite = this.options.lite;
    const clear = this.options.stops.map((s) => s.z);
    const nearStop = (x: number, z: number, r: number) =>
      clear.some((cz) => Math.hypot(x - pathX(cz), z - cz) < r);

    // Stepping stones: one flat scanned stone, squashed, turned and resized
    // so each reads as a different stone.
    const steps = [];
    for (let z = START_Z; z > END_Z - 8.5; z -= 0.95 + rand() * 0.3) {
      steps.push({
        x: pathX(z) + (rand() - 0.5) * 0.4,
        z: z + (rand() - 0.5) * 0.15,
        size: 0.8 + rand() * 0.3,
        height: 0.2 + rand() * 0.06,
        sink: 0.25,
        ry: rand() * Math.PI * 2,
      });
    }
    this.scatter('stone_01', steps, (m) => {
      // The scan is a warm sandstone; grey it towards the granite of the lanterns.
      m.color.set('#9a9c97');
      m.envMapIntensity = 0.6;
      m.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <map_fragment>',
          `#include <map_fragment>
          float luma = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
          diffuseColor.rgb = mix(vec3(luma), diffuseColor.rgb, 0.35);`,
        );
      };
    });

    // Boulders and rocks off the path.
    const rocks = (n: number, near: number, far: number, min: number, max: number) => {
      const out = [];
      for (let i = 0, tries = 0; i < n && tries < n * 10; tries++) {
        const z = THREE.MathUtils.lerp(10, -100, rand());
        const side = rand() < 0.5 ? -1 : 1;
        const x = pathX(z) + side * THREE.MathUtils.lerp(near, far, Math.pow(rand(), 1.3));
        if (nearStop(x, z, 3.5)) continue;
        const size = THREE.MathUtils.lerp(min, max, rand());
        out.push({ x, z, size, height: size * (0.7 + rand() * 0.5), sink: 0.2, ry: rand() * Math.PI * 2, tilt: (rand() - 0.5) * 0.3 });
        i++;
      }
      return out;
    };
    const stoneTint = (m: THREE.MeshStandardMaterial) => (m.color.set('#a9a99c'), (m.envMapIntensity = 0.6));
    // Phones skip the heaviest scans (boulders, stumps, grass) to keep the download small.
    if (!lite) this.scatter('boulder_01', rocks(9, 4, 16, 1.6, 3.2), stoneTint);
    this.scatter('rock_07', rocks(lite ? 10 : 18, 1.6, 12, 0.5, 1.2), stoneTint);
    this.scatter('rock_09', rocks(lite ? 14 : 26, 1.2, 10, 0.25, 0.6), stoneTint);

    // A few cut stumps: someone has tended this forest.
    const stumps = [];
    for (let i = 0; i < (lite ? 4 : 8); i++) {
      const z = THREE.MathUtils.lerp(4, -90, (i + rand() * 0.6) / 8);
      const side = i % 2 ? 1 : -1;
      const x = pathX(z) + side * THREE.MathUtils.lerp(3.5, 9, rand());
      if (nearStop(x, z, 4)) continue;
      stumps.push({ x, z, size: 0.9 + rand() * 0.6, ry: rand() * Math.PI * 2 });
    }
    if (!lite) this.scatter('tree_stump_01', stumps, (m) => (m.envMapIntensity = 0.6));

    // Low shrubs and tufts of grass so the floor is not just ferns.
    const plants = (n: number, near: number, far: number, min: number, max: number) => {
      const out = [];
      for (let i = 0; i < n; i++) {
        const z = THREE.MathUtils.lerp(12, -100, rand());
        const side = rand() < 0.5 ? -1 : 1;
        const x = pathX(z) + side * THREE.MathUtils.lerp(near, far, Math.pow(rand(), 1.6));
        out.push({ x, z, size: THREE.MathUtils.lerp(min, max, rand()), ry: rand() * Math.PI * 2 });
      }
      return out;
    };
    const foliage = (m: THREE.MeshStandardMaterial) => this.naturalFoliage(m);
    // Moss cushions hug the ground; a few fallen branches lie among them.
    this.scatter('moss_01', plants(lite ? 40 : 110, 1.0, 12, 0.6, 1.4), foliage, false);
    if (!lite) {
      this.scatter(
        'dry_branches_medium_01',
        plants(40, 1.4, 10, 0.9, 1.8),
        (m) => (m.color.set('#a59a8c'), (m.envMapIntensity = 0.5)),
        false,
      );
    }
  }

  /**
   * Post-processing: a touch of bloom on the lantern light, then film grain,
   * a soft vignette and a gentle grade (cooler shadows, warmer highlights).
   */
  private buildPost(): void {
    if (this.options.lite) return;
    const composer = new EffectComposer(this.renderer);
    composer.addPass(new RenderPass(this.scene, this.camera));
    composer.addPass(new UnrealBloomPass(new THREE.Vector2(512, 512), 0.6, 0.55, 0.72));
    composer.addPass(new OutputPass());
    this.grainPass = new ShaderPass({
      uniforms: {
        tDiffuse: { value: null },
        time: { value: 0 },
      },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `
        uniform sampler2D tDiffuse; uniform float time; varying vec2 vUv;
        float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)) + time) * 43758.5453); }
        void main(){
          vec3 c = texture2D(tDiffuse, vUv).rgb;
          float l = dot(c, vec3(0.299,0.587,0.114));
          c = mix(c * vec3(0.96,1.0,1.03), c * vec3(1.03,1.0,0.95), smoothstep(0.25,0.8,l));
          vec2 q = vUv - 0.5;
          c *= 1.0 - dot(q,q) * 0.55;
          c += (hash(vUv * 1000.0) - 0.5) * 0.035;
          gl_FragColor = vec4(c, 1.0);
        }`,
    });
    composer.addPass(this.grainPass);
    this.composer = composer;
  }

  /* ----------------------------------------------------------- frames */

  private update(dt: number, elapsed: number): void {
    // Ease toward the scroll position so the walk never jerks.
    const ease = dt === 0 ? 1 : 1 - Math.exp(-dt * 2.6);
    this.progress += (this.target - this.progress) * ease;
    this.look.lerp(this.pointer, dt === 0 ? 1 : 1 - Math.exp(-dt * 2));

    const z = THREE.MathUtils.lerp(START_Z, END_Z, this.progress);
    const bob = Math.sin(z * 2.1) * 0.025;
    this.camera.position.set(pathX(z), EYE + bob, z);
    const ahead = z - 7;
    this.tmp.set(
      pathX(ahead) + this.look.x * 2.4,
      EYE - 0.15 + this.look.y * 1.1,
      ahead,
    );
    this.camera.lookAt(this.tmp);

    // The photographed distance always stays centred on the visitor.
    if (this.skybox) {
      this.skybox.position.x = this.camera.position.x;
      this.skybox.position.z = this.camera.position.z;
    }

    // Keep the sharp part of the shadow map around the visitor.
    this.sun.target.position.set(this.camera.position.x, 0, z - 8);
    this.sun.position.copy(MOON_DIR).multiplyScalar(40).add(this.sun.target.position);
    if (this.moon) this.moon.position.copy(MOON_DIR).multiplyScalar(150).add(this.camera.position);

    this.updateLanternLights(elapsed);
    if (this.fireflies) (this.fireflies.material as THREE.ShaderMaterial).uniforms['time'].value = elapsed;

    for (const shaft of this.shafts) {
      const d = shaft.userData as { base: number; phase: number; lean: number };
      const m = shaft.material as THREE.MeshBasicMaterial;
      m.opacity = d.base * (0.7 + 0.3 * Math.sin(elapsed * 0.35 + d.phase));
      // Face the camera around the vertical axis, leaning with the light.
      shaft.rotation.set(0, Math.atan2(
        this.camera.position.x - shaft.position.x,
        this.camera.position.z - shaft.position.z,
      ), d.lean);
    }

    for (const sheet of this.mist) {
      const map = (sheet.material as THREE.MeshBasicMaterial).map!;
      map.offset.x += (sheet.userData as { speed: number }).speed * dt * 4;
      sheet.lookAt(this.camera.position.x, sheet.position.y, this.camera.position.z);
    }

    this.grassTime.value = elapsed;

    for (const [i, glow] of this.glows.entries()) {
      // Two out-of-step waves read as a flame rather than a pulse.
      glow.material.opacity =
        0.4 + 0.07 * Math.sin(elapsed * 3.1 + i * 1.7) + 0.04 * Math.sin(elapsed * 7.3 + i * 4.1);
    }

    if (this.grainPass) this.grainPass.uniforms['time'].value = elapsed % 100;

    if (this.composer) this.composer.render(dt);
    else this.renderer.render(this.scene, this.camera);

    this.options.onFrame?.(this.screenAnchors());
  }

  private screenAnchors(): ScreenAnchor[] {
    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;
    return this.anchors.map(({ id, position }) => {
      const distance = this.camera.position.distanceTo(position);
      const ahead = this.camera.position.z - position.z;
      this.tmp.copy(position).project(this.camera);
      const visible = this.tmp.z < 1 && ahead > 0.5;
      // Appear from 16 m out, fully present at 9 m, gone once beside you.
      const presence = visible
        ? THREE.MathUtils.smoothstep(16 - distance, 0, 7) * THREE.MathUtils.smoothstep(ahead, 0.5, 3)
        : 0;
      return {
        id,
        x: (this.tmp.x * 0.5 + 0.5) * width,
        y: (-this.tmp.y * 0.5 + 0.5) * height,
        presence,
      };
    });
  }

  /* --------------------------------------------- generated textures */

  private canvasTexture(size: number, draw: (ctx: CanvasRenderingContext2D) => void): THREE.Texture {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    draw(ctx);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }

  private radialTexture(color: string): THREE.Texture {
    return this.canvasTexture(128, (ctx) => {
      const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, color);
      g.addColorStop(0.25, color + 'aa');
      g.addColorStop(1, color + '00');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
    });
  }

  private shaftTexture(): THREE.Texture {
    return this.canvasTexture(256, (ctx) => {
      const across = ctx.createLinearGradient(0, 0, 256, 0);
      across.addColorStop(0, 'rgba(255,255,255,0)');
      across.addColorStop(0.5, 'rgba(255,255,255,1)');
      across.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = across;
      ctx.fillRect(0, 0, 256, 256);
      ctx.globalCompositeOperation = 'destination-in';
      const down = ctx.createLinearGradient(0, 0, 0, 256);
      down.addColorStop(0, 'rgba(0,0,0,0.05)');
      down.addColorStop(0.35, 'rgba(0,0,0,1)');
      down.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = down;
      ctx.fillRect(0, 0, 256, 256);
    });
  }

  /** Soft cloudy noise, built from layered blurred blobs. */
  private noiseTexture(): THREE.Texture {
    const rand = seeded(7);
    return this.canvasTexture(256, (ctx) => {
      ctx.clearRect(0, 0, 256, 256);
      for (let i = 0; i < 140; i++) {
        const x = rand() * 256;
        const y = 64 + rand() * 128;
        const r = 14 + rand() * 46;
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        const a = 0.05 + rand() * 0.09;
        g.addColorStop(0, `rgba(255,255,255,${a})`);
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        // Draw wrapped copies so the sheet tiles sideways without a seam.
        for (const dx of [-256, 0, 256]) ctx.fillRect(x - r + dx, y - r, r * 2, r * 2);
      }
      // Fade top and bottom so a sheet has no hard edge.
      ctx.globalCompositeOperation = 'destination-in';
      const fade = ctx.createLinearGradient(0, 0, 0, 256);
      fade.addColorStop(0, 'rgba(0,0,0,0)');
      fade.addColorStop(0.5, 'rgba(0,0,0,1)');
      fade.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = fade;
      ctx.fillRect(0, 0, 256, 256);
    });
  }

  /** A kanji cut into stone: a dark groove with a faint lit lower edge. */
  private glyphTexture(glyph: string): THREE.Texture {
    return this.canvasTexture(256, (ctx) => {
      ctx.clearRect(0, 0, 256, 256);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '500 196px "Noto Serif JP", "Yu Mincho", "Hiragino Mincho ProN", serif';
      ctx.fillStyle = 'rgba(255,250,235,0.28)';
      ctx.fillText(glyph, 128, 132);
      ctx.fillStyle = 'rgba(28,30,24,0.82)';
      ctx.fillText(glyph, 128, 128);
    });
  }
}
