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
