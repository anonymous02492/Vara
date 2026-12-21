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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
    >
      <div
        className="relative w-full max-w-3xl bg-white border border-slate-200 rounded-xl overflow-hidden grid grid-cols-1 md:grid-cols-2 animate-vara-fade max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-3 right-3 z-10 inline-flex items-center justify-center w-9 h-9 bg-white/90 border border-slate-200 text-slate-700 rounded-lg hover:bg-white hover:text-slate-900 transition-colors cursor-pointer"
          aria-label="Close product modal"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="bg-slate-100 aspect-[4/3] md:aspect-auto md:min-h-[380px]">
          <SafeImage
            src={product.imageUrl}
            alt={product.name}
            fallbackLabel={product.name}
            className="w-full h-full object-cover"
          />
        </div>

        <div className="p-6 sm:p-8 flex flex-col">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span>{product.category}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {outOfStock ? 'Out of stock' : `${product.stock} available`}
            </span>
          </div>

          <h2
            id="product-modal-title"
            className="mt-2 text-2xl font-semibold text-slate-900 leading-tight"
          >
            {product.name}
          </h2>

          <p className="mt-3 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {formatNaira(product.price)}
          </p>

          <Link
            to={`/store/${product.storeId}`}
            onClick={onClose}
            className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 hover:text-emerald-800 hover:underline w-fit"
          >
            <Store className="w-4 h-4" />
            <span>Sold by {product.storeName}</span>
          </Link>

          <p className="mt-5 text-sm text-slate-600 leading-relaxed flex-1">
            {product.description}
          </p>

          <div className="mt-8 pt-6 border-t border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-700">Quantity</span>
              <div className="inline-flex items-center border border-slate-200 rounded-lg">
                <button
                  type="button"
                  disabled={outOfStock || quantity <= 1}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="p-2.5 text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                  aria-label="Decrease quantity"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-10 text-center font-mono text-sm font-medium text-slate-900 tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  disabled={outOfStock || quantity >= maxQty}
                  onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                  className="p-2.5 text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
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
              className="w-full py-3 px-5 text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-500 disabled:cursor-not-allowed transition-colors cursor-pointer"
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
