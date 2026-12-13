import { versionLimit, type Project } from './model';
import { writingSections } from './writing-studio';

export type ManuscriptVersion = NonNullable<Project['manuscriptVersions']>[number];

export function saveVersion(project: Project, name: string): ManuscriptVersion[] {
  const versions = project.manuscriptVersions ?? [];
  if (versions.length >= versionLimit) throw Error('Remove a version to free a slot.');
  if (!name.trim() || name.trim().length > 80) throw Error('Use a name of 1 to 80 characters.');
  const version = {
    id: crypto.randomUUID(), savedAt: new Date().toISOString(), name: name.trim(),
    manuscript: project.manuscript, writingStudio: structuredClone(project.writingStudio),
  };
  return [version, ...versions];
}

export function restoreVersion(project: Project, version: ManuscriptVersion): Project {
  const now = new Date().toISOString();
  const copy = structuredClone({
    ...project, id: crypto.randomUUID(), title: project.title.slice(0, 19988) + ' (restored)',
    createdAt: now, updatedAt: now, manuscript: version.manuscript,
    writingStudio: version.writingStudio, manuscriptVersions: undefined,
  });
  return copy;
}

function sections(project: Project, draft: Pick<Project, 'manuscript' | 'writingStudio'>) {
  const bodies = new Map(draft.writingStudio?.sections.map(section => [section.id, section.body]));
  const items = writingSections({ ...project, writingStudio: draft.writingStudio })
    .map(({ id, title }) => ({ id, title, body: bodies.get(id) ?? '' }));
  return new Map([...items, { id: 'legacy', title: 'Earlier draft', body: draft.manuscript }]
    .map(item => [item.id, item]));
}

export function compareVersion(project: Project, version: ManuscriptVersion) {
  const saved = sections(project, version), current = sections(project, project);
  return Array.from(new Set([...saved.keys(), ...current.keys()])).flatMap(id => {
    const before = saved.get(id), after = current.get(id);
    if (before?.title === after?.title && before?.body === after?.body) return [];
    return [{ id, before, after }];
  });
}
