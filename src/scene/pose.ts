import { type Object3D, Quaternion, Vector3 } from "three";

const at = (object: Object3D) => object.getWorldPosition(new Vector3());

/** Applique à un os une rotation donnée dans les axes de la scène. */
function turn(bone: Object3D, rotation: Quaternion): void {
  const parent = bone.parent?.getWorldQuaternion(new Quaternion()) ?? new Quaternion();
  bone.quaternion.premultiply(parent.clone().invert().multiply(rotation).multiply(parent));
  bone.updateMatrixWorld(true);
}

/** Oriente un os pour que le suivant soit dans cette direction. */
export function point(bone: Object3D, next: Object3D, direction: Vector3): void {
  const now = at(next).sub(at(bone)).normalize();
  turn(bone, new Quaternion().setFromUnitVectors(now, direction.clone().normalize()));
}

/** Penche un os vers l'avant (z) de `angle` radians. */
export function bow(bone: Object3D, angle: number): void {
  turn(bone, new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), angle));
}

/** Amène la main ou la cheville sur un point, le coude ou le genou plié vers `bend`. */
export function reach(
  [upper, lower, end]: [Object3D, Object3D, Object3D],
  target: Vector3,
  bend: Vector3,
): void {
  const start = at(upper);
  const a = start.distanceTo(at(lower));
  const b = at(lower).distanceTo(at(end));
  const line = target.clone().sub(start);
  const distance = Math.min(line.length(), (a + b) * 0.999);
  line.normalize();
  const along = (a * a - b * b + distance * distance) / (2 * distance);
  const side = bend.clone().addScaledVector(line, -bend.dot(line)).normalize();
  const joint = line
    .clone()
    .multiplyScalar(along)
    .addScaledVector(side, Math.sqrt(Math.max(0, a * a - along * along)));
  point(upper, lower, joint);
  point(lower, end, line.multiplyScalar(distance).sub(joint));
}
