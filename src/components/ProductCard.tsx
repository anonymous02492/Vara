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
    <article className="vara-card group flex flex-col rounded-xl overflow-hidden">
      <button
        type="button"
        onClick={() => onSelect(product)}
        className="relative aspect-[4/3] w-full overflow-hidden bg-[#EAE6DC] border-b-[1.5px] border-[#0D0D0D] text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2"
        aria-label={`View details for ${product.name}`}
      >
        <SafeImage
          src={product.imageUrl}
          alt={product.name}
          fallbackLabel={product.name}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
        />
        {outOfStock && (
          <div className="absolute inset-0 bg-[#F7F5F0]/80 flex items-center justify-center">
            <span className="px-3 py-1 text-xs font-bold text-[#0D0D0D] bg-white border-[1.5px] border-[#0D0D0D] rounded-md">
              Out of stock
            </span>
          </div>
        )}
      </button>

      <div className="p-4 flex flex-col flex-1 bg-white">
        <div className="flex items-center gap-1.5 text-xs font-medium text-[#525252] min-w-0">
          <span className="truncate">{product.storeName}</span>
          <span aria-hidden="true">·</span>
          <span className="shrink-0 font-semibold text-[#0D0D0D]">
            {product.category === 'Cosmetics' ? 'Skincare' : product.category}
          </span>
        </div>

        <button
          type="button"
          onClick={() => onSelect(product)}
          className="mt-1.5 text-left text-[15px] font-bold text-[#0D0D0D] leading-snug line-clamp-2 hover:underline decoration-2 underline-offset-2 cursor-pointer"
        >
          {product.name}
        </button>

        <div className="mt-auto pt-4 flex items-end justify-between gap-3">
          <div>
            <p className="text-[17px] font-extrabold text-[#0D0D0D] tabular-nums tracking-tight">
              {formatNaira(product.price)}
            </p>
            <p className="text-xs font-medium text-[#525252] tabular-nums">
              {outOfStock ? 'Unavailable' : `${product.stock} left`}
            </p>
          </div>

          <button
            type="button"
            disabled={outOfStock}
            onClick={(e) => {
              e.stopPropagation();
              onQuickAdd(product);
            }}
            className="vara-btn-ink inline-flex items-center gap-1 px-3 py-2 text-xs font-bold rounded-lg disabled:bg-[#E5E2DA] disabled:border-[#A3A3A3] disabled:text-[#737373] disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer"
            aria-label={`Add ${product.name} to cart`}
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Add</span>
          </button>
        </div>
      </div>
    </article>
  );
}
