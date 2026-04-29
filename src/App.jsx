import { useState, useMemo, useEffect } from 'react';
import Navbar from './components/Navbar.jsx';
import FilterSidebar from './components/FilterSidebar.jsx';
import ProductCard from './components/ProductCard.jsx';
import OrderDraft from './components/OrderDraft.jsx';
import ProductAdmin from './components/ProductAdmin.jsx';
import OrderHistory from './components/OrderHistory.jsx';
import LoginModal from './components/LoginModal.jsx';
import { motion, AnimatePresence } from 'motion/react';
import { SearchX, ChevronRight, AlertCircle } from 'lucide-react';
import { cn } from './lib/utils.js';

export default function App() {
  // Navigation & Auth State
  const [currentTab, setCurrentTab] = useState('catalog');
  const [userRole, setUserRole] = useState('sales');
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [error, setError] = useState(null);

  // Filter States
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [brand, setBrand] = useState('');
  const [showInStockOnly, setShowInStockOnly] = useState(false);

  // Products State
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // Order States
  const [orderItems, setOrderItems] = useState([]);
  const [isOrderOpen, setIsOrderOpen] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [viewMode] = useState('list');

useEffect(() => {
    const loggedIn = localStorage.getItem('isLoggedIn');
    const adminUser = localStorage.getItem('adminUser');
    const role = localStorage.getItem('userRole'); // Ambil role dari storage

    if (loggedIn === 'true' && adminUser) {
      setCurrentUser({ email: adminUser, displayName: adminUser });
      setUserRole(role || 'sales'); // Default ke sales jika role tidak ada
      
      // Jika dia admin, arahkan ke tab admin, jika sales tetap di katalog
      if (role === 'admin') {
        setCurrentTab('admin');
      } else {
        setCurrentTab('catalog');
      }
    } else {
      setCurrentUser(null);
      setUserRole('sales');
      setCurrentTab('catalog');
    }
    setIsAuthReady(true);
  }, []);

  // [1] AMBIL DATA PRODUK DARI MYSQL
  useEffect(() => {
    if (!isAuthReady) return;
    setIsLoading(true);
    fetch('http://localhost/sansico-medica-new/get_data.php')
      .then(res => res.json())
      .then(data => {
        const productList = data.map(item => ({
          ...item,
          id: item.id,
          name: item.nama_barang,
          price: Number(item.harga),
          category: item.kategori,
          brand: item.brand || 'Sansico',
          stock: Number(item.stok || 0),
          description: item.deskripsi
        }));
        setProducts(productList);
        setIsLoading(false);
      })
      .catch(err => {
        console.error("Fetch error:", err);
        setIsLoading(false);
      });
  }, [isAuthReady]);

  // [2] AUTO-SCAN KATEGORI
 // [2] AUTO-SCAN KATEGORI (PEMBERSIH TOMBOL KOSONG)
  useEffect(() => {
    if (products.length > 0) {
      const uniqueCategories = [
        ...new Set(
          products
            .map(p => p.category ? p.category.toString().trim() : "") // Trim spasi di awal/akhir
            .filter(cat => cat !== "" && cat.length > 0) // Buang yang kosong total
        )
      ];
      
      setCategories(uniqueCategories.map((cat, i) => ({ 
        id: i.toString(), 
        name: cat 
      })));
    } else {
      setCategories([]); // Reset jika produk kosong
    }
  }, [products]);

  // [3] HANDLER CRUD PRODUK
  const handleAddProduct = async (newProduct) => {
    const formData = new FormData();
    formData.append('nama_barang', newProduct.name);
    formData.append('kategori', newProduct.category);
    formData.append('harga', newProduct.price);
    formData.append('stok', newProduct.stock);
    formData.append('brand', newProduct.brand);
    formData.append('deskripsi', newProduct.description);
    try {
      const res = await fetch('http://localhost/sansico-medica-new/manage_items.php?action=add_product', { method: 'POST', body: formData });
      const data = await res.json();
      if (data.status === 'success') {
        // Ambil ID dari database agar sinkron
        setProducts(prev => [...prev, { ...newProduct, id: data.id }]);
        alert("Produk berhasil ditambah!");
      }
    } catch (err) { alert("Gagal tambah produk."); }
  };

  const handleUpdateProduct = async (updatedProduct) => {
    const formData = new FormData();
    formData.append('id', updatedProduct.id);
    formData.append('nama_barang', updatedProduct.name);
    formData.append('kategori', updatedProduct.category);
    formData.append('harga', updatedProduct.price);
    formData.append('stok', updatedProduct.stock);
    formData.append('brand', updatedProduct.brand);
    formData.append('deskripsi', updatedProduct.description);
    try {
      const res = await fetch('http://localhost/sansico-medica-new/manage_items.php?action=update_product', { method: 'POST', body: formData });
      const data = await res.json();
      if (data.status === 'success') {
        setProducts(prev => prev.map(p => p.id === updatedProduct.id ? updatedProduct : p));
        alert("Update sukses!");
      }
    } catch (err) { alert("Gagal update."); }
  };

  const handleDeleteProduct = async (id) => {
    if (!window.confirm("Yakin hapus produk ini?")) return;
    const formData = new FormData();
    formData.append('id', id);
    try {
      const res = await fetch('http://localhost/sansico-medica-new/manage_items.php?action=delete_product', { method: 'POST', body: formData });
      const data = await res.json();
      if (data.status === 'success') {
        setProducts(prev => prev.filter(p => p.id !== id));
      }
    } catch (err) { console.error(err); }
  };

  // [4] HANDLER CRUD KATEGORI
  const handleUpdateCategory = async (oldName, newName) => {
    if (!newName || oldName === newName) return;
    const formData = new FormData();
    formData.append('kategori_lama', oldName);
    formData.append('kategori_baru', newName);
    try {
      const res = await fetch('http://localhost/sansico-medica-new/manage_items.php?action=update_category', { method: 'POST', body: formData });
      const data = await res.json();
      if (data.status === 'success') {
        setProducts(prev => prev.map(p => p.category === oldName ? { ...p, category: newName } : p));
        alert("Kategori diperbarui!");
      }
    } catch (err) { alert("Gagal update kategori."); }
  };

  const handleDeleteCategory = async (name) => {
    if (!window.confirm(`Hapus kategori ${name}?`)) return;
    const formData = new FormData();
    formData.append('kategori_lama', name);
    try {
      const res = await fetch('http://localhost/sansico-medica-new/manage_items.php?action=delete_category', { method: 'POST', body: formData });
      const data = await res.json();
      if (data.status === 'success') {
        setProducts(prev => prev.map(p => p.category === name ? { ...p, category: 'Tanpa Kategori' } : p));
        alert("Kategori dihapus.");
      }
    } catch (err) { console.error(err); }
  };

  // [5] FUNGSI PENDUKUNG
  const handleUpdateStock = (id, newStock) => setProducts(prev => prev.map(p => p.id === id ? { ...p, stock: newStock } : p));
  const handleAddCategory = (name) => name && setCategories(prev => [...prev, { id: Date.now().toString(), name }]);

  // [6] LOGIKA FILTER KATALOG
  const filteredProducts = products.filter(p => {
    const matchesSearch = (p.name || '').toLowerCase().includes(search.toLowerCase());
    const matchesCategory = category === '' || p.category === category;
    const matchesBrand = brand === '' || p.brand === brand;
    const matchesStock = !showInStockOnly || p.stock > 0;
    return matchesSearch && matchesCategory && matchesBrand && matchesStock;
  });

const handleLoginSuccess = async (username, password) => {
    const formData = new FormData();
    formData.append('username', username);
    formData.append('password', password);

    try {
        const response = await fetch('http://localhost/sansico-medica-new/auth_login.php', {
            method: 'POST',
            body: formData
        });

        // Cek apakah response dari server oke (200)
        if (!response.ok) {
            throw new Error("Server bermasalah (Status: " + response.status + ")");
        }

        const data = await response.json();

        // Di dalam App.jsx fungsi handleLoginSuccess
if (data.status === 'success') {
    const role = (data.role || 'sales').toLowerCase();
    
    // Simpan identitas ke browser
    localStorage.setItem('isLoggedIn', 'true');
    localStorage.setItem('userRole', role);
    localStorage.setItem('adminUser', data.username);

    // Update State React
    setCurrentUser({ email: data.username, displayName: data.username });
    setUserRole(role); 
    
    // PINDAHKAN KE TAB ADMIN
    if (role === 'admin') {
        setCurrentTab('admin'); 
    } else {
        setCurrentTab('catalog');
    }
            // 5. Tutup Modal
            setIsLoginModalOpen(false);

        } else {
            // Jika status error dari PHP (salah password, dll)
            alert(data.message || "Username atau password salah!");
        }
    } catch (err) {
        console.error("Login Error:", err);
        alert("Terjadi kesalahan: " + err.message);
    }
};

  const handleResetPassword = async (username, jawaban, newPassword) => {
    const formData = new FormData();
    formData.append('username', username);
    formData.append('jawaban_keamanan', jawaban);
    formData.append('password_baru', newPassword);
    try {
      const response = await fetch('http://localhost/sansico-medica-new/reset_password.php', { method: 'POST', body: formData });
      const data = await response.json();
      return { success: data.status === 'success', message: data.message };
    } catch (err) {
      return { success: false, message: "Gagal terhubung ke server lokal." };
    }
  };

  const handleRoleToggle = () => {
    if (!currentUser) {
      setIsLoginModalOpen(true);
    } else {
      // Logout murni membersihkan storage lokal
      setCurrentUser(null);
      setUserRole('sales');
      setCurrentTab('catalog');
      localStorage.removeItem('isLoggedIn');
      localStorage.removeItem('adminUser');
      localStorage.removeItem('userRole');
      alert("Berhasil keluar.");
    }
  };

  const handleHomeClick = () => {
    setCurrentTab('catalog');
    setSearch('');
    setCategory('');
    setBrand('');
    setShowInStockOnly(false);
  };

  // [8] ORDER HANDLERS
  const handleAddToOrder = (product) => {
    if (!currentUser) {
      setIsLoginModalOpen(true);
      return;
    }
    setOrderItems(prev => {
      const existing = prev.find(item => item.productId === product.id);
      if (existing) {
        return prev.map(item => 
          item.productId === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { productId: product.id, quantity: 1, product }];
    });
    setIsOrderOpen(true);
  };

  const handleUpdateQuantity = (productId, delta) => {
    setOrderItems(prev => prev.map(item => {
      if (item.productId === productId) {
        return { ...item, quantity: Math.max(1, item.quantity + delta) };
      }
      return item;
    }));
  };

  const handleRemoveItem = (productId) => setOrderItems(prev => prev.filter(item => item.productId !== productId));
  const handleClearOrder = () => setOrderItems([]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 font-sans">
      <Navbar 
        orderCount={orderItems.reduce((sum, item) => sum + item.quantity, 0)} 
        onOpenOrder={() => setIsOrderOpen(true)}
        currentTab={currentTab}
        onTabChange={setCurrentTab}
        onHomeClick={handleHomeClick}
        userRole={userRole}
        onRoleToggle={handleRoleToggle}
        currentUser={currentUser}
      />

      <LoginModal 
  isOpen={isLoginModalOpen}
  onClose={() => setIsLoginModalOpen(false)}
  onLoginSuccess={handleLoginSuccess}
  onResetPassword={handleResetPassword}
  // Jangan ada onGoogleLogin di sini
/>

      <div className="flex-grow flex flex-col lg:flex-row overflow-hidden">
        {currentTab === 'catalog' && userRole === 'sales' && (
          <div className={cn(
            "lg:block fixed lg:static inset-0 z-40 lg:z-0 bg-white lg:bg-transparent transition-transform duration-300 lg:translate-x-0",
            isFilterOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
          )}>
            <FilterSidebar
              search={search} setSearch={setSearch}
              category={category} setCategory={setCategory}
              brand={brand} setBrand={setBrand}
              showInStockOnly={showInStockOnly} setShowInStockOnly={setShowInStockOnly}
              categories={categories.map(c => c.name)}
              onClose={() => setIsFilterOpen(false)}
            />
          </div>
        )}

        <main className="flex-grow overflow-y-auto custom-scrollbar">
          <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-10 space-y-6 sm:space-y-8">
            {isLoading ? (
              <div className="py-20 flex flex-col items-center justify-center gap-4">
                <div className="w-10 h-10 border-4 border-slate-200 border-t-red-600 rounded-full animate-spin" />
                <p className="text-slate-400 font-medium">Memuat katalog produk...</p>
              </div>
            ) : userRole === 'sales' && currentTab === 'catalog' ? (
              <>
                <div className="lg:hidden space-y-4">
                  <div className="flex items-center gap-2">
                    <div className="relative flex-grow">
                      <SearchX className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                      <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Cari produk..."
                        className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition-all"
                      />
                    </div>
                    <button onClick={() => setIsFilterOpen(true)} className="p-2.5 bg-white border border-slate-200 rounded-xl text-slate-600 active:scale-95 transition-all">
                      <ChevronRight size={20} className="text-red-600" />
                    </button>
                  </div>
                  <div className="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar -mx-4 px-4">
                    <button onClick={() => setCategory('')} className={cn("whitespace-nowrap px-4 py-1.5 rounded-full text-xs font-bold transition-all", category === '' ? "bg-red-600 text-white" : "bg-white border border-slate-200 text-slate-600")}>Semua</button>
                    {categories.map(cat => (
                      <button key={cat.id} onClick={() => setCategory(cat.name)} className={cn("whitespace-nowrap px-4 py-1.5 rounded-full text-xs font-bold transition-all", category === cat.name ? "bg-red-600 text-white" : "bg-white border border-slate-200 text-slate-600")}>{cat.name}</button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex items-center gap-2 text-[10px] font-bold text-red-600 uppercase tracking-widest mb-1">
                    <span>PRODUK KATALOG</span>
                    <ChevronRight size={10} />
                    <span className="text-slate-400">{category || 'Semua'}</span>
                  </div>
                  <h2 className="text-xl sm:text-3xl font-black text-slate-900 tracking-tight">Daftar Alat Kesehatan</h2>
                  <p className="text-[10px] sm:text-sm text-slate-500 font-medium">Menampilkan {filteredProducts.length} produk berkualitas tinggi</p>
                </div>

                {filteredProducts.length > 0 ? (
                  <div className="grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
                    <AnimatePresence mode="popLayout">
                      {filteredProducts.map((product) => (
                        <ProductCard key={product.id} product={product} onAddToOrder={handleAddToOrder} viewMode={viewMode} />
                      ))}
                    </AnimatePresence>
                  </div>
                ) : (
                  <div className="py-20 flex flex-col items-center justify-center text-center space-y-6 bg-white border border-dashed border-slate-300 rounded-3xl">
                    <SearchX size={48} className="text-slate-300" />
                    <h3 className="text-xl font-bold text-slate-900">Produk Tidak Ditemukan</h3>
                    <button onClick={() => {setSearch(''); setCategory(''); setBrand('');}} className="px-6 py-3 bg-red-600 text-white font-bold rounded-xl shadow-lg">Reset Filter</button>
                  </div>
                )}
              </>
            ) : currentTab === 'history' ? (
              <OrderHistory userRole={userRole} />
            ) : (
              <ProductAdmin 
                products={products}
                categories={categories}
                onAddProduct={handleAddProduct}
                onUpdateProduct={handleUpdateProduct}
                onDeleteProduct={handleDeleteProduct}
                onUpdateStock={handleUpdateStock}
                onAddCategory={handleAddCategory}
                onUpdateCategory={handleUpdateCategory}
                onDeleteCategory={handleDeleteCategory}
                userRole={userRole}
              />
            )}
          </div>
        </main>

        <AnimatePresence>
          {isOrderOpen && (
            <>
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsOrderOpen(false)} className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50" />
              <motion.div initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} className="fixed top-0 right-0 h-full w-full sm:w-[450px] z-50 shadow-2xl">
                <OrderDraft items={orderItems} onUpdateQuantity={handleUpdateQuantity} onRemoveItem={handleRemoveItem} onClearOrder={handleClearOrder} onClose={() => setIsOrderOpen(false)} isMobile={true} />
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}