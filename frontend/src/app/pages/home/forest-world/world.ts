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
 *   4. A CAMERA THAT BEHAVES LIKE A PERSON. It walks a gently curving path at
 *      eye height, eases rather than jumps, and turns slightly toward the
 *      pointer the way your head turns toward movement.
 *
 * Later (see the plan): the photograph is replaced by Gaussian-splat captures
 * of the full path, which gives true 3D parallax at every distance.
 * ============================================================================
 */

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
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
const END_Z = -80;

/** The colour of the mist in the photograph, sampled from its horizon. */
const MIST = new THREE.Color('#a9aaa8');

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
  private motes?: THREE.Points;
  private glows: THREE.Sprite[] = [];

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
    this.scene.fog = new THREE.FogExp2(MIST, lite ? 0.04 : 0.036);
    this.scene.background = MIST.clone();

    this.manager.onProgress = (_url, loaded, total) =>
      options.onProgress?.(total ? loaded / total : 0);

    for (const stop of options.stops) {
      this.anchors.push({
        id: stop.id,
        position: new THREE.Vector3(pathX(stop.z) + stop.side * 2.1, 2.2, stop.z),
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
    this.buildStones(rand);
    this.buildTorii();
    this.buildStops();
    this.buildShafts(rand);
    this.buildMist(rand);
    this.buildMotes(rand);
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
    this.scene.environmentIntensity = 0.9;

    // Height = how high the photographer's camera was; radius = how far away
    // the photographed ground meets the horizon. Tuned by eye.
    this.skybox = new GroundedSkybox(sky, 2.2, 70, this.options.lite ? 48 : 96);
    const material = this.skybox.material as THREE.MeshBasicMaterial;
    material.fog = false;
    material.depthWrite = false;
    this.skybox.renderOrder = -1;
    this.skybox.position.y = 2.2;
    this.scene.add(this.skybox);
  }

  private buildLight(): void {
    // Overcast light: mostly from the sky, a little warmer from one side.
    this.scene.add(new THREE.HemisphereLight('#dfe3da', '#4a4636', 0.55));

    this.sun = new THREE.DirectionalLight('#fff2dc', 1.15);
    this.sun.position.set(-18, 32, 10);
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

    const material = this.pbr('forest_leaves_02', [46, 72], { transparent: true });
    material.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vWorldPos;')
        .replace(
          '#include <worldpos_vertex>',
          '#include <worldpos_vertex>\nvWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;',
        );
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vWorldPos;')
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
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

  /** Tall, straight cedar trunks that dissolve upward into the mist. */
  private buildTrunks(rand: () => number): void {
    const height = 30;
    const geometry = new THREE.CylinderGeometry(0.72, 1, height, 16, 1, true);
    geometry.translate(0, height / 2 - 0.3, 0);
    const material = this.pbr('japanese_cedar_bark', [2, 22], { color: '#c9c2b6' });
    // Far trunks dissolve (screen-door, so no sorting issues) into the real
    // trunks of the photograph behind them instead of reading as grey bars.
    // Near the ground they darken with damp moss.
    material.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vWorldPos;')
        .replace(
          '#include <worldpos_vertex>',
          '#include <worldpos_vertex>\nvWorldPos = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;',
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          varying vec3 vWorldPos;
          float trunkHash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }`,
        )
        .replace(
          '#include <clipping_planes_fragment>',
          `#include <clipping_planes_fragment>
          float trunkDist = distance(vWorldPos.xz, cameraPosition.xz);
          if (trunkHash(floor(gl_FragCoord.xy)) < smoothstep(24.0, 34.0, trunkDist)) discard;`,
        )
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
          float damp = 1.0 - smoothstep(0.0, 1.6, vWorldPos.y);
          diffuseColor.rgb *= mix(1.0, 0.55, damp);
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.75, 0.9, 0.6), damp * 0.6);`,
        );
    };

    const clear = this.options.stops.map((s) => s.z);
    const spots: THREE.Matrix4[] = [];
    const count = this.options.lite ? 240 : 420;
    let attempts = 0;
    while (spots.length < count && attempts++ < count * 12) {
      const z = THREE.MathUtils.lerp(26, -170, rand());
      const x = THREE.MathUtils.lerp(-46, 46, Math.pow(rand(), 1.0)) ;
      const fromPath = Math.abs(x - pathX(z));
      if (fromPath < 2.8) continue;
      // Each stop is a small clearing.
      if (clear.some((cz) => Math.hypot(x - pathX(cz), z - cz) < 6.5)) continue;
      // Thin out the far sides so the eye is drawn down the path.
      if (fromPath > 24 && rand() < 0.5) continue;

      const radius = THREE.MathUtils.lerp(0.2, 0.42, rand() * rand());
      const matrix = new THREE.Matrix4().compose(
        new THREE.Vector3(x, 0, z),
        new THREE.Quaternion().setFromEuler(
          new THREE.Euler((rand() - 0.5) * 0.03, rand() * Math.PI * 2, (rand() - 0.5) * 0.03),
        ),
        new THREE.Vector3(radius, 1, radius),
      );
      spots.push(matrix);
    }

    const trunks = new THREE.InstancedMesh(geometry, material, spots.length);
    spots.forEach((m, i) => trunks.setMatrixAt(i, m));
    trunks.castShadow = !this.options.lite;
    trunks.receiveShadow = true;
    this.scene.add(trunks);
  }

  /** Irregular stepping stones laid along the path. */
  private buildStones(rand: () => number): void {
    const material = this.pbr('mossy_rock', [1, 1], { color: '#b9b8ae' });
    const variants = [0, 1, 2].map(() => {
      const g = new THREE.CylinderGeometry(0.5, 0.56, 0.16, 9, 1);
      const p = g.attributes['position'] as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) {
        const angle = Math.atan2(p.getZ(i), p.getX(i));
        const k = 1 + 0.18 * Math.sin(angle * 3 + rand() * 6) + (rand() - 0.5) * 0.08;
        p.setX(i, p.getX(i) * k);
        p.setZ(i, p.getZ(i) * k * 0.72);
        if (p.getY(i) > 0) p.setY(i, p.getY(i) + (rand() - 0.5) * 0.04);
      }
      g.computeVertexNormals();
      return g;
    });

    const per = Math.ceil((START_Z - END_Z + 6) / 1.15 / variants.length);
    variants.forEach((geometry, v) => {
      const mesh = new THREE.InstancedMesh(geometry, material, per);
      let n = 0;
      for (let z = START_Z - v * 1.15; z > END_Z - 6 && n < per; z -= 1.15 * variants.length) {
        const matrix = new THREE.Matrix4().compose(
          new THREE.Vector3(pathX(z) + (rand() - 0.5) * 0.35, 0.02, z + (rand() - 0.5) * 0.2),
          new THREE.Quaternion().setFromEuler(new THREE.Euler(0, (rand() - 0.5) * 0.7, 0)),
          new THREE.Vector3(1, 1, 1).multiplyScalar(0.85 + rand() * 0.3),
        );
        mesh.setMatrixAt(n++, matrix);
      }
      mesh.count = n;
      mesh.receiveShadow = true;
      mesh.castShadow = !this.options.lite;
      this.scene.add(mesh);
    });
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
    const flame = new THREE.MeshBasicMaterial({ color: '#ffb56b', fog: false });
    const halo = new THREE.SpriteMaterial({
      map: this.radialTexture('#ffcf8a'),
      color: '#ffb36a',
      transparent: true,
      opacity: 0.5,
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
      }
    }
  }

  /** A tōrō: base, post, platform, lit firebox, flared roof, jewel finial. */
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
    add(new THREE.CylinderGeometry(0.3, 0.36, 0.18, 6), 0.09);
    add(new THREE.CylinderGeometry(0.1, 0.12, 0.62, 12), 0.49);
    add(new THREE.CylinderGeometry(0.28, 0.2, 0.14, 6), 0.87);
    // Firebox: four corner posts around a glowing core.
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const post = add(new THREE.BoxGeometry(0.07, 0.3, 0.07), 1.09);
      post.position.x = Math.cos(a) * 0.17;
      post.position.z = Math.sin(a) * 0.17;
    }
    add(new THREE.BoxGeometry(0.2, 0.22, 0.2), 1.09, flame);
    add(new THREE.ConeGeometry(0.46, 0.3, 6, 1), 1.39);
    add(new THREE.CylinderGeometry(0.05, 0.08, 0.08, 8), 1.57);
    add(new THREE.SphereGeometry(0.07, 12, 8), 1.66);

    const glow = new THREE.Sprite(halo);
    glow.scale.setScalar(1.1);
    glow.position.y = 1.09;
    group.add(glow);
    this.glows.push(glow);
    return group;
  }

  /** Soft beams of light coming down through the canopy. */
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
        color: '#fff4dd',
      });
      const shaft = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
      const z = THREE.MathUtils.lerp(-2, END_Z - 10, (i + rand() * 0.6) / 9);
      const width = 1.8 + rand() * 2.6;
      shaft.scale.set(width, 26, 1);
      shaft.position.set(pathX(z) + (rand() - 0.5) * 10, 11, z);
      shaft.userData = { base: 0.05 + rand() * 0.06, phase: rand() * 10, lean: 0.32 + rand() * 0.1 };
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
        color: '#e3e5df',
        transparent: true,
        opacity: 0.22 + rand() * 0.18,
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

  /** Dust and spores hanging in the air, catching the light. */
  private buildMotes(rand: () => number): void {
    const count = this.options.lite ? 300 : 900;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (rand() - 0.5) * 16;
      positions[i * 3 + 1] = rand() * 5;
      positions[i * 3 + 2] = (rand() - 0.5) * 22;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.motes = new THREE.Points(
      geometry,
      new THREE.PointsMaterial({
        size: 0.022,
        map: this.radialTexture('#ffffff'),
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        color: '#fffbea',
      }),
    );
    this.scene.add(this.motes);
  }

  /** Scanned ferns, boulders and a fallen log. */
  private loadModels(rand: () => number): void {
    this.pending++;
    this.gltf.load(ASSETS + 'models/fern_02/fern_02_1k.gltf', (gltf) => {
      this.pending--;
      const meshes: THREE.Mesh[] = [];
      gltf.scene.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh);
      });
      const per = this.options.lite ? 140 : 320;
      for (const source of meshes) {
        const material = source.material as THREE.MeshStandardMaterial;
        material.side = THREE.DoubleSide;
        const geometry = source.geometry.clone();
        geometry.applyMatrix4(new THREE.Matrix4().makeTranslation(
          -source.position.x, -source.position.y, -source.position.z,
        ));
        const ferns = new THREE.InstancedMesh(geometry, material, per);
        let n = 0;
        for (let tries = 0; n < per && tries < per * 6; tries++) {
          const z = THREE.MathUtils.lerp(14, -110, rand());
          const offset = (rand() < 0.5 ? -1 : 1) * THREE.MathUtils.lerp(1.0, 16, Math.pow(rand(), 1.7));
          const x = pathX(z) + offset;
          ferns.setMatrixAt(
            n++,
            new THREE.Matrix4().compose(
              new THREE.Vector3(x, 0, z),
              new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rand() * Math.PI * 2, 0)),
              new THREE.Vector3(1, 1, 1).multiplyScalar(1.1 + rand() * 1.5),
            ),
          );
        }
        ferns.count = n;
        ferns.receiveShadow = true;
        this.scene.add(ferns);
      }
    });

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
   * Post-processing: a touch of bloom on the lantern light, then film grain,
   * a soft vignette and a gentle grade (cooler shadows, warmer highlights).
   */
  private buildPost(): void {
    if (this.options.lite) return;
    const composer = new EffectComposer(this.renderer);
    composer.addPass(new RenderPass(this.scene, this.camera));
    composer.addPass(new UnrealBloomPass(new THREE.Vector2(512, 512), 0.28, 0.7, 0.86));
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
    this.sun.position.set(this.camera.position.x - 18, 32, z + 4);
    this.sun.target.position.set(this.camera.position.x, 0, z - 10);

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

    if (this.motes) {
      this.motes.position.set(this.camera.position.x, 0, z - 6);
      this.motes.rotation.y = elapsed * 0.01;
      this.motes.position.y = Math.sin(elapsed * 0.2) * 0.15;
    }

    for (const [i, glow] of this.glows.entries()) {
      glow.material.opacity = 0.42 + 0.08 * Math.sin(elapsed * 3.1 + i * 1.7);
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
