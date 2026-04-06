import { ShoppingCart, CheckCircle2, AlertCircle } from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '../lib/utils.js';

export default function ProductCard({ product, onAddToOrder }) {
  const isOutOfStock = product.stock === 0;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="group bg-white border border-slate-200 rounded-2xl p-3 sm:p-5 hover:shadow-lg hover:border-red-100 transition-all duration-300 flex flex-row sm:flex-col gap-4 items-center sm:items-stretch"
    >
      {/* Product Info */}
      <div className="flex-grow min-w-0">
        <div className="flex items-center gap-2 mb-1 sm:mb-2">
          <span className="text-[9px] sm:text-[10px] font-bold text-slate-400 uppercase tracking-wider truncate">
            {product.brand}
          </span>
          <span className="w-1 h-1 rounded-full bg-slate-200 shrink-0" />
          <span className="text-[9px] sm:text-[10px] font-bold text-red-600 uppercase tracking-wider truncate">
            {product.category}
          </span>
        </div>
        <h3 className="text-sm sm:text-lg font-bold text-slate-900 leading-tight mb-1 sm:mb-3 group-hover:text-red-600 transition-colors line-clamp-2">
          {product.name}
        </h3>
        <div className="flex items-center justify-between sm:mb-6">
          <span className="text-base sm:text-xl font-black text-slate-900 tracking-tight">
            Rp {product.price.toLocaleString('id-ID')}
          </span>
          <div className="hidden sm:flex">
            {isOutOfStock ? (
              <div className="px-3 py-1 bg-red-50 rounded-full flex items-center gap-1.5 border border-red-100">
                <AlertCircle size={12} className="text-red-500" />
                <span className="text-[10px] font-bold text-red-600 uppercase">Habis</span>
              </div>
            ) : (
              <div className="px-3 py-1 bg-emerald-50 rounded-full flex items-center gap-1.5 border border-emerald-100">
                <CheckCircle2 size={12} className="text-emerald-500" />
                <span className="text-[10px] font-bold text-emerald-600 uppercase">Stok: {product.stock}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Action Button */}
      <div className="shrink-0">
        <button
          onClick={() => onAddToOrder(product)}
          disabled={isOutOfStock}
          className={cn(
            "p-3 sm:w-full sm:py-3.5 rounded-xl font-bold text-sm transition-all duration-300 flex items-center justify-center gap-2 shadow-sm",
            isOutOfStock 
              ? "bg-slate-50 text-slate-300 cursor-not-allowed border border-slate-100"
              : "bg-red-600 text-white hover:bg-red-700 active:scale-95 hover:shadow-red-200 hover:shadow-lg"
          )}
        >
          <ShoppingCart size={18} />
          <span className="hidden sm:inline">Tambah ke Pesanan</span>
        </button>
      </div>
    </motion.div>
  );
}
