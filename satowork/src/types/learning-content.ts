/** Reusable catalog types. Empty optional fields stay absent until real catalog data exists. */
export type LearningLevel = 'beginner' | 'intermediate' | 'advanced';

export type LearningLesson = {
  id: string;
  title: string;
  order: number;
  videoSource?: { provider: 'youtube' | 'hosted'; idOrUrl: string };
  durationSeconds?: number;
  transcript?: string;
};

export type LearningModule = {
  id: string;
  title: string;
  order: number;
  lessons: LearningLesson[];
};

export type LearningCourse = {
  id: string;
  title: string;
  description: string;
  categoryId: string;
  level?: LearningLevel;
  thumbnail?: number;
  modules: LearningModule[];
  publishedAt?: string;
  isDemo?: boolean;
};

export type LearningCategory = { id: string; label: string; description: string };
