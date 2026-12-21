import { Plus } from 'lucide-react';
import type { Product } from '../types';
import { formatNaira } from '../utils/format';
import { SafeImage } from './SafeImage';

interface ProductCardProps {
  product: Product;
  onSelect: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
}

export function ProductCard({ product, onSelect, onQuickAdd }: ProductCardProps) {
  const outOfStock = !product.isAvailable || product.stock <= 0;

  return (
    <article className="group flex flex-col bg-white border border-slate-200 rounded-lg overflow-hidden transition-all duration-150 hover:-translate-y-0.5 hover:border-slate-300">
      <button
        type="button"
        onClick={() => onSelect(product)}
        className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2"
        aria-label={`View details for ${product.name}`}
      >
        <SafeImage
          src={product.imageUrl}
          alt={product.name}
          fallbackLabel={product.name}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        {outOfStock && (
          <div className="absolute inset-0 bg-white/75 flex items-center justify-center">
            <span className="px-3 py-1 text-xs font-semibold text-slate-900 bg-white border border-slate-200 rounded-md">
              Out of stock
            </span>
          </div>
        )}
      </button>

      <div className="p-4 flex flex-col flex-1">
        <div className="flex items-center gap-1.5 text-xs text-slate-500 min-w-0">
          <span className="truncate">{product.storeName}</span>
          <span aria-hidden="true">·</span>
          <span className="shrink-0">{product.category}</span>
        </div>

        <button
          type="button"
          onClick={() => onSelect(product)}
          className="mt-1.5 text-left text-[15px] font-semibold text-slate-900 leading-snug line-clamp-2 hover:text-emerald-700 transition-colors cursor-pointer"
        >
          {product.name}
        </button>

        <div className="mt-auto pt-4 flex items-end justify-between gap-3">
          <div>
            <p className="font-mono text-[15px] font-semibold text-slate-900 tabular-nums">
              {formatNaira(product.price)}
            </p>
            <p className="text-xs text-slate-500 tabular-nums">
              {outOfStock ? 'Unavailable' : `${product.stock} in stock`}
            </p>
          </div>

          <button
            type="button"
            disabled={outOfStock}
            onClick={(e) => {
              e.stopPropagation();
              onQuickAdd(product);
            }}
            className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-500 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            aria-label={`Add ${product.name} to cart`}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add</span>
          </button>
        </div>
      </div>
    </article>
  );
}
