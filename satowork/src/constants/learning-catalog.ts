import type { LearningCategory, LearningCourse } from '@/types/learning-content';

export const learningCategories: LearningCategory[] = [
  { id: 'ai', label: 'Artificial Intelligence', description: 'AI concepts, tools, and applications.' },
  { id: 'machine-learning', label: 'Machine Learning', description: 'Models, data, and machine learning methods.' },
  { id: 'generative-ai', label: 'Generative AI', description: 'Generative models and creative AI systems.' },
  { id: 'prompt-engineering', label: 'Prompt Engineering', description: 'Techniques for working with language models.' },
  { id: 'ai-agents', label: 'AI Agents', description: 'Agent systems, tools, and workflows.' },
  { id: 'ai-automation', label: 'AI Automation', description: 'Automating tasks with AI-enabled systems.' },
  { id: 'python', label: 'Python Programming', description: 'Python fundamentals and software projects.' },
  { id: 'web-development', label: 'Web Development', description: 'Web technologies, frontend, and backend.' },
  { id: 'mobile-development', label: 'Mobile App Development', description: 'Building applications for mobile devices.' },
  { id: 'software-engineering', label: 'Software Engineering', description: 'Tools and practices for building software.' },
  { id: 'cybersecurity', label: 'Cybersecurity', description: 'Security principles and defensive practice.' },
  { id: 'data-science', label: 'Data Science', description: 'Data analysis, visualization, and insight.' },
  { id: 'cloud-computing', label: 'Cloud Computing', description: 'Cloud platforms, services, and architecture.' },
  { id: 'devops', label: 'DevOps', description: 'Delivery pipelines, operations, and reliability.' },
  { id: 'ui-ux', label: 'UI/UX Design', description: 'Interface design and user experience.' },
  { id: 'no-code', label: 'No-Code Development', description: 'Creating digital products with visual tools.' },
  { id: 'tech-careers', label: 'Technology Careers', description: 'Explore roles and career skills in technology.' },
];

// These are the existing locally bundled artwork cards. They are explicitly demo records,
// have no invented course metadata, and are not assigned an unverified subject or level.
export const demoCourses: LearningCourse[] = [
  { id: 'demo-tech-1', title: 'TechShelf artwork sample 1', description: 'Demonstration card using bundled artwork; lesson details are not available.', categoryId: 'uncategorized', thumbnail: require('../../assets/images/dashboard/tech-thumb-ai.png'), modules: [], isDemo: true },
  { id: 'demo-tech-2', title: 'TechShelf artwork sample 2', description: 'Demonstration card using bundled artwork; lesson details are not available.', categoryId: 'uncategorized', thumbnail: require('../../assets/images/dashboard/tech-thumb-future.png'), modules: [], isDemo: true },
  { id: 'demo-tech-3', title: 'TechShelf artwork sample 3', description: 'Demonstration card using bundled artwork; lesson details are not available.', categoryId: 'uncategorized', thumbnail: require('../../assets/images/dashboard/tech-thumb-machine.png'), modules: [], isDemo: true },
  { id: 'demo-future-1', title: 'TechShelf artwork sample 4', description: 'Demonstration card using bundled artwork; lesson details are not available.', categoryId: 'uncategorized', thumbnail: require('../../assets/images/dashboard/future-thumb-world.png'), modules: [], isDemo: true },
  { id: 'demo-future-2', title: 'TechShelf artwork sample 5', description: 'Demonstration card using bundled artwork; lesson details are not available.', categoryId: 'uncategorized', thumbnail: require('../../assets/images/dashboard/future-thumb-people.png'), modules: [], isDemo: true },
  { id: 'demo-future-3', title: 'TechShelf artwork sample 6', description: 'Demonstration card using bundled artwork; lesson details are not available.', categoryId: 'uncategorized', thumbnail: require('../../assets/images/dashboard/future-thumb-forward.png'), modules: [], isDemo: true },
];
