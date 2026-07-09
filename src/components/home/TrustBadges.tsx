import { TRUST_BADGES } from '@/lib/constants';

export default function TrustBadges() {
  return (
    <section className="bg-white border-y border-sage-100">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
          {TRUST_BADGES.map((badge) => (
            <div key={badge.title} className="text-center">
              <span className="text-3xl mb-3 block" role="img" aria-hidden="true">
                {badge.icon}
              </span>
              <h3 className="font-medium text-sage-800 mb-1">{badge.title}</h3>
              <p className="text-sm text-sage-500 leading-relaxed">
                {badge.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
