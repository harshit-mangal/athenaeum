import Link from 'next/link';
import { BookOpen, Camera, MessageCircle, Package } from 'lucide-react';

export const metadata = {
  title: 'How it Works — Athenaeum',
};

const STEPS = [
  {
    icon: BookOpen,
    title: 'Browse & discover',
    description:
      'Search our collection of pre-loved books. Filter by category, price, condition, and location to find your perfect read.',
  },
  {
    icon: MessageCircle,
    title: 'Connect with sellers',
    description:
      'Found something you like? Message the seller directly to ask questions, negotiate, and arrange pickup or delivery.',
  },
  {
    icon: Camera,
    title: 'List your books',
    description:
      'Have books to sell? Snap a few photos, add details, and list them in minutes. Reach readers in your community.',
  },
  {
    icon: Package,
    title: 'Complete the sale',
    description:
      'Meet up locally or arrange shipping. Mark your listing as sold when done. Simple, sustainable, community-driven.',
  },
];

export default function HowItWorksPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-12 sm:py-20">
      <div className="text-center mb-16">
        <h1 className="font-serif text-4xl sm:text-5xl font-bold text-sage-800">
          How it works
        </h1>
        <p className="mt-4 text-lg text-sage-500 max-w-2xl mx-auto">
          Buying and selling secondhand books on Athenaeum is simple, safe, and sustainable.
        </p>
      </div>

      <div className="space-y-12">
        {STEPS.map((step, i) => (
          <div key={step.title} className="flex gap-6 items-start">
            <div className="flex-shrink-0 w-14 h-14 rounded-2xl bg-sage-100 flex items-center justify-center">
              <step.icon className="h-7 w-7 text-sage-600" />
            </div>
            <div>
              <span className="text-sm font-medium text-sage-400">Step {i + 1}</span>
              <h2 className="font-serif text-2xl font-bold text-sage-800 mt-1">
                {step.title}
              </h2>
              <p className="mt-2 text-sage-600 leading-relaxed">
                {step.description}
              </p>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-16 text-center">
        <Link href="/browse" className="btn-primary text-base px-8 py-3 mr-3">
          Start browsing
        </Link>
        <Link href="/sell" className="btn-secondary text-base px-8 py-3">
          Sell a book
        </Link>
      </div>
    </div>
  );
}
