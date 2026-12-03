import { z } from 'zod';
import type { PracticeLesson } from '@/lib/practice-lessons';

export const progressKey = 'atlas-practice-progress-v1';

const progressSchema = z.record(z.string(), z.object({
  reflection: z.string().max(1000),
  checkedOption: z.number().int().min(0).max(2).optional(),
  revisitAt: z.number().finite().nonnegative().max(8.64e15).optional(),
  checkedChoices: z.array(z.number().int().min(0).max(2)).max(3).optional(),
  mastered: z.boolean().optional(),
  stage: z.number().int().min(0).max(4).optional(),
  openedAt: z.number().finite().optional(),
}));

type Progress = z.infer<typeof progressSchema>;

export type LessonProgress = Progress[string];

export const emptyProgress: LessonProgress = { reflection: '' };

export function lessonMastered(lesson: PracticeLesson, progress?: LessonProgress) {
  return progress?.mastered === true || (!lesson.multiple && progress?.checkedOption === lesson.correct);
}

export function readProgress(): Progress {
  try {
    return progressSchema.parse(JSON.parse(localStorage.getItem(progressKey) ?? '{}'));
  } catch {
    return {};
  }
}
