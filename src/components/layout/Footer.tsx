import Link from 'next/link';

export default function Footer() {
  return (
    <footer className="mt-auto">
      <div className="bg-sage-700 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 text-center">
          <h2 className="font-serif text-3xl sm:text-4xl font-bold mb-3">
            Ready to find your next read?
          </h2>
          <p className="text-sage-200 mb-6 max-w-lg mx-auto">
            Join thousands of book lovers buying and selling pre-loved books on Athenaeum.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link href="/browse" className="btn-primary bg-white text-sage-700 hover:bg-sage-50">
              Browse books
            </Link>
            <Link href="/sell" className="btn-secondary border-white text-white hover:bg-white/10">
              Sell a book
            </Link>
          </div>
        </div>
      </div>

      <div className="bg-sage-800 text-sage-300">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
            <div>
              <span className="font-serif text-xl font-bold text-white">Athenaeum</span>
              <p className="text-sm mt-1">A secondhand book marketplace</p>
            </div>
            <div className="flex gap-6 text-sm">
              <Link href="/browse" className="hover:text-white transition-colors">Browse</Link>
              <Link href="/how-it-works" className="hover:text-white transition-colors">How it works</Link>
              <Link href="/sell" className="hover:text-white transition-colors">Sell</Link>
            </div>
          </div>
          <div className="mt-6 pt-6 border-t border-sage-700 text-center text-sm">
            &copy; {new Date().getFullYear()} Athenaeum. All rights reserved.
          </div>
        </div>
      </div>
    </footer>
  );
}
