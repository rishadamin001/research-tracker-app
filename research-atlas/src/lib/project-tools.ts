import { z } from 'zod';

export const submissionStages = ['Preparing', 'Submitted', 'Under review', 'Revision requested', 'Resubmitted', 'Accepted', 'Rejected', 'Withdrawn'] as const;
export const projectTools = {
  dailyObjectives: z.array(z.object({ id: z.uuid(), date: z.iso.date(), text: z.string().max(200), done: z.boolean() })).max(365).optional(),
  contradictions: z.array(z.object({ id: z.uuid(), sources: z.array(z.string().max(500)).length(2), note: z.string().max(2000), resolved: z.boolean() })).max(200).optional(),
  submissions: z.array(z.object({ id: z.uuid(), venue: z.string().max(300), date: z.iso.date(), stage: z.enum(submissionStages), reference: z.string().max(150) })).max(100).optional(),
};
