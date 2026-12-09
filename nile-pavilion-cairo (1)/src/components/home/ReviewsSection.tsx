import { useState } from 'react';
import { Star } from 'lucide-react';
import type { GuestReview, Product, UserProfile } from '../../shared/types';
import { api } from '../../lib/api';

interface ReviewsSectionProps {
  products: Product[];
  reviews: GuestReview[];
  user: UserProfile | null;
  onReviewCreated: (review: GuestReview) => void;
  onRequireAuth: () => void;
}

export function ReviewsSection({
  products,
  reviews,
  user,
  onReviewCreated,
  onRequireAuth,
}: ReviewsSectionProps) {
  const [selectedProductId, setSelectedProductId] = useState<string>('all');
  const [showForm, setShowForm] = useState(false);

  const [formProductId, setFormProductId] = useState<string>(products[0]?.id || 'royal-nile-suite');
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [location, setLocation] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const filteredReviews =
    selectedProductId === 'all'
      ? reviews
      : reviews.filter((r) => r.productId === selectedProductId);

  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
      : '5.0';

  const handleOpenReviewComposer = () => {
    if (!user) {
      onRequireAuth();
      return;
    }
    setShowForm((prev) => !prev);
    setError('');
    setSuccessMsg('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onRequireAuth();
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const res = await api.createReview({
        productId: formProductId,
        rating,
        title,
        comment,
        authorLocation: location,
      });
      onReviewCreated(res.review);
      setTitle('');
      setComment('');
      setLocation('');
      setShowForm(false);
      setSuccessMsg('Thank you. Your guest review has been published.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit review.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="reviews" className="py-16 md:py-24 bg-[#ffffff] border-b border-[#e8e4dc]">
      <div className="max-w-[1440px] mx-auto px-5 md:px-12 space-y-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-semibold tracking-[0.14em] uppercase text-[#a88d61]">
              Guest Impressions
            </p>
            <h2 className="font-display text-3xl md:text-4xl font-medium text-[#202321] text-balance">
              Verified Reviews Across Suites, Dining & Experiences
            </h2>
            <p className="text-sm text-[#6f716d]">
              Average score{' '}
              <span className="font-mono-tabular font-semibold text-[#202321]">{avgRating} / 5.0</span>{' '}
              across <span className="font-mono-tabular">{reviews.length}</span> guest impressions.
            </p>
          </div>

          <button
            type="button"
            onClick={handleOpenReviewComposer}
            className="px-5 py-2.5 bg-[#263d35] text-[#f7f5f0] text-xs font-semibold hover:bg-[#1c2f28] transition-colors cursor-pointer self-start md:self-auto whitespace-nowrap"
          >
            {user ? (showForm ? 'Close Review Form' : 'Write a Guest Review') : 'Sign In to Write a Review'}
          </button>
        </div>

        {successMsg && (
          <div className="p-4 bg-[#f7f5f0] border border-[#263d35] text-sm text-[#263d35]">
            {successMsg}
          </div>
        )}

        {/* Filter Bar */}
        <div className="flex flex-wrap items-center gap-2 border-b border-[#e8e4dc] pb-4">
          <button
            type="button"
            onClick={() => setSelectedProductId('all')}
            className={`px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              selectedProductId === 'all'
                ? 'bg-[#263d35] text-[#f7f5f0]'
                : 'bg-[#f7f5f0] text-[#6f716d] hover:text-[#202321]'
            }`}
          >
            All Impressions
          </button>
          {products.slice(0, 6).map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setSelectedProductId(p.id)}
              className={`px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                selectedProductId === p.id
                  ? 'bg-[#263d35] text-[#f7f5f0]'
                  : 'bg-[#f7f5f0] text-[#6f716d] hover:text-[#202321]'
              }`}
            >
              {p.name}
            </button>
          ))}
        </div>

        {/* Review Submission Drawer */}
        {showForm && user && (
          <form
            onSubmit={handleSubmit}
            className="p-6 md:p-8 bg-[#f7f5f0] border border-[#e8e4dc] space-y-5"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-2xl font-medium text-[#202321]">
                Share Your Experience as {user.fullName}
              </h3>
              <span className="text-xs text-[#6f716d]">{user.email}</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#6f716d] mb-1.5">
                  Suite, Dining or Experience
                </label>
                <select
                  value={formProductId}
                  onChange={(e) => setFormProductId(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm bg-[#ffffff] border border-[#e8e4dc] focus:outline-none focus:border-[#263d35]"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#6f716d] mb-1.5">
                  Rating (1–5)
                </label>
                <select
                  value={rating}
                  onChange={(e) => setRating(Number(e.target.value))}
                  className="w-full px-3 py-2.5 text-sm bg-[#ffffff] border border-[#e8e4dc] focus:outline-none focus:border-[#263d35]"
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>
                      {n} Stars
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#6f716d] mb-1.5">
                  City / Residence
                </label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. London, Cairo, Zurich"
                  className="w-full px-3 py-2.5 text-sm bg-[#ffffff] border border-[#e8e4dc] focus:outline-none focus:border-[#263d35]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#6f716d] mb-1.5">
                Review Headline
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Summarize your stay or evening"
                required
                minLength={3}
                className="w-full px-3 py-2.5 text-sm bg-[#ffffff] border border-[#e8e4dc] focus:outline-none focus:border-[#263d35]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#6f716d] mb-1.5">
                Detailed Impressions
              </label>
              <textarea
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Describe the atmosphere, service, or suite details..."
                required
                minLength={10}
                className="w-full px-3 py-2.5 text-sm bg-[#ffffff] border border-[#e8e4dc] focus:outline-none focus:border-[#263d35]"
              />
            </div>

            {error && <p className="text-xs text-[#dc2626]">{error}</p>}

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 py-2 border border-[#e8e4dc] bg-[#ffffff] text-xs font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 bg-[#263d35] text-[#f7f5f0] text-xs font-semibold hover:bg-[#1c2f28] disabled:opacity-50 cursor-pointer"
              >
                {submitting ? 'Publishing...' : 'Publish Review'}
              </button>
            </div>
          </form>
        )}

        {/* Reviews Grid */}
        {filteredReviews.length === 0 ? (
          <div className="p-8 border border-[#e8e4dc] bg-[#f7f5f0]/40 text-sm text-[#6f716d]">
            No guest reviews have been posted for this selection yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredReviews.map((review) => (
              <article
                key={review.id}
                className="p-6 md:p-8 border border-[#e8e4dc] bg-[#f7f5f0]/45 flex flex-col justify-between space-y-5"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-1 text-[#a88d61]" aria-label={`${review.rating} out of 5 stars`}>
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`w-3.5 h-3.5 ${
                            i < review.rating ? 'fill-[#a88d61]' : 'text-[#d6d0c4]'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-xs text-[#6f716d]">
                      {review.productName}
                    </span>
                  </div>

                  <h3 className="font-display text-2xl font-medium text-[#202321]">
                    “{review.title}”
                  </h3>
                  <p className="text-sm text-[#202321]/80 leading-relaxed">{review.comment}</p>
                </div>

                <div className="pt-4 border-t border-[#e8e4dc] flex flex-wrap items-center justify-between gap-2 text-xs text-[#6f716d]">
                  <span>
                    <strong className="font-medium text-[#202321]">{review.authorName}</strong>
                    {' · '}
                    {review.authorLocation}
                  </span>
                  <span>
                    {review.verifiedStay ? 'Verified Stay' : 'Guest Impression'} · {review.stayMonth}
                  </span>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
