import Link from 'next/link';
import { CATEGORIES, CATEGORY_ICONS } from '@/lib/constants';

export default function CategoryGrid() {
  return (
    <section className="py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-10">
          <h2 className="font-serif text-3xl sm:text-4xl font-bold text-sage-800">
            Browse by category
          </h2>
          <p className="mt-3 text-sage-500">
            Find your next favorite read across every genre
          </p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {CATEGORIES.map((category) => (
            <Link
              key={category}
              href={`/browse?category=${encodeURIComponent(category)}`}
              className="card p-5 text-center hover:shadow-md hover:border-sage-300 transition-all group"
            >
              <span className="text-3xl mb-2 block group-hover:scale-110 transition-transform" role="img" aria-hidden="true">
                {CATEGORY_ICONS[category]}
              </span>
              <span className="text-sm font-medium text-sage-700 group-hover:text-sage-800">
                {category}
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
