import { DefaultLoadingManager } from "three";

/** À cette adresse, three lit désormais le fichier déjà téléchargé au lieu de le redemander. */
export function serve(address: string, file: string): void {
  DefaultLoadingManager.setURLModifier((url) => (url === address ? file : url));
}
