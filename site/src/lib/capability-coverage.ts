import type { Resource } from './content';
import { capabilityGroups, capabilityLabels } from './resource-taxonomy';

/** Coverage counts describe recorded evidence, not whether a project supports a feature. */
export function capabilityCoverage(resources: readonly Pick<Resource, 'type' | 'topicSlug' | 'capabilities'>[]) {
  const projects = resources.filter(resource => resource.type === 'project');
  const recorded = projects.filter(resource => resource.capabilities.length > 0);
  return {
    projectCount: projects.length,
    recordedCount: recorded.length,
    topicCount: new Set(recorded.map(resource => resource.topicSlug)).size,
    dimensionCount: new Set(recorded.flatMap(resource => resource.capabilities.map(item => item.id))).size,
    evidenceCount: recorded.reduce((count, resource) => count + resource.capabilities.length, 0),
  };
}

/** Keep the same filter ID even if evidence is supplied by projects in additional topics. */
export function capabilityFilterGroups(resources: readonly Pick<Resource, 'capabilities'>[]) {
  const present = new Set(resources.flatMap(resource => resource.capabilities.map(item => item.id)));
  return capabilityGroups.map(group => ({
    label: group.label,
    options: group.ids.filter(id => present.has(id)).map(id => ({ id, label: capabilityLabels[id] })),
  })).filter(group => group.options.length > 0);
}
