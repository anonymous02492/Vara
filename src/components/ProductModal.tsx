import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Minus, Plus, Store, X } from 'lucide-react';
import type { Product } from '../types';
import { formatNaira } from '../utils/format';
import { SafeImage } from './SafeImage';

interface ProductModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (product: Product, quantity: number) => void;
}

export function ProductModal({ product, onClose, onAddToCart }: ProductModalProps) {
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    setQuantity(1);
  }, [product?.id]);

  useEffect(() => {
    if (!product) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [product, onClose]);

  if (!product) return null;

  const outOfStock = !product.isAvailable || product.stock <= 0;
  const maxQty = Math.max(1, product.stock);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0D0D0D]/60 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
    >
      <div
        className="relative w-full max-w-3xl bg-[#F7F5F0] border-[1.5px] border-[#0D0D0D] shadow-[6px_6px_0px_#0D0D0D] rounded-xl overflow-hidden grid grid-cols-1 md:grid-cols-2 animate-vara-fade max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-3 right-3 z-10 inline-flex items-center justify-center w-9 h-9 bg-white border-[1.5px] border-[#0D0D0D] text-[#0D0D0D] rounded-lg hover:bg-[#C8FF00] transition-colors cursor-pointer"
          aria-label="Close product modal"
        >
          <X className="w-4 h-4 stroke-[2.5]" />
        </button>

        <div className="bg-[#EAE6DC] border-b-[1.5px] md:border-b-0 md:border-r-[1.5px] border-[#0D0D0D] aspect-[4/3] md:aspect-auto md:min-h-[380px]">
          <SafeImage
            src={product.imageUrl}
            alt={product.name}
            fallbackLabel={product.name}
            className="w-full h-full object-cover"
          />
        </div>

        <div className="p-6 sm:p-8 flex flex-col bg-white">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#525252]">
            <span className="text-[#0D0D0D]">
              {product.category === 'Cosmetics' ? 'Skincare & Cosmetics' : product.category}
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {outOfStock ? 'Out of stock' : `${product.stock} available`}
            </span>
          </div>

          <h2
            id="product-modal-title"
            className="mt-2 text-2xl font-extrabold text-[#0D0D0D] leading-tight tracking-tight"
          >
            {product.name}
          </h2>

          <p className="mt-3 text-2xl font-extrabold text-[#0D0D0D] tabular-nums tracking-tight">
            {formatNaira(product.price)}
          </p>

          <Link
            to={`/store/${product.storeId}`}
            onClick={onClose}
            className="mt-3 inline-flex items-center gap-1.5 text-sm font-bold text-[#0D0D0D] bg-[#C8FF00] px-2.5 py-1 border-[1.5px] border-[#0D0D0D] rounded-md hover:bg-[#B9EE00] w-fit"
          >
            <Store className="w-4 h-4" />
            <span>{product.storeName}</span>
          </Link>

          <p className="mt-5 text-sm text-[#3F3F46] leading-relaxed flex-1">
            {product.description}
          </p>

          <div className="mt-8 pt-6 border-t-[1.5px] border-[#0D0D0D]/15 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-[#0D0D0D]">Quantity</span>
              <div className="inline-flex items-center border-[1.5px] border-[#0D0D0D] rounded-lg overflow-hidden bg-white">
                <button
                  type="button"
                  disabled={outOfStock || quantity <= 1}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="p-2.5 text-[#0D0D0D] hover:bg-[#F7F5F0] disabled:opacity-40 cursor-pointer"
                  aria-label="Decrease quantity"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-10 text-center text-sm font-bold text-[#0D0D0D] tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  disabled={outOfStock || quantity >= maxQty}
                  onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                  className="p-2.5 text-[#0D0D0D] hover:bg-[#F7F5F0] disabled:opacity-40 cursor-pointer"
                  aria-label="Increase quantity"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            <button
              type="button"
              disabled={outOfStock}
              onClick={() => {
                onAddToCart(product, quantity);
                onClose();
              }}
              className="vara-btn-accent w-full py-3 px-5 text-sm font-extrabold rounded-lg disabled:bg-[#E5E2DA] disabled:border-[#A3A3A3] disabled:text-[#737373] disabled:shadow-none disabled:cursor-not-allowed cursor-pointer tabular-nums"
            >
              {outOfStock
                ? 'Currently Unavailable'
                : `Add to Cart · ${formatNaira(product.price * quantity)}`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
