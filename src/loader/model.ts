import { DefaultLoadingManager } from "three";

/** À cette adresse, three lit le fichier déjà téléchargé au lieu de le redemander. Sans fichier, il le redemande. */
export function serve(address: string, file?: string): void {
  DefaultLoadingManager.setURLModifier((url) => (url === address && file ? file : url));
}
