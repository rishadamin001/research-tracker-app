import { z } from 'zod';

export const experiences = ['Getting started', 'Some experience', 'Experienced'] as const;
export const profileSchema = z.object({
  display_name: z.string().trim().max(100),
  university: z.string().trim().max(150),
  department: z.string().trim().max(150),
  discipline: z.string().trim().max(100),
  experience: z.enum(['', ...experiences]),
  interests: z.array(z.string().trim().min(1).max(50)).max(12),
  goals: z.string().trim().max(1000),
  biography: z.string().trim().max(1000),
  orcid: z.string().trim().regex(/^(?:[0-9]{4}-[0-9]{4}-[0-9]{4}-[0-9]{3}[0-9X])?$/),
  show_activity: z.boolean(),
});
export type Profile = z.infer<typeof profileSchema>;
export const profileColumns = Object.keys(profileSchema.shape).join(',');
export const recentProjectsKey = 'atlas-recent-projects-v1';
const recentSchema = z.array(z.string()).max(5);

export function readRecentProjects(): string[] {
  try { return recentSchema.parse(JSON.parse(localStorage.getItem(recentProjectsKey) ?? '[]')); }
  catch { return []; }
}

export function rememberRecentProject(id: string) {
  const previous = readRecentProjects();
  if (previous[0] === id) return;
  try {
    localStorage.setItem(recentProjectsKey, JSON.stringify([id, ...previous.filter(item => item !== id)].slice(0, 5)));
  } catch { /* Project access does not depend on this history. */ }
}
