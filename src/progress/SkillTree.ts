import { LanguageConceptMap, ConceptDefinition, SkillLevel } from '../types';
import { StorageManager } from '../storage/StorageManager';

export interface SkillTreeNode {
  conceptId: string;
  name: string;
  cluster: string;
  difficulty: SkillLevel;
  status: 'locked' | 'available' | 'seen' | 'understood' | 'mastered';
  prerequisites: string[];
  xpValue: number;
}

export interface SkillTreeCluster {
  name: string;
  order: number;
  nodes: SkillTreeNode[];
  progress: number; // 0-100%
}

export class SkillTree {
  constructor(private storage: StorageManager) {}

  buildTree(language: string, conceptMap: LanguageConceptMap): SkillTreeCluster[] {
    const langProgress = this.storage.getLanguageProgress(language);
    const learnedMap = new Map(
      langProgress.conceptsLearned.map(c => [c.conceptId, c])
    );

    const clusters: SkillTreeCluster[] = [];

    for (const [clusterId, clusterDef] of Object.entries(conceptMap.clusters)) {
      const nodes: SkillTreeNode[] = [];
      let completedCount = 0;

      for (const conceptId of clusterDef.concepts) {
        const concept = conceptMap.concepts[conceptId];
        if (!concept) { continue; }

        const record = learnedMap.get(conceptId);
        let status: SkillTreeNode['status'];

        if (record?.understood && record?.applied) {
          status = 'mastered';
          completedCount++;
        } else if (record?.understood) {
          status = 'understood';
          completedCount += 0.7;
        } else if (record) {
          status = 'seen';
          completedCount += 0.3;
        } else if (this.arePrerequisitesMet(concept, learnedMap)) {
          status = 'available';
        } else {
          status = 'locked';
        }

        nodes.push({
          conceptId,
          name: concept.name,
          cluster: clusterDef.name,
          difficulty: concept.difficulty,
          status,
          prerequisites: concept.prerequisites,
          xpValue: concept.xpValue,
        });
      }

      const total = clusterDef.concepts.length;
      clusters.push({
        name: clusterDef.name,
        order: clusterDef.order,
        nodes,
        progress: total > 0 ? Math.round((completedCount / total) * 100) : 0,
      });
    }

    clusters.sort((a, b) => a.order - b.order);
    return clusters;
  }

  private arePrerequisitesMet(
    concept: ConceptDefinition,
    learnedMap: Map<string, { understood: boolean }>,
  ): boolean {
    if (concept.prerequisites.length === 0) { return true; }

    return concept.prerequisites.every(prereqId => {
      const record = learnedMap.get(prereqId);
      return record?.understood === true;
    });
  }
}
