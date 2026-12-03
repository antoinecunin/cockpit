/** Une vraie page, ouverte et relue. */
export interface Source {
  title: string;
  /** Qui la publie. */
  publisher: string;
  url: string;
}

/** Un objet du décor sur lequel on peut cliquer. */
export interface SceneObject {
  id: string;
  name: string;
  sources: Source[];
}

export const objects: SceneObject[] = [];
