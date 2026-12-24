import { Check, Plus } from 'lucide-react';
import type { Product } from '../types';
import { formatNaira } from '../utils/format';
import { SafeImage } from './SafeImage';
import { VerifiedStoreBadge } from './VerifiedStoreBadge';

interface ProductCardProps {
  product: Product;
  onSelect: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
  selectionMode?: boolean;
  isSelected?: boolean;
  onToggleSelect?: (product: Product) => void;
  showSeedBadge?: boolean;
  isStoreVerified?: boolean;
}

export function ProductCard({
  product,
  onSelect,
  onQuickAdd,
  selectionMode = false,
  isSelected = false,
  onToggleSelect,
  showSeedBadge = false,
  isStoreVerified = false,
}: ProductCardProps) {
  const outOfStock = !product.isAvailable || product.stock <= 0;

  const handlePrimaryAction = () => {
    if (selectionMode && !outOfStock && onToggleSelect) {
      onToggleSelect(product);
      return;
    }
    onSelect(product);
  };

  return (
    <article
      onClick={selectionMode && !outOfStock && onToggleSelect ? handlePrimaryAction : undefined}
      className={`group flex flex-col rounded-xl overflow-hidden transition-all duration-150 ease-out active:scale-[0.98] ${
        selectionMode && !outOfStock ? 'cursor-pointer' : ''
      } ${
        isSelected
          ? 'border-[1.5px] border-emerald-500 ring-2 ring-emerald-500 bg-emerald-500/10 scale-[1.01] shadow-md shadow-emerald-500/15'
          : 'bg-white border-[1.5px] border-[#0D0D0D]/25 hover:border-[#0D0D0D] shadow-none'
      }`}
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#EAE6DC] border-b-[1.5px] border-[#0D0D0D]/15">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            handlePrimaryAction();
          }}
          className="w-full h-full block text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#0D0D0D]"
          aria-label={
            selectionMode && !outOfStock
              ? `${isSelected ? 'Deselect' : 'Select'} ${product.name}`
              : `View details for ${product.name}`
          }
          aria-pressed={selectionMode ? isSelected : undefined}
        >
          <SafeImage
            src={product.imageUrl}
            alt={product.name}
            fallbackLabel={product.name}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
          />
          {isSelected && (
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-emerald-500/10 pointer-events-none"
            />
          )}
        </button>

        {/* Always-visible touch-friendly 44x44px selection control (no hover-only controls) */}
        {!outOfStock && onToggleSelect && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleSelect(product);
            }}
            aria-label={`${isSelected ? 'Deselect' : 'Select'} ${product.name}`}
            aria-pressed={isSelected}
            className="absolute top-0.5 left-0.5 w-11 h-11 flex items-center justify-center rounded-xl active:scale-90 transition-transform cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-emerald-600"
          >
            <span
              className={`w-7 h-7 rounded-full flex items-center justify-center transition-all duration-150 ease-out shadow-sm ${
                isSelected
                  ? 'bg-emerald-500 text-white border-[1.5px] border-emerald-700 animate-vara-pop'
                  : 'bg-white/95 text-transparent border-[1.5px] border-[#0D0D0D]/55 hover:border-emerald-500'
              }`}
            >
              <Check className="w-4 h-4 stroke-[3]" />
            </span>
          </button>
        )}

        {showSeedBadge && (product.isSeed === true || product.tag === 'seed') && (
          <span
            className="absolute top-2.5 right-2.5 px-2 py-0.5 text-[10px] font-extrabold tracking-wide uppercase bg-[#0D0D0D]/85 text-[#C8FF00] border border-[#C8FF00]/60 rounded pointer-events-none"
            title="Seeded example product"
          >
            SEED
          </span>
        )}

        {outOfStock && (
          <div className="absolute inset-0 bg-[#F7F5F0]/80 flex items-center justify-center pointer-events-none">
            <span className="px-3 py-1 text-xs font-bold text-[#0D0D0D] bg-white border-[1.5px] border-[#0D0D0D] rounded-md">
              Out of stock
            </span>
          </div>
        )}
      </div>

      <div
        className={`p-4 flex flex-col flex-1 transition-colors duration-150 ${
          isSelected ? 'bg-emerald-500/5' : 'bg-white'
        }`}
      >
        <div className="flex items-center gap-1.5 text-xs font-medium text-[#525252] min-w-0 flex-wrap">
          <span className="truncate font-semibold text-[#3F3F46]">{product.storeName}</span>
          {isStoreVerified && <VerifiedStoreBadge compact />}
          <span aria-hidden="true">·</span>
          <span className="shrink-0 font-semibold text-[#0D0D0D]">
            {product.category === 'Cosmetics' ? 'Skincare' : product.category}
          </span>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            handlePrimaryAction();
          }}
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

          {selectionMode ? (
            <button
              type="button"
              disabled={outOfStock}
              onClick={(e) => {
                e.stopPropagation();
                onToggleSelect?.(product);
              }}
              className={`min-h-[40px] inline-flex items-center gap-1 px-3 py-2 text-xs font-bold rounded-lg border-[1.5px] transition-all duration-150 active:scale-95 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                isSelected
                  ? 'bg-emerald-600 text-white border-emerald-700'
                  : 'bg-white text-[#0D0D0D] border-[#0D0D0D]/40 hover:border-emerald-500'
              }`}
            >
              {isSelected ? (
                <>
                  <Check className="w-3.5 h-3.5 stroke-[2.8]" />
                  <span>Selected</span>
                </>
              ) : (
                <span>Select</span>
              )}
            </button>
          ) : (
            <button
              type="button"
              disabled={outOfStock}
              onClick={(e) => {
                e.stopPropagation();
                onQuickAdd(product);
              }}
              className="vara-btn-ink min-h-[40px] inline-flex items-center gap-1 px-3 py-2 text-xs font-bold rounded-lg disabled:bg-[#E5E2DA] disabled:border-[#A3A3A3] disabled:text-[#737373] disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer active:scale-95"
              aria-label={`Add ${product.name} to cart`}
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>Add</span>
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
