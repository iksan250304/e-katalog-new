import { BRANDS } from '../constants.js';
import { Search, Filter, X } from 'lucide-react';
import { cn } from '../lib/utils.js';

export default function FilterSidebar({
  search, setSearch,
  category, setCategory,
  brand, setBrand,
  showInStockOnly, setShowInStockOnly,
  categories,
  onClose
}) {
  
  const clearFilters = () => {
    setSearch('');
    setCategory('');
    setBrand('');
    setShowInStockOnly(false);
  };

  return (
    <div className="w-full lg:w-72 bg-white border-r border-slate-200 h-full overflow-y-auto custom-scrollbar">
      <div className="p-6 space-y-8">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-bold uppercase tracking-widest text-slate-900 flex items-center gap-2">
              <Filter size={16} /> Filter Produk
            </h2>
            <button 
              onClick={clearFilters}
              className="text-[10px] font-bold text-red-600 uppercase hover:underline ml-2"
            >
              Reset
            </button>
          </div>
          {onClose && (
            <button 
              onClick={onClose}
              className="lg:hidden p-2 text-slate-400 hover:text-slate-900 transition-colors"
            >
              <X size={20} />
            </button>
          )}
        </div>

        {/* Search */}
        <div className="space-y-2">
          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Cari Produk</label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Nama, merek, atau SKU..."
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition-all"
            />
          </div>
        </div>

        {/* Category */}
        <div className="space-y-2">
          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Kategori</label>
          <div className="grid grid-cols-1 gap-2">
            <button
              onClick={() => setCategory('')}
              className={cn(
                "text-left px-4 py-2 rounded-xl text-sm transition-all",
                category === '' ? "bg-red-600 text-white font-semibold" : "bg-slate-50 text-slate-600 hover:bg-slate-100"
              )}
            >
              Semua Kategori
            </button>
            {categories.map(cat => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={cn(
                  "text-left px-4 py-2 rounded-xl text-sm transition-all",
                  category === cat ? "bg-red-600 text-white font-semibold" : "bg-slate-50 text-slate-600 hover:bg-slate-100"
                )}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Brand */}
        <div className="space-y-2">
          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Merek</label>
          <select
            value={brand}
            onChange={(e) => setBrand(e.target.value)}
            className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition-all appearance-none cursor-pointer"
          >
            <option value="">Semua Merek</option>
            {BRANDS.map(b => (
              <option key={b} value={b}>{b}</option>
            ))}
          </select>
        </div>

        {/* Availability */}
        <div className="pt-4 border-t border-slate-100">
          <label className="flex items-center gap-3 cursor-pointer group">
            <div className="relative">
              <input
                type="checkbox"
                checked={showInStockOnly}
                onChange={(e) => setShowInStockOnly(e.target.checked)}
                className="sr-only"
              />
              <div className={cn(
                "w-10 h-5 rounded-full transition-colors duration-200",
                showInStockOnly ? "bg-red-600" : "bg-slate-200"
              )} />
              <div className={cn(
                "absolute top-1 left-1 w-3 h-3 bg-white rounded-full transition-transform duration-200",
                showInStockOnly ? "translate-x-5" : "translate-x-0"
              )} />
            </div>
            <span className="text-sm font-medium text-slate-700 group-hover:text-slate-900 transition-colors">
              Hanya Stok Tersedia
            </span>
          </label>
        </div>
      </div>
    </div>
  );
}
