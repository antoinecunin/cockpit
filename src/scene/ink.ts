import {
  Camera,
  DataTexture,
  DoubleSide,
  HalfFloatType,
  LinearFilter,
  type Material,
  Matrix4,
  Mesh,
  MeshLambertMaterial,
  NearestFilter,
  type PerspectiveCamera,
  PlaneGeometry,
  RepeatWrapping,
  Scene,
  ShaderMaterial,
  type Texture,
  Vector2,
  Vector3,
  type WebGLRenderer,
  WebGLRenderTarget,
} from "three";
import { Color } from "./color";
import { seeded } from "./ground";
import antialiasFragment from "./shaders/antialias.frag.glsl?raw";
import inkFragment from "./shaders/ink.frag.glsl?raw";
import type { Inked, World } from "./world";

const fullScreenVertex = `
varying vec2 u;
void main() {
  u = uv;
  gl_Position = vec4(position.xy, 0., 1.);
}`;

/**
 * Une matière éclairée normalement, qui écrit en plus dans deux autres images :
 * la couleur à plat, puis la normale (multipliée par le type d'objet) et la distance.
 */
function inkMaterial({ color, kind, vertexColors }: Inked): MeshLambertMaterial {
  const material = new MeshLambertMaterial({ side: DoubleSide, vertexColors });
  const uniforms = { flatColor: { value: new Color(color) }, kind: { value: kind } };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = `varying vec3 worldNormal;\n${shader.vertexShader}`.replace(
      "#include <skinnormal_vertex>",
      "#include <skinnormal_vertex>\nworldNormal = mat3(modelMatrix) * objectNormal;",
    );
    shader.fragmentShader = `
      layout(location = 1) out vec4 flatOut;
      layout(location = 2) out vec4 normalOut;
      uniform vec3 flatColor;
      uniform float kind;
      varying vec3 worldNormal;
      ${shader.fragmentShader}`
      .replace("#include <color_fragment>", "") // la lumière se calcule sur du blanc
      .replace(
        "#include <dithering_fragment>",
        `flatOut = vec4(flatColor, 1.);
        #ifdef USE_COLOR
          flatOut.rgb *= vColor.rgb;
        #endif
        vec3 facing = normalize(worldNormal) * (gl_FrontFacing ? 1. : -1.);
        normalOut = vec4(facing * kind, vViewPosition.z);`,
      );
  };
  material.customProgramCacheKey = () => "ink";
  material.userData.flatColor = uniforms.flatColor.value; // pour surligner un objet
  return material;
}

/** Réglages du dessin, animés selon l'heure. */
export function inkUniforms() {
  return {
    texel: { value: new Vector2() },
    dpr: { value: 1 },
    skyTop: { value: new Color() },
    skyLow: { value: new Color() },
    lightTint: { value: new Color() },
    shadowTint: { value: new Color() },
    inkColor: { value: new Color() },
    starColor: { value: new Color() },
    starDirection: { value: new Vector3() },
    night: { value: 0 },
    heatHaze: { value: 0 },
    /** Change de temps en temps, pour que le trait paraisse redessiné. */
    boil: { value: 0 },
    /** Sable dans l'air, de 0 à 1, et temps qui le fait avancer. */
    wind: { value: 0 },
    gust: { value: 0 },
    /** Couleur du sable en l'air, près du sol et en hauteur. */
    sandLow: { value: new Color() },
    sandTop: { value: new Color() },
    /** Lampe allumée : sa place, sa force et sa portée (1 : celle de la tente). */
    lamp: { value: new Vector3() },
    lampGlow: { value: 0 },
    lampReach: { value: 1 },
  };
}
export type InkUniforms = ReturnType<typeof inkUniforms>;

/** Image de 64 × 64 hasards, pour le sable en l'air. */
function grainTexture(): DataTexture {
  const random = seeded(7);
  const data = Uint8Array.from({ length: 64 * 64 * 4 }, () => random() * 256);
  const texture = new DataTexture(data, 64, 64);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export interface InkRenderer {
  resize(width: number, height: number, pixelRatio: number): void;
  render(camera: PerspectiveCamera): void;
  dispose(): void;
}

/**
 * Un rendu de la scène dans trois images (lumière, couleur à plat, normales et distance),
 * puis un dessin plein écran qui trace l'encre, puis un lissage.
 */
export function createInkRenderer(
  renderer: WebGLRenderer,
  world: World,
  uniforms: InkUniforms,
): InkRenderer {
  const scenery = new WebGLRenderTarget(1, 1, { count: 3 });
  const [light, flatColor, normalDepth] = scenery.textures as [Texture, Texture, Texture];
  normalDepth.type = HalfFloatType; // assez précis pour des traits, deux fois moins lourd
  normalDepth.minFilter = NearestFilter;
  normalDepth.magFilter = NearestFilter;
  const drawing = new WebGLRenderTarget(1, 1, { depthBuffer: false });
  const targets = [scenery, drawing];
  for (const inked of world.inked) inked.mesh.material = inkMaterial(inked);

  const fullScreen = (material: ShaderMaterial) => {
    const scene = new Scene();
    scene.add(new Mesh(new PlaneGeometry(2, 2), material));
    return scene;
  };
  const view = {
    inverseProjection: { value: new Matrix4() },
    cameraWorld: { value: new Matrix4() },
    cameraPosition3: { value: new Vector3() },
  };
  const grain = grainTexture();
  const inkScene = (defines: Record<string, string>) =>
    fullScreen(
      new ShaderMaterial({
        defines,
        uniforms: {
          ...uniforms,
          ...view,
          flatColor: { value: flatColor },
          light: { value: light },
          normalDepth: { value: normalDepth },
          grain: { value: grain },
        },
        depthTest: false,
        depthWrite: false,
        vertexShader: fullScreenVertex,
        fragmentShader: inkFragment,
      }),
    );
  const calm = inkScene({ CALM: "" });
  const windy = inkScene({});
  const antialias = fullScreen(
    new ShaderMaterial({
      uniforms: { t: { value: drawing.texture }, px: uniforms.texel },
      depthTest: false,
      depthWrite: false,
      vertexShader: fullScreenVertex,
      fragmentShader: antialiasFragment,
    }),
  );
  const flatCamera = new Camera();
  // prêt d'avance : sinon l'image se fige quand le vent se lève
  renderer.compile(windy, flatCamera);

  return {
    resize(width, height, pixelRatio) {
      renderer.setPixelRatio(pixelRatio);
      renderer.setSize(width, height, false);
      const w = Math.round(width * pixelRatio);
      const h = Math.round(height * pixelRatio);
      for (const target of targets) target.setSize(w, h);
      uniforms.texel.value.set(1 / w, 1 / h);
      uniforms.dpr.value = pixelRatio;
    },
    render(camera) {
      view.inverseProjection.value.copy(camera.projectionMatrixInverse);
      view.cameraWorld.value.copy(camera.matrixWorld);
      view.cameraPosition3.value.copy(camera.position);
      renderer.setRenderTarget(scenery);
      renderer.setClearColor(0, 0);
      renderer.clear();
      renderer.render(world.scene, camera);
      renderer.setRenderTarget(drawing);
      renderer.render(uniforms.wind.value > 0 ? windy : calm, flatCamera);
      renderer.setRenderTarget(null);
      renderer.render(antialias, flatCamera);
    },
    dispose() {
      for (const target of targets) target.dispose();
      grain.dispose();
      for (const { mesh } of world.inked) {
        mesh.geometry.dispose();
        (mesh.material as Material).dispose();
      }
      for (const { children } of [calm, windy, antialias]) {
        const [sheet] = children as [Mesh];
        sheet.geometry.dispose();
        (sheet.material as Material).dispose();
      }
    },
  };
}
