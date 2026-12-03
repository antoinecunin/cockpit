import { ColorManagement } from "three";

// Les couleurs sont choisies à l'œil, comme des encres : aucune conversion.
// Ce module doit être chargé avant toute création de couleur.
ColorManagement.enabled = false;

export { Color } from "three";
