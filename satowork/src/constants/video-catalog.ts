import type { LearningCategory } from '@/types/learning-content';

export const DEMO_PLAYBACK_SOURCE =
  'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4';

export type TechShelfVideo = {
  id: string;
  title: string;
  description: string;
  categoryId: string;
  thumbnail: number;
  creator?: string;
  sourceAttribution?: string;
  durationSeconds?: number;
  videoSource?: string;
  isDemo: boolean;
};

/** Existing Explore IDs remain stable so saved-video records keep working. */
export const techShelfVideoCatalog: TechShelfVideo[] = [
  {
    id: 'demo-llm',
    title: 'Understanding Large Language Models',
    description:
      'Illustrative Explore content. The available playback is an MDN flower sample under CC0, not a lesson recording; a published course is not connected yet.',
    categoryId: 'ai',
    thumbnail: require('../../assets/images/dashboard/tech-thumb-ai.png'),
    creator: 'TechShelf Learning · Demo',
    sourceAttribution: 'MDN interactive-examples · CC0 sample clip',
    videoSource: DEMO_PLAYBACK_SOURCE,
    isDemo: true,
  },
  {
    id: 'demo-python-ai',
    title: 'Python for AI: Getting Started',
    description: 'Sample learning content about using Python in AI projects.',
    categoryId: 'python',
    thumbnail: require('../../assets/images/dashboard/future-thumb-world.png'),
    creator: 'TechShelf Learning · Demo',
    isDemo: true,
  },
  {
    id: 'demo-ai-apps',
    title: 'Building AI Apps with Python',
    description: 'Sample learning content about application development in Python.',
    categoryId: 'python',
    thumbnail: require('../../assets/images/dashboard/future-thumb-people.png'),
    creator: 'TechShelf Learning · Demo',
    isDemo: true,
  },
  {
    id: 'demo-transformers',
    title: 'Transformer Architecture Explained',
    description: 'Sample learning content about transformer models.',
    categoryId: 'machine-learning',
    thumbnail: require('../../assets/images/dashboard/tech-thumb-future.png'),
    creator: 'TechShelf Learning · Demo',
    isDemo: true,
  },
  {
    id: 'demo-web',
    title: 'Web Development Foundations',
    description: 'Sample learning content for web technology topics.',
    categoryId: 'web-development',
    thumbnail: require('../../assets/images/dashboard/tech-thumb-machine.png'),
    creator: 'TechShelf Learning · Demo',
    isDemo: true,
  },
];

export function categoryForVideo(
  video: Pick<TechShelfVideo, 'categoryId'>,
  categories: LearningCategory[],
) {
  return categories.find((category) => category.id === video.categoryId);
}
