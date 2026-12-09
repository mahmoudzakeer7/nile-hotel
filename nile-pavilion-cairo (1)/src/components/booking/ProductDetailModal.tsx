import { useEffect } from 'react';
import { X, Star, Check } from 'lucide-react';
import type { GuestReview, Product } from '../../shared/types';
import { LuxuryImage } from '../ui/LuxuryImage';

interface ProductDetailModalProps {
  product: Product | null;
  reviews: GuestReview[];
  onClose: () => void;
  onReserve: (product: Product) => void;
}

export function ProductDetailModal({
  product,
  reviews,
  onClose,
  onReserve,
}: ProductDetailModalProps) {
  useEffect(() => {
    if (!product) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [product, onClose]);

  if (!product) return null;

  const productReviews = reviews.filter((r) => r.productId === product.id);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={product.name}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#202321]/60 backdrop-blur-sm p-4 md:p-8"
    >
      <div className="bg-[#ffffff] text-[#202321] border border-[#e8e4dc] w-full max-w-4xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 z-10 bg-[#ffffff] border-b border-[#e8e4dc] px-6 py-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-[#a88d61] uppercase tracking-[0.12em]">
              {product.category}
            </p>
            <h2 className="font-display text-2xl md:text-3xl font-medium">{product.name}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close product details"
            className="p-2 border border-[#e8e4dc] hover:border-[#263d35] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12">
          <div className="md:col-span-6 aspect-[4/3] md:aspect-auto bg-[#e8e4dc]">
            <LuxuryImage
              src={product.image}
              alt={product.imageAlt}
              className="w-full h-full object-cover"
            />
          </div>

          <div className="md:col-span-6 p-6 md:p-8 space-y-6">
            <div className="space-y-2">
              <p className="text-xs text-[#6f716d]">{product.subtitle}</p>
              <p className="text-sm text-[#202321]/85 leading-relaxed">{product.description}</p>
            </div>

            <div className="space-y-2 pt-4 border-t border-[#e8e4dc]">
              <p className="text-xs font-semibold text-[#202321]">Included Privileges</p>
              <ul className="space-y-1.5 text-sm text-[#6f716d]">
                {product.highlights.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-[#263d35] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="pt-4 border-t border-[#e8e4dc] space-y-1 text-xs text-[#6f716d]">
              <p>
                <strong className="text-[#202321]">Occupancy:</strong> Up to {product.maxGuests}{' '}
                guests
              </p>
              <p>
                <strong className="text-[#202321]">Current Inventory:</strong>{' '}
                <span className="font-mono-tabular">
                  {product.availableInventory} of {product.totalInventory} available
                </span>
              </p>
              <p>
                <strong className="text-[#202321]">Policies:</strong> {product.policies}
              </p>
            </div>

            <div className="pt-4 border-t border-[#e8e4dc] flex items-center justify-between gap-4">
              <div>
                <span className="font-mono-tabular text-2xl font-medium text-[#202321]">
                  ${product.priceUsd}
                </span>
                <span className="text-xs text-[#6f716d]"> / {product.priceUnit}</span>
              </div>
              <button
                type="button"
                disabled={product.availableInventory === 0}
                onClick={() => {
                  onClose();
                  onReserve(product);
                }}
                className="px-6 py-3 bg-[#263d35] text-[#f7f5f0] text-xs font-semibold hover:bg-[#1c2f28] disabled:opacity-40 cursor-pointer"
              >
                {product.availableInventory > 0 ? 'Reserve Now' : 'Unavailable'}
              </button>
            </div>
          </div>
        </div>

        {/* Product-specific reviews */}
        <div className="p-6 md:p-8 bg-[#f7f5f0] border-t border-[#e8e4dc] space-y-4">
          <h3 className="font-display text-2xl font-medium">
            Guest Reviews ({productReviews.length})
          </h3>
          {productReviews.length === 0 ? (
            <p className="text-sm text-[#6f716d]">
              Be the first signed-in guest to share a review for {product.name}.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {productReviews.map((r) => (
                <div key={r.id} className="p-4 bg-[#ffffff] border border-[#e8e4dc] space-y-2">
                  <div className="flex items-center justify-between text-xs text-[#6f716d]">
                    <div className="flex items-center gap-0.5 text-[#a88d61]">
                      {Array.from({ length: r.rating }).map((_, idx) => (
                        <Star key={idx} className="w-3 h-3 fill-[#a88d61]" />
                      ))}
                    </div>
                    <span>{r.stayMonth}</span>
                  </div>
                  <p className="font-medium text-sm text-[#202321]">{r.title}</p>
                  <p className="text-xs text-[#6f716d] leading-relaxed">{r.comment}</p>
                  <p className="text-[11px] text-[#6f716d]">
                    {r.authorName} · {r.authorLocation}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
