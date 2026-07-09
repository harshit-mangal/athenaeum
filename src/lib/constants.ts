import { BookCategory, BookCondition } from './types';

export const CATEGORIES: BookCategory[] = [
  'Fiction',
  'Non-fiction',
  'Self-help',
  'Children',
  'Academic',
  'Poetry',
];

export const CONDITIONS: BookCondition[] = [
  'New',
  'Like New',
  'Good',
  'Fair',
];

export const CATEGORY_ICONS: Record<BookCategory, string> = {
  Fiction: '📖',
  'Non-fiction': '📚',
  'Self-help': '🌱',
  Children: '🧸',
  Academic: '🎓',
  Poetry: '✍️',
};

export const TRUST_BADGES = [
  {
    icon: '🌿',
    title: 'Sustainable',
    description: 'Give books a second life and reduce waste',
  },
  {
    icon: '🤝',
    title: 'Community-driven',
    description: 'Connect with fellow book lovers near you',
  },
  {
    icon: '🔒',
    title: 'Safe & secure',
    description: 'Verified users and secure messaging',
  },
  {
    icon: '✨',
    title: 'Easy & convenient',
    description: 'List, browse, and buy in minutes',
  },
];

export const PLACEHOLDER_BOOK_IMAGE =
  'https://images.unsplash.com/photo-1512820790803-83ca734da794?w=400&h=600&fit=crop';

export const HERO_BOOKS_IMAGE =
  'https://images.unsplash.com/photo-1495446815901-a7297e633e8d?w=600&h=800&fit=crop';
