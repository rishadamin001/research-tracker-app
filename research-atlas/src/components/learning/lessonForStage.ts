import type { Stage } from '@/lib/model';

// Practice supports the current stage. It never decides whether that stage is complete.
export const lessonForStage = {
  profile: 'research', topic: 'question', question: 'question', discover: 'search',
  screen: 'evaluate', extract: 'interpret', methods: 'methods', data: 'methods',
  writing: 'writing', publication: 'publish',
} as const satisfies Record<Stage, string>;
