'use client';

import { useState, FormEvent, ChangeEvent } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { ChevronLeft, ChevronRight, Upload, X } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { CATEGORIES, CONDITIONS } from '@/lib/constants';
import { BookCategory, BookCondition } from '@/lib/types';

interface FormData {
  title: string;
  author: string;
  isbn: string;
  category: BookCategory | '';
  condition: BookCondition | '';
  price: string;
  description: string;
}

const STEPS = ['Book details', 'Photos', 'Review & list'];

export default function SellBookForm() {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<FormData>({
    title: '',
    author: '',
    isbn: '',
    category: '',
    condition: '',
    price: '',
    description: '',
  });
  const [images, setImages] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  function updateForm(field: keyof FormData, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function handleImageChange(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    const remaining = 4 - images.length;
    const toAdd = files.slice(0, remaining);

    setImages((prev) => [...prev, ...toAdd]);
    toAdd.forEach((file) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        setPreviews((prev) => [...prev, ev.target?.result as string]);
      };
      reader.readAsDataURL(file);
    });
  }

  function removeImage(index: number) {
    setImages((prev) => prev.filter((_, i) => i !== index));
    setPreviews((prev) => prev.filter((_, i) => i !== index));
  }

  function validateStep(): boolean {
    if (step === 0) {
      if (!form.title || !form.author || !form.category || !form.condition || !form.price) {
        setError('Please fill in all required fields.');
        return false;
      }
      if (parseFloat(form.price) <= 0) {
        setError('Price must be greater than 0.');
        return false;
      }
    }
    setError('');
    return true;
  }

  function nextStep() {
    if (validateStep()) setStep((s) => s + 1);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!validateStep()) return;

    setLoading(true);
    setError('');

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.push('/auth/login');
        return;
      }

      const { data: book, error: bookError } = await supabase
        .from('books')
        .insert({
          seller_id: user.id,
          title: form.title,
          author: form.author,
          isbn: form.isbn || null,
          category: form.category,
          condition: form.condition,
          price: parseFloat(form.price),
          description: form.description || null,
        })
        .select('id')
        .single();

      if (bookError) throw bookError;

      for (let i = 0; i < images.length; i++) {
        const file = images[i];
        const ext = file.name.split('.').pop();
        const path = `${user.id}/${book.id}/${i}.${ext}`;

        const { error: uploadError } = await supabase.storage
          .from('book-images')
          .upload(path, file);

        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage
          .from('book-images')
          .getPublicUrl(path);

        await supabase.from('book_images').insert({
          book_id: book.id,
          image_url: publicUrl,
          sort_order: i,
        });
      }

      router.push(`/books/${book.id}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to list book');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        {STEPS.map((label, i) => (
          <div key={label} className="flex items-center flex-1">
            <div className={`flex items-center justify-center w-8 h-8 rounded-full text-sm font-medium ${
              i <= step ? 'bg-sage-600 text-white' : 'bg-sage-100 text-sage-400'
            }`}>
              {i + 1}
            </div>
            <span className={`ml-2 text-sm hidden sm:inline ${
              i <= step ? 'text-sage-700 font-medium' : 'text-sage-400'
            }`}>
              {label}
            </span>
            {i < STEPS.length - 1 && (
              <div className={`flex-1 h-0.5 mx-3 ${
                i < step ? 'bg-sage-600' : 'bg-sage-100'
              }`} />
            )}
          </div>
        ))}
      </div>

      <form onSubmit={handleSubmit}>
        {step === 0 && (
          <div className="card p-6 space-y-4">
            <h2 className="font-serif text-2xl font-bold text-sage-800">Book details</h2>
            <div>
              <label className="label">Title *</label>
              <input
                value={form.title}
                onChange={(e) => updateForm('title', e.target.value)}
                className="input-field"
                placeholder="Book title"
                required
              />
            </div>
            <div>
              <label className="label">Author *</label>
              <input
                value={form.author}
                onChange={(e) => updateForm('author', e.target.value)}
                className="input-field"
                placeholder="Author name"
                required
              />
            </div>
            <div>
              <label className="label">ISBN</label>
              <input
                value={form.isbn}
                onChange={(e) => updateForm('isbn', e.target.value)}
                className="input-field"
                placeholder="Optional"
              />
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="label">Category *</label>
                <select
                  value={form.category}
                  onChange={(e) => updateForm('category', e.target.value)}
                  className="input-field"
                  required
                >
                  <option value="">Select category</option>
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Condition *</label>
                <select
                  value={form.condition}
                  onChange={(e) => updateForm('condition', e.target.value)}
                  className="input-field"
                  required
                >
                  <option value="">Select condition</option>
                  {CONDITIONS.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="label">Price (USD) *</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={form.price}
                onChange={(e) => updateForm('price', e.target.value)}
                className="input-field"
                placeholder="0.00"
                required
              />
            </div>
            <div>
              <label className="label">Description</label>
              <textarea
                value={form.description}
                onChange={(e) => updateForm('description', e.target.value)}
                className="input-field min-h-[120px] resize-y"
                placeholder="Describe the book's condition, edition, etc."
              />
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="card p-6">
            <h2 className="font-serif text-2xl font-bold text-sage-800 mb-2">Photos</h2>
            <p className="text-sm text-sage-500 mb-6">Upload up to 4 photos of your book</p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {previews.map((preview, i) => (
                <div key={i} className="relative aspect-[3/4] rounded-xl overflow-hidden border border-sage-200">
                  <Image src={preview} alt="" fill className="object-cover" sizes="150px" />
                  <button
                    type="button"
                    onClick={() => removeImage(i)}
                    className="absolute top-1 right-1 bg-white/90 p-1 rounded-full shadow"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
              {images.length < 4 && (
                <label className="aspect-[3/4] rounded-xl border-2 border-dashed border-sage-300 flex flex-col items-center justify-center cursor-pointer hover:border-sage-400 hover:bg-sage-50 transition-colors">
                  <Upload className="h-6 w-6 text-sage-400 mb-1" />
                  <span className="text-xs text-sage-500">Add photo</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleImageChange}
                    className="hidden"
                  />
                </label>
              )}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="card p-6">
            <h2 className="font-serif text-2xl font-bold text-sage-800 mb-4">Review your listing</h2>
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between">
                <dt className="text-sage-500">Title</dt>
                <dd className="font-medium text-sage-800">{form.title}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-sage-500">Author</dt>
                <dd className="font-medium text-sage-800">{form.author}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-sage-500">Category</dt>
                <dd className="font-medium text-sage-800">{form.category}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-sage-500">Condition</dt>
                <dd className="font-medium text-sage-800">{form.condition}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-sage-500">Price</dt>
                <dd className="font-medium text-sage-800">${form.price}</dd>
              </div>
              {form.description && (
                <div>
                  <dt className="text-sage-500 mb-1">Description</dt>
                  <dd className="text-sage-700">{form.description}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-sage-500">Photos</dt>
                <dd className="font-medium text-sage-800">{images.length} uploaded</dd>
              </div>
            </dl>
          </div>
        )}

        {error && (
          <p className="text-red-600 text-sm bg-red-50 p-3 rounded-lg mt-4">{error}</p>
        )}

        <div className="flex justify-between mt-6">
          {step > 0 ? (
            <button type="button" onClick={() => setStep((s) => s - 1)} className="btn-ghost">
              <ChevronLeft className="h-4 w-4 mr-1" />
              Back
            </button>
          ) : (
            <div />
          )}
          {step < STEPS.length - 1 ? (
            <button type="button" onClick={nextStep} className="btn-primary">
              Next
              <ChevronRight className="h-4 w-4 ml-1" />
            </button>
          ) : (
            <button type="submit" disabled={loading} className="btn-primary">
              {loading ? 'Listing...' : 'List book'}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
