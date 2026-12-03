import type { Resource } from './content';
import { roleLabels, type ResourceRole } from './resource-taxonomy';

/** Comparing a shared primary role is a navigation aid, not a capability or quality ranking. */
export function comparableGroups(resources: readonly Resource[]) {
  return (Object.entries(roleLabels) as [ResourceRole, string][])
    .map(([role, label]) => ({
      role, label,
      resources: resources.filter(resource => resource.type === 'project' && resource.role === role),
    }))
    .filter(group => group.resources.length >= 2);
}

type CapabilityResource = Pick<Resource, 'type' | 'topicSlug' | 'topicZhTitle' | 'capabilities'>;

/** Surface shared recorded dimensions across topics, never infer support or equivalence. */
export function crossTopicCapabilities(resource: CapabilityResource, resources: readonly CapabilityResource[]) {
  if (resource.type !== 'project') return [];
  return resource.capabilities.flatMap(({ id }) => {
    const matches = new Map<string, { topic: string; label: string; count: number }>();
    for (const candidate of resources) {
      if (candidate.type !== 'project' || candidate.topicSlug === resource.topicSlug ||
          !candidate.capabilities.some(item => item.id === id)) continue;
      const group = matches.get(candidate.topicSlug);
      if (group) group.count++;
      else matches.set(candidate.topicSlug, { topic: candidate.topicSlug, label: candidate.topicZhTitle, count: 1 });
    }
    return matches.size ? [{ id, topics: [...matches.values()] }] : [];
  });
}
