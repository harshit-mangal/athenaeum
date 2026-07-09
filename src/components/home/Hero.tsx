import Link from 'next/link';
import Image from 'next/image';
import { HERO_BOOKS_IMAGE } from '@/lib/constants';

export default function Hero() {
  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-cream to-background">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <div>
            <p className="text-sage-600 font-medium mb-3 tracking-wide uppercase text-sm">
              Secondhand book marketplace
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-bold text-sage-800 leading-tight text-balance">
              Every book deserves a second chapter
            </h1>
            <p className="mt-5 text-lg text-sage-600 max-w-lg leading-relaxed">
              Discover pre-loved books from readers in your community. Buy, sell, and share stories sustainably.
            </p>
            <div className="mt-8 flex flex-col sm:flex-row gap-3">
              <Link href="/browse" className="btn-primary text-base px-8 py-3">
                Browse books
              </Link>
              <Link href="/sell" className="btn-secondary text-base px-8 py-3">
                Sell a book
              </Link>
            </div>
          </div>

          <div className="relative">
            <div className="relative aspect-[4/5] max-w-md mx-auto">
              <Image
                src={HERO_BOOKS_IMAGE}
                alt="Stack of vintage books"
                fill
                className="object-cover rounded-2xl shadow-xl"
                priority
                sizes="(max-width: 1024px) 100vw, 50vw"
              />
            </div>
            <div className="absolute -bottom-4 -left-4 sm:-left-8 card p-5 max-w-xs shadow-lg">
              <blockquote className="font-serif text-sage-800 italic text-lg leading-snug">
                &ldquo;A room without books is like a body without a soul.&rdquo;
              </blockquote>
              <cite className="block mt-2 text-sm text-sage-500 not-italic">
                — Cicero
              </cite>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
