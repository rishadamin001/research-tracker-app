import { BookOpen, Compass, Lightbulb, LibraryBig, Map, Search, Send } from 'lucide-react';

export const tourSteps = [
  { target: 'overview', title: 'Your starting point', icon: Compass, text: 'Home gives you starting points and helps you resume work in progress.' },
  { target: 'home-paths', fallbackTarget: 'overview', title: 'Choose how to start', icon: Lightbulb, text: 'On Home, start guided research if you’re new, or shape an interest in Idea Lab.' },
  { target: 'paper-search', title: 'Discover papers', icon: Search, text: 'Search scholarly databases by topic, then compare papers and save promising ones.' },
  { target: 'library', title: 'Keep your sources', icon: LibraryBig, text: 'Library brings together the papers you have saved across your projects.' },
  { target: 'roadmap', title: 'Do the research', icon: Map, text: 'My Research connects your question, screening decisions, evidence, notebook and writing.' },
  { target: 'guide', title: 'Learn by doing', icon: BookOpen, text: 'Use worked examples and apply the skill to your project.' },
  { target: 'publish-hub', title: 'Explore where to publish', icon: Send, text: 'Compare journals and conferences. Check the organizer, scope and fees before submitting.' },
] as const;
