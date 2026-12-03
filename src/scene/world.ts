import {
  type BufferGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  type Object3D,
  Scene,
  SphereGeometry,
  Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { groundHeight } from "./ground";

export const palette = {
  cream: "#f6ecd4",
  orange: "#e8743b",
  ink: "#3a3550",
  grey: "#a9a6a0",
  teal: "#2f9c94",
  blue: "#3d5a9e",
  red: "#c8452f",
  yellow: "#f2bf3f",
  brown: "#7a4a38",
  water: "#79b8d8",
  screen: "#8ff0e0",
  wood: "#5b3b3a",
  seat: "#6a5a78",
  sand: "#e9a062",
  rock: "#b8694a",
  paleRock: "#d08d63",
};

/** Ce que le rendu à l'encre doit savoir d'un objet. */
export const Kind = { object: 1, ground: 2, glowing: 3 } as const;
export type Kind = (typeof Kind)[keyof typeof Kind];

export interface Inked {
  mesh: Mesh;
  color: string;
  kind: Kind;
  vertexColors: boolean;
}

type Triple = [x: number, y: number, z: number];

/** La scène, et la liste des objets que le rendu à l'encre dessine. */
export class World {
  readonly scene = new Scene();
  readonly inked: Inked[] = [];

  ink(mesh: Mesh, color: string, kind: Kind = Kind.object, vertexColors = false): void {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.inked.push({ mesh, color, kind, vertexColors });
  }

  /** Ajoute une forme à un objet, avec sa couleur, sa position et sa rotation. */
  add(
    parent: Object3D,
    geometry: BufferGeometry,
    color: string,
    position: Triple = [0, 0, 0],
    rotation: Triple = [0, 0, 0],
    kind: Kind = Kind.object,
  ): Mesh {
    const mesh = new Mesh(geometry);
    mesh.position.set(...position);
    mesh.rotation.set(...rotation);
    parent.add(mesh);
    this.ink(mesh, color, kind);
    return mesh;
  }

  /** Barre ronde tendue entre deux points. */
  bar(parent: Object3D, from: Triple, to: Triple, radius: number, color: string): void {
    const a = new Vector3(...from);
    const b = new Vector3(...to);
    const mesh = this.add(parent, cylinder(radius, radius, a.distanceTo(b), 8), color);
    mesh.position.copy(a).lerp(b, 0.5);
    mesh.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), b.sub(a).normalize());
  }

  /** Nouvel objet posé sur le sol. Son nom permet de le retrouver pour cliquer dessus. */
  place(x: number, z: number, angle = 0, name = ""): Group {
    const group = new Group();
    group.name = name;
    group.position.set(x, groundHeight(x, z), z);
    group.rotation.y = angle;
    this.scene.add(group);
    return group;
  }
}

export const box = (w: number, h: number, d: number, radius = 0.04) =>
  new RoundedBoxGeometry(w, h, d, 2, radius);
export const cylinder = (top: number, bottom: number, height: number, sides = 20) =>
  new CylinderGeometry(top, bottom, height, sides);
export const sphere = (radius: number, width = 14, height = 10) =>
  new SphereGeometry(radius, width, height);

/** Point au-dessus du sol. */
export const above = (x: number, height: number, z: number) =>
  new Vector3(x, groundHeight(x, z) + height, z);
