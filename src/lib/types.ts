export type BookCondition = 'New' | 'Like New' | 'Good' | 'Fair';
export type BookStatus = 'available' | 'sold';
export type BookCategory =
  | 'Fiction'
  | 'Non-fiction'
  | 'Self-help'
  | 'Children'
  | 'Academic'
  | 'Poetry';

export interface User {
  id: string;
  name: string;
  email: string;
  avatar_url: string | null;
  location: string | null;
  bio: string | null;
  rating: number;
  rating_count: number;
  created_at: string;
}

export interface Book {
  id: string;
  seller_id: string;
  title: string;
  author: string;
  isbn: string | null;
  category: BookCategory;
  condition: BookCondition;
  price: number;
  description: string | null;
  status: BookStatus;
  created_at: string;
  seller?: User;
  book_images?: BookImage[];
}

export interface BookImage {
  id: string;
  book_id: string;
  image_url: string;
  sort_order: number;
}

export interface Wishlist {
  id: string;
  user_id: string;
  book_id: string;
  created_at: string;
  book?: Book;
}

export interface Conversation {
  id: string;
  book_id: string;
  buyer_id: string;
  seller_id: string;
  created_at: string;
  book?: Book;
  buyer?: User;
  seller?: User;
  messages?: Message[];
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  created_at: string;
  sender?: User;
}

export interface BookFilters {
  search?: string;
  category?: BookCategory | '';
  condition?: BookCondition | '';
  minPrice?: number;
  maxPrice?: number;
  location?: string;
  sort?: 'newest' | 'price_asc' | 'price_desc';
}
