import { useState } from 'react';
import { BRANDS } from '../constants.js';
import { Plus, Trash2, Package, Tag, DollarSign, Edit2, Check, X, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils.js';

export default function ProductAdmin({ 
  products, 
  categories,
  onAddProduct, 
  onUpdateProduct,
  onDeleteProduct, 
  onUpdateStock,
  onAddCategory,
  onUpdateCategory,
  onDeleteCategory,
  userRole 
}) {
  const [activeTab, setActiveTab] = useState('products');
  const [isAdding, setIsAdding] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [editingCategoryId, setEditingCategoryId] = useState(null);
  const [editCategoryName, setEditCategoryName] = useState('');
  const [newCategoryName, setNewCategoryName] = useState('');
  
  // Confirmation states
  const [confirmDelete, setConfirmDelete] = useState(null);
  
  const isWarehouse = userRole === 'warehouse' || userRole === 'admin';
  const outOfStockProducts = products.filter(p => p.stock === 0);
  const outOfStockCount = outOfStockProducts.length;

  const [newProduct, setNewProduct] = useState({
    name: '',
    category: '',
    brand: '',
    price: 0,
    stock: 0,
    specifications: [],
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!isWarehouse) return;
    
    if (editingProduct) {
      onUpdateProduct({ ...editingProduct });
      setEditingProduct(null);
    } else {
      const product = {
        ...newProduct,
        id: Date.now().toString(),
        specifications: newProduct.specifications || []
      };
      onAddProduct(product);
      setIsAdding(false);
      setNewProduct({
        name: '',
        category: '',
        brand: '',
        price: 0,
        stock: 0,
        specifications: [],
      });
    }
  };

  const handleAddCategorySubmit = (e) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    onAddCategory(newCategoryName.trim());
    setNewCategoryName('');
    setIsAddingCategory(false);
  };

  const handleUpdateCategorySubmit = (id) => {
    if (!editCategoryName.trim()) return;
    onUpdateCategory(id, editCategoryName.trim());
    setEditingCategoryId(null);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">Admin Dashboard</h2>
          <p className="text-sm text-slate-500">
            {isWarehouse 
              ? 'Kelola produk dan kategori sistem' 
              : 'Lihat daftar stok produk (Akses Terbatas)'}
          </p>
        </div>
        
        <div className="flex items-center bg-slate-100 p-1 rounded-xl">
          <button
            onClick={() => setActiveTab('products')}
            className={cn(
              "px-4 py-2 text-xs font-bold uppercase tracking-wider rounded-lg transition-all",
              activeTab === 'products' ? "bg-white text-red-600 shadow-sm" : "text-slate-500 hover:text-slate-700"
            )}
          >
            Produk
          </button>
          <button
            onClick={() => setActiveTab('categories')}
            className={cn(
              "px-4 py-2 text-xs font-bold uppercase tracking-wider rounded-lg transition-all",
              activeTab === 'categories' ? "bg-white text-red-600 shadow-sm" : "text-slate-500 hover:text-slate-700"
            )}
          >
            Kategori
          </button>
        </div>
      </div>

      {activeTab === 'products' ? (
        <>
          {outOfStockCount > 0 && (
            <motion.div 
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-red-50 border border-red-100 p-4 rounded-2xl flex items-center gap-4 shadow-sm"
            >
              <div className="w-10 h-10 bg-red-100 text-red-600 rounded-xl flex items-center justify-center shrink-0">
                <AlertCircle size={20} />
              </div>
              <div className="flex-grow">
                <h4 className="text-sm font-black text-red-900 uppercase tracking-tight">Peringatan Stok Habis</h4>
                <p className="text-xs text-red-600 font-medium">
                  Ada <b>{outOfStockCount} produk</b> yang saat ini kehabisan stok. Segera lakukan pengadaan barang.
                </p>
              </div>
              <div className="hidden sm:flex flex-wrap gap-1 max-w-[300px] justify-end">
                {outOfStockProducts.slice(0, 3).map(p => (
                  <span key={p.id} className="px-2 py-0.5 bg-red-100 text-red-700 text-[9px] font-bold rounded-md uppercase truncate max-w-[80px]">
                    {p.name}
                  </span>
                ))}
                {outOfStockCount > 3 && (
                  <span className="px-2 py-0.5 bg-red-200 text-red-800 text-[9px] font-bold rounded-md uppercase">
                    +{outOfStockCount - 3} Lainnya
                  </span>
                )}
              </div>
            </motion.div>
          )}

          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-slate-900">Daftar Produk</h3>
            {isWarehouse && (
              <button
                onClick={() => {
                  setIsAdding(!isAdding);
                  setEditingProduct(null);
                }}
                className="flex items-center gap-2 px-6 py-3 bg-red-600 text-white font-bold rounded-xl hover:bg-red-700 transition-all shadow-lg shadow-red-200 active:scale-95"
              >
                <Plus size={20} />
                {isAdding || editingProduct ? 'Batal' : 'Tambah Produk'}
              </button>
            )}
          </div>

          {(isAdding || editingProduct) && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white border border-slate-200 rounded-2xl p-8 shadow-xl"
            >
              <h4 className="text-sm font-bold text-slate-900 mb-6">
                {editingProduct ? 'Edit Produk' : 'Tambah Produk Baru'}
              </h4>
              <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Nama Produk</label>
                    <div className="relative">
                      <Package className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                      <input
                        required
                        type="text"
                        value={editingProduct ? editingProduct.name : newProduct.name}
                        onChange={e => {
                          if (editingProduct) setEditingProduct({ ...editingProduct, name: e.target.value });
                          else setNewProduct({ ...newProduct, name: e.target.value });
                        }}
                        className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-red-500/20 focus:border-red-500 outline-none transition-all"
                        placeholder="Contoh: Stetoskop Digital"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Kategori</label>
                      <div className="relative">
                        <Tag className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                        <select
                          required
                          value={editingProduct ? editingProduct.category : newProduct.category}
                          onChange={e => {
                            if (editingProduct) setEditingProduct({ ...editingProduct, category: e.target.value });
                            else setNewProduct({ ...newProduct, category: e.target.value });
                          }}
                          className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-red-500/20 focus:border-red-500 outline-none transition-all appearance-none"
                        >
                          <option value="">Pilih Kategori</option>
                          {categories.map(cat => (
                            <option key={cat.id} value={cat.name}>{cat.name}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Merek</label>
                      <select
                        required
                        value={editingProduct ? editingProduct.brand : newProduct.brand}
                        onChange={e => {
                          if (editingProduct) setEditingProduct({ ...editingProduct, brand: e.target.value });
                          else setNewProduct({ ...newProduct, brand: e.target.value });
                        }}
                        className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-red-500/20 focus:border-red-500 outline-none transition-all appearance-none cursor-pointer"
                      >
                        <option value="">Pilih Merek</option>
                        {BRANDS.map(brand => (
                          <option key={brand} value={brand}>{brand}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Harga (Rp)</label>
                      <div className="relative">
                        <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                        <input
                          required
                          type="number"
                          value={editingProduct ? editingProduct.price : newProduct.price}
                          onChange={e => {
                            const val = parseInt(e.target.value);
                            if (editingProduct) setEditingProduct({ ...editingProduct, price: val });
                            else setNewProduct({ ...newProduct, price: val });
                          }}
                          className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-red-500/20 focus:border-red-500 outline-none transition-all"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Stok</label>
                      <input
                        required
                        type="number"
                        value={editingProduct ? editingProduct.stock : newProduct.stock}
                        onChange={e => {
                          const val = parseInt(e.target.value);
                          if (editingProduct) setEditingProduct({ ...editingProduct, stock: val });
                          else setNewProduct({ ...newProduct, stock: val });
                        }}
                        className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-red-500/20 focus:border-red-500 outline-none transition-all"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex flex-col justify-end gap-3">
                  <button
                    type="submit"
                    className="w-full py-3 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800 transition-all shadow-lg active:scale-[0.98]"
                  >
                    {editingProduct ? 'Update Produk' : 'Simpan Produk Baru'}
                  </button>
                  {editingProduct && (
                    <button
                      type="button"
                      onClick={() => setEditingProduct(null)}
                      className="w-full py-3 bg-slate-100 text-slate-600 font-bold rounded-xl hover:bg-slate-200 transition-all"
                    >
                      Batal
                    </button>
                  )}
                </div>
              </form>
            </motion.div>
          )}

          <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto custom-scrollbar shadow-sm">
            <table className="w-full text-left border-collapse min-w-[600px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="px-4 md:px-6 py-3 md:py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Produk</th>
                  <th className="px-4 md:px-6 py-3 md:py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Kategori</th>
                  <th className="px-4 md:px-6 py-3 md:py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Harga</th>
                  <th className="px-4 md:px-6 py-3 md:py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Stok</th>
                  <th className="px-4 md:px-6 py-3 md:py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {products.map(product => (
                  <tr key={product.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-4 md:px-6 py-3 md:py-4">
                      <div>
                        <p className="text-sm font-bold text-slate-900">{product.name}</p>
                        <p className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">{product.brand}</p>
                      </div>
                    </td>
                    <td className="px-4 md:px-6 py-3 md:py-4">
                      <span className="px-2 py-1 bg-slate-100 text-slate-600 text-[10px] font-bold uppercase rounded-md">
                        {product.category}
                      </span>
                    </td>
                    <td className="px-4 md:px-6 py-3 md:py-4 text-sm font-mono font-bold text-slate-700">
                      Rp {product.price.toLocaleString('id-ID')}
                    </td>
                    <td className="px-4 md:px-6 py-3 md:py-4">
                      <div className="flex items-center gap-2 md:gap-3">
                        {isWarehouse && (
                          <button
                            type="button"
                            onClick={() => onUpdateStock(product.id, Math.max(0, product.stock - 1))}
                            className="w-6 h-6 flex items-center justify-center bg-slate-100 text-slate-600 rounded-md hover:bg-slate-200 active:scale-90 transition-all text-xs font-bold"
                          >
                            -
                          </button>
                        )}
                        <span className={cn(
                          "text-sm font-bold min-w-[2ch] text-center",
                          product.stock === 0 ? "text-red-600" : product.stock < 10 ? "text-amber-600" : "text-emerald-600"
                        )}>
                          {product.stock === 0 ? 'HABIS' : product.stock}
                        </span>
                        {isWarehouse && (
                          <button
                            type="button"
                            onClick={() => onUpdateStock(product.id, product.stock + 1)}
                            className="w-6 h-6 flex items-center justify-center bg-slate-100 text-slate-600 rounded-md hover:bg-slate-200 active:scale-90 transition-all text-xs font-bold"
                          >
                            +
                          </button>
                        )}
                      </div>
                    </td>
                    <td className="px-4 md:px-6 py-3 md:py-4 text-right">
                      {isWarehouse && (
                        <div className="flex items-center justify-end gap-1 md:gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingProduct(product);
                              setIsAdding(false);
                            }}
                            className="p-1.5 md:p-2 text-slate-300 hover:text-slate-900 active:scale-90 transition-all"
                          >
                            <Edit2 size={16} className="md:w-[18px] md:h-[18px]" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDelete({ type: 'product', id: product.id, name: product.name })}
                            className="p-1.5 md:p-2 text-slate-300 hover:text-red-500 active:scale-90 transition-all"
                          >
                            <Trash2 size={16} className="md:w-[18px] md:h-[18px]" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <>
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-slate-900">Daftar Kategori</h3>
            {isWarehouse && (
              <button
                onClick={() => setIsAddingCategory(!isAddingCategory)}
                className="flex items-center gap-2 px-6 py-3 bg-red-600 text-white font-bold rounded-xl hover:bg-red-700 transition-all shadow-lg shadow-red-200 active:scale-95"
              >
                <Plus size={20} />
                {isAddingCategory ? 'Batal' : 'Tambah Kategori'}
              </button>
            )}
          </div>

          {isAddingCategory && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xl"
            >
              <form onSubmit={handleAddCategorySubmit} className="flex gap-4">
                <div className="flex-grow space-y-2">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Nama Kategori Baru</label>
                  <input
                    required
                    type="text"
                    value={newCategoryName}
                    onChange={e => setNewCategoryName(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-red-500/20 focus:border-red-500 outline-none transition-all"
                    placeholder="Contoh: Alat Bedah"
                  />
                </div>
                <div className="flex items-end">
                  <button
                    type="submit"
                    className="px-8 py-2.5 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800 transition-all shadow-lg active:scale-[0.98]"
                  >
                    Simpan
                  </button>
                </div>
              </form>
            </motion.div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <AnimatePresence mode="popLayout">
              {categories.map(cat => (
                <motion.div
                  key={cat.id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between group hover:shadow-md transition-all"
                >
                  {editingCategoryId === cat.id ? (
                    <div className="flex items-center gap-2 w-full">
                      <input
                        autoFocus
                        type="text"
                        value={editCategoryName}
                        onChange={e => setEditCategoryName(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && handleUpdateCategorySubmit(cat.id)}
                        className="flex-grow px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-red-500/20 focus:border-red-500 outline-none"
                      />
                      <button 
                        onClick={() => handleUpdateCategorySubmit(cat.id)}
                        className="p-1.5 bg-emerald-50 text-emerald-600 rounded-lg hover:bg-emerald-100"
                      >
                        <Check size={16} />
                      </button>
                      <button 
                        onClick={() => setEditingCategoryId(null)}
                        className="p-1.5 bg-red-50 text-red-600 rounded-lg hover:bg-red-100"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-slate-50 text-slate-400 rounded-xl flex items-center justify-center group-hover:bg-red-50 group-hover:text-red-600 transition-colors">
                          <Tag size={18} />
                        </div>
                        <span className="font-bold text-slate-900">{cat.name}</span>
                      </div>
                      {isWarehouse && (
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={() => {
                              setEditingCategoryId(cat.id);
                              setEditCategoryName(cat.name);
                            }}
                            className="p-2 text-slate-400 hover:text-slate-900 transition-colors"
                          >
                            <Edit2 size={16} />
                          </button>
                          <button
                            onClick={() => setConfirmDelete({ type: 'category', id: cat.id, name: cat.name })}
                            className="p-2 text-slate-400 hover:text-red-500 transition-colors"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </>
      )}

      {/* Confirmation Modal */}
      <AnimatePresence>
        {confirmDelete && (
          <div className="fixed inset-0 flex items-center justify-center z-[100] p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setConfirmDelete(null)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative bg-white w-full max-w-md rounded-3xl p-8 shadow-2xl space-y-6"
            >
              <div className="w-16 h-16 bg-red-50 text-red-600 rounded-2xl flex items-center justify-center mx-auto">
                <Trash2 size={32} />
              </div>
              <div className="text-center space-y-2">
                <h3 className="text-xl font-bold text-slate-900">Konfirmasi Hapus</h3>
                <p className="text-slate-500">
                  Apakah Anda yakin ingin menghapus {confirmDelete.type === 'product' ? 'produk' : 'kategori'}{' '}
                  <span className="font-bold text-slate-900">"{confirmDelete.name}"</span>?
                  {confirmDelete.type === 'category' && (
                    <span className="block mt-2 text-xs text-red-500 font-medium">
                      *Produk dengan kategori ini akan tetap ada namun kategorinya mungkin tidak valid.
                    </span>
                  )}
                </p>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => setConfirmDelete(null)}
                  className="flex-1 py-3 bg-slate-100 text-slate-600 font-bold rounded-xl hover:bg-slate-200 transition-all"
                >
                  Batal
                </button>
                <button
                  onClick={() => {
                    if (confirmDelete.type === 'product') onDeleteProduct(confirmDelete.id);
                    else onDeleteCategory(confirmDelete.id);
                    setConfirmDelete(null);
                  }}
                  className="flex-1 py-3 bg-red-600 text-white font-bold rounded-xl hover:bg-red-700 transition-all shadow-lg shadow-red-200"
                >
                  Ya, Hapus
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
