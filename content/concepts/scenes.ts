import type { ConceptScene } from './scene-types';
import { LINEAR_SCENES } from './scenes-linear';
import { ARRAY_SCENES } from './scenes-array';
import { TREE_GRAPH_SCENES } from './scenes-tree-graph';
import { THEORY_SCENES } from './scenes-theory';
import { DP_SCENES } from './scenes-dp';
import { STRING_SCENES } from './scenes-string';
import { PROG_SCENES } from './scenes-prog';
import { UNION_FIND_SCENE } from './scenes-union-find';

export const CONCEPT_SCENES: Record<string, ConceptScene> = {
  ...LINEAR_SCENES,
  ...ARRAY_SCENES,
  ...TREE_GRAPH_SCENES,
  ...DP_SCENES,
  ...STRING_SCENES,
  ...PROG_SCENES,
  'union-find': UNION_FIND_SCENE,
  ...THEORY_SCENES,
};

export function sceneFor(id: string): ConceptScene | undefined {
  return CONCEPT_SCENES[id];
}
