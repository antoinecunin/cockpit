import {
  Camera,
  DoubleSide,
  FloatType,
  HalfFloatType,
  type Material,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  NearestFilter,
  type PerspectiveCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  type WebGLRenderer,
  WebGLRenderTarget,
} from "three";
import { LAMP } from "./camp";
import { Color } from "./color";
import antialiasFragment from "./shaders/antialias.frag.glsl?raw";
import inkFragment from "./shaders/ink.frag.glsl?raw";
import type { World } from "./world";

const fullScreenVertex = `
varying vec2 u;
void main() {
  u = uv;
  gl_Position = vec4(position.xy, 0., 1.);
}`;

const normalVertex = `
#include <common>
#include <skinning_pars_vertex>
varying vec3 n;
varying float d;
void main() {
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  n = mat3(modelMatrix) * objectNormal;
  vec4 v = modelViewMatrix * vec4(transformed, 1.);
  d = -v.z;
  gl_Position = projectionMatrix * v;
}`;

const normalFragment = `
varying vec3 n;
varying float d;
uniform float kind;
void main() {
  vec3 q = normalize(n);
  gl_FragColor = vec4((gl_FrontFacing ? q : -q) * kind, d);
}`;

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
  };
}
export type InkUniforms = ReturnType<typeof inkUniforms>;

export interface InkRenderer {
  resize(width: number, height: number, pixelRatio: number): void;
  render(camera: PerspectiveCamera): void;
  dispose(): void;
}

/**
 * Trois rendus de la scène (lumière, couleur à plat, normales et distance),
 * puis un dessin plein écran qui trace l'encre, puis un lissage.
 */
export function createInkRenderer(
  renderer: WebGLRenderer,
  world: World,
  uniforms: InkUniforms,
): InkRenderer {
  const flatColor = new WebGLRenderTarget(1, 1);
  const light = new WebGLRenderTarget(1, 1);
  const drawing = new WebGLRenderTarget(1, 1);
  const normalDepth = new WebGLRenderTarget(1, 1, {
    type: renderer.extensions.has("EXT_color_buffer_float") ? FloatType : HalfFloatType,
    minFilter: NearestFilter,
    magFilter: NearestFilter,
  });
  const targets = [flatColor, light, drawing, normalDepth];

  const lit = new MeshLambertMaterial({ color: 0xffffff, side: DoubleSide });
  const materials = world.inked.map(({ mesh, color, kind, vertexColors }) => ({
    mesh,
    flat: new MeshBasicMaterial({ color, vertexColors, side: DoubleSide }),
    normal: new ShaderMaterial({
      side: DoubleSide,
      uniforms: { kind: { value: kind } },
      vertexShader: normalVertex,
      fragmentShader: normalFragment,
    }),
  }));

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
  const ink = fullScreen(
    new ShaderMaterial({
      uniforms: {
        ...uniforms,
        ...view,
        lamp: { value: LAMP },
        flatColor: { value: flatColor.texture },
        light: { value: light.texture },
        normalDepth: { value: normalDepth.texture },
      },
      depthTest: false,
      depthWrite: false,
      vertexShader: fullScreenVertex,
      fragmentShader: inkFragment,
    }),
  );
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

  const pass = (
    target: WebGLRenderTarget,
    camera: PerspectiveCamera,
    pick: (m: (typeof materials)[number]) => Material,
  ) => {
    for (const m of materials) m.mesh.material = pick(m);
    renderer.setRenderTarget(target);
    renderer.setClearColor(0, 0);
    renderer.clear();
    renderer.render(world.scene, camera);
  };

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
      pass(light, camera, () => lit);
      pass(flatColor, camera, (m) => m.flat);
      pass(normalDepth, camera, (m) => m.normal);
      renderer.setRenderTarget(drawing);
      renderer.render(ink, flatCamera);
      renderer.setRenderTarget(null);
      renderer.render(antialias, flatCamera);
    },
    dispose() {
      for (const target of targets) target.dispose();
      for (const m of materials) {
        m.mesh.geometry.dispose();
        m.flat.dispose();
        m.normal.dispose();
      }
      lit.dispose();
    },
  };
}
