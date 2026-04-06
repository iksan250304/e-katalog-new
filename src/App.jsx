import { useState, useMemo, useEffect } from 'react';
import { ALKES_PRODUCTS, CATEGORIES as INITIAL_CATEGORIES } from './constants.js';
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
import { auth, db, signInWithGoogle, logout, handleFirestoreError, OperationType, signInWithEmailAndPassword, createUserWithEmailAndPassword } from './firebase.js';
import { onAuthStateChanged } from 'firebase/auth';
import { onSnapshot, collection, query, orderBy, setDoc, doc, deleteDoc, updateDoc } from 'firebase/firestore';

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

  // Auth Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setIsAuthReady(true);
      if (user) {
        // Simple role check based on email for this demo
        if (user.email === 'iksancahyadi075@gmail.com' || user.email === 'designsansico@gmail.com') {
          setUserRole('warehouse');
          setCurrentTab('admin');
        } else {
          setUserRole('sales');
          setCurrentTab('catalog');
        }
      } else {
        setUserRole('sales');
        setCurrentTab('catalog');
      }
    });
    return () => unsubscribe();
  }, []);

  // Products Listener
  useEffect(() => {
    if (!isAuthReady) return;

    const q = query(collection(db, 'products'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const productList = [];
      snapshot.forEach((doc) => {
        productList.push({ id: doc.id, ...doc.data() });
      });
      
      // If database is empty, seed it with initial data (only for admin)
      if (productList.length === 0 && userRole === 'warehouse') {
        ALKES_PRODUCTS.forEach(async (p) => {
          try {
            await setDoc(doc(db, 'products', p.id), p);
          } catch (err) {
            console.error("Error seeding data:", err);
          }
        });
      }
      
      setProducts(productList);
      setIsLoading(false);
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, 'products');
      setError("Gagal memuat data produk. Pastikan Anda sudah login.");
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, [isAuthReady, userRole]);

  // Categories Listener
  useEffect(() => {
    if (!isAuthReady) return;

    const q = query(collection(db, 'categories'), orderBy('name'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const categoryList = [];
      snapshot.forEach((doc) => {
        categoryList.push({ id: doc.id, ...doc.data() });
      });
      
      // Seed initial categories if empty
      if (categoryList.length === 0 && userRole === 'warehouse') {
        INITIAL_CATEGORIES.forEach(async (catName) => {
          try {
            const id = catName.toLowerCase().replace(/\s+/g, '-');
            await setDoc(doc(db, 'categories', id), { name: catName });
          } catch (err) {
            console.error("Error seeding categories:", err);
          }
        });
      }
      
      setCategories(categoryList);
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, 'categories');
    });

    return () => unsubscribe();
  }, [isAuthReady, userRole]);

  // Filter Logic
  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase()) || 
                           p.brand.toLowerCase().includes(search.toLowerCase());
      const matchesCategory = category === '' || p.category === category;
      const matchesBrand = brand === '' || p.brand === brand;
      const matchesStock = !showInStockOnly || p.stock > 0;
      
      return matchesSearch && matchesCategory && matchesBrand && matchesStock;
    });
  }, [products, search, category, brand, showInStockOnly]);

  // Admin Handlers
  const handleAddProduct = async (newProduct) => {
    try {
      await setDoc(doc(db, 'products', newProduct.id), newProduct);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `products/${newProduct.id}`);
    }
  };

  const handleDeleteProduct = async (id) => {
    try {
      await deleteDoc(doc(db, 'products', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `products/${id}`);
    }
  };

  const handleUpdateStock = async (id, newStock) => {
    try {
      await updateDoc(doc(db, 'products', id), { stock: newStock });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `products/${id}`);
    }
  };

  const handleAddCategory = async (name) => {
    try {
      const id = name.toLowerCase().replace(/\s+/g, '-');
      await setDoc(doc(db, 'categories', id), { name });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'categories');
    }
  };

  const handleUpdateProduct = async (updatedProduct) => {
    try {
      await updateDoc(doc(db, 'products', updatedProduct.id), { ...updatedProduct });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `products/${updatedProduct.id}`);
    }
  };

  const handleUpdateCategory = async (id, newName) => {
    try {
      const oldCategory = categories.find(c => c.id === id);
      if (!oldCategory) return;

      // Update category name
      await updateDoc(doc(db, 'categories', id), { name: newName });

      // Propagate change to products
      const productsToUpdate = products.filter(p => p.category === oldCategory.name);
      for (const product of productsToUpdate) {
        await updateDoc(doc(db, 'products', product.id), { category: newName });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `categories/${id}`);
    }
  };

  const handleDeleteCategory = async (id) => {
    try {
      await deleteDoc(doc(db, 'categories', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `categories/${id}`);
    }
  };

  // Order Handlers
  const handleAddToOrder = (product) => {
    if (!currentUser) {
      setIsLoginModalOpen(true);
      return;
    }
    setOrderItems(prev => {
      const existing = prev.find(item => item.productId === product.id);
      if (existing) {
        return prev.map(item => 
          item.productId === product.id 
            ? { ...item, quantity: item.quantity + 1 } 
            : item
        );
      }
      return [...prev, { productId: product.id, quantity: 1, product }];
    });
    setIsOrderOpen(true);
  };

  const handleUpdateQuantity = (productId, delta) => {
    setOrderItems(prev => prev.map(item => {
      if (item.productId === productId) {
        const newQty = Math.max(1, item.quantity + delta);
        return { ...item, quantity: newQty };
      }
      return item;
    }));
  };

  const handleRemoveItem = (productId) => {
    setOrderItems(prev => prev.filter(item => item.productId !== productId));
  };

  const handleClearOrder = () => {
    setOrderItems([]);
  };

  const handleRoleToggle = async () => {
    if (!currentUser) {
      setIsLoginModalOpen(true);
    } else {
      // If it's a firebase user, logout via firebase
      if (currentUser.uid) {
        await logout();
      } else {
        // Local logout
        setCurrentUser(null);
        setUserRole('sales');
        setCurrentTab('catalog');
      }
    }
  };

  const handleLoginSuccess = async (username, password) => {
    if (!password) return;
    
    // Map 'admin' username to a specific email for Firebase Auth
    const email = username === 'admin' ? 'designsansico@gmail.com' : username;
    
    try {
      await signInWithEmailAndPassword(auth, email, password);
      setIsLoginModalOpen(false);
    } catch (err) {
      // If user not found, try to create it if it's the admin email
      if (email === 'designsansico@gmail.com' && (err.code === 'auth/user-not-found' || err.code === 'auth/invalid-credential')) {
        try {
          await createUserWithEmailAndPassword(auth, email, password);
          setIsLoginModalOpen(false);
          return;
        } catch (createErr) {
          if (createErr.code === 'auth/email-already-in-use') {
            const customError = new Error("Akun admin sudah terdaftar dengan password berbeda. Silakan gunakan password yang benar atau hapus akun di Firebase Console untuk mendaftar ulang.");
            customError.code = 'custom/admin-exists';
            throw customError;
          }
          console.error("Failed to bootstrap admin:", createErr);
        }
      }
      console.error("Login failed:", err);
      throw err;
    }
  };

  const handleHomeClick = () => {
    setCurrentTab('catalog');
    setSearch('');
    setCategory('');
    setBrand('');
    setShowInStockOnly(false);
  };

  if (!isAuthReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-red-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-slate-500 font-bold animate-pulse">Menghubungkan ke Sansico Cloud...</p>
        </div>
      </div>
    );
  }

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
        onGoogleLogin={signInWithGoogle}
      />

      {error && (
        <div className="bg-red-50 border-b border-red-100 p-4 flex items-center justify-center gap-3 text-red-600 text-sm font-bold">
          <AlertCircle size={18} />
          <span>{error}</span>
          <button onClick={() => window.location.reload()} className="underline ml-2">Refresh</button>
        </div>
      )}

      <div className="flex-grow flex flex-col lg:flex-row overflow-hidden">
        {/* Sidebar - Only show in Catalog for Sales */}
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

        {/* Main Content */}
        <main className="flex-grow overflow-y-auto custom-scrollbar">
          <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-10 space-y-6 sm:space-y-8">
            {isLoading ? (
              <div className="py-20 flex flex-col items-center justify-center gap-4">
                <div className="w-10 h-10 border-4 border-slate-200 border-t-red-600 rounded-full animate-spin" />
                <p className="text-slate-400 font-medium">Memuat katalog produk...</p>
              </div>
            ) : userRole === 'sales' && currentTab === 'catalog' ? (
              <>
                {/* Mobile Filter Section */}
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
                    <button 
                      onClick={() => setIsFilterOpen(true)}
                      className="p-2.5 bg-white border border-slate-200 rounded-xl text-slate-600 active:scale-95 transition-all"
                    >
                      <ChevronRight size={20} className="text-red-600" />
                    </button>
                  </div>
                  
                  <div className="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar -mx-4 px-4">
                    <button
                      onClick={() => setCategory('')}
                      className={cn(
                        "whitespace-nowrap px-4 py-1.5 rounded-full text-xs font-bold transition-all",
                        category === '' ? "bg-red-600 text-white" : "bg-white border border-slate-200 text-slate-600"
                      )}
                    >
                      Semua
                    </button>
                    {categories.map(cat => (
                      <button
                        key={cat.id}
                        onClick={() => setCategory(cat.name)}
                        className={cn(
                          "whitespace-nowrap px-4 py-1.5 rounded-full text-xs font-bold transition-all",
                          category === cat.name ? "bg-red-600 text-white" : "bg-white border border-slate-200 text-slate-600"
                        )}
                      >
                        {cat.name}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4">
                  <div>
                    <div className="flex items-center gap-2 text-[10px] font-bold text-red-600 uppercase tracking-widest mb-1">
                      <span>PRODUK KATALOG</span>
                      <ChevronRight size={10} />
                      <span className="text-slate-400">{category || 'Semua'}</span>
                    </div>
                    <h2 className="text-xl sm:text-3xl font-black text-slate-900 tracking-tight">
                      Daftar Alat Kesehatan
                    </h2>
                    <p className="text-[10px] sm:text-sm text-slate-500 font-medium">
                      Menampilkan {filteredProducts.length} produk berkualitas tinggi
                    </p>
                  </div>
                </div>

                {/* Product List */}
                {filteredProducts.length > 0 ? (
                  <div className="grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
                    <AnimatePresence mode="popLayout">
                      {filteredProducts.map((product) => (
                        <ProductCard 
                          key={product.id} 
                          product={product} 
                          onAddToOrder={handleAddToOrder}
                          viewMode={viewMode}
                        />
                      ))}
                    </AnimatePresence>
                  </div>
                ) : (
                  <motion.div 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="py-20 flex flex-col items-center justify-center text-center space-y-6 bg-white border border-dashed border-slate-300 rounded-3xl"
                  >
                    <div className="w-24 h-24 bg-slate-50 rounded-full flex items-center justify-center text-slate-300">
                      <SearchX size={48} />
                    </div>
                    <div className="space-y-2">
                      <h3 className="text-xl font-bold text-slate-900">Produk Tidak Ditemukan</h3>
                      <p className="text-slate-500 max-w-md mx-auto">
                        Coba sesuaikan kata kunci pencarian atau filter Anda untuk menemukan produk yang Anda cari.
                      </p>
                    </div>
                    <button 
                      onClick={() => {
                        setSearch('');
                        setCategory('');
                        setBrand('');
                      }}
                      className="px-6 py-3 bg-red-600 text-white font-bold rounded-xl hover:bg-red-700 transition-all shadow-lg shadow-red-100"
                    >
                      Reset Semua Filter
                    </button>
                  </motion.div>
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

        {/* Order Drawer Overlay */}
        <AnimatePresence>
          {isOrderOpen && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsOrderOpen(false)}
                className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50"
              />
              <motion.div
                initial={{ x: '100%' }}
                animate={{ x: 0 }}
                exit={{ x: '100%' }}
                transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                className="fixed top-0 right-0 h-full w-full sm:w-[450px] z-50 shadow-2xl"
              >
                <OrderDraft
                  items={orderItems}
                  onUpdateQuantity={handleUpdateQuantity}
                  onRemoveItem={handleRemoveItem}
                  onClearOrder={handleClearOrder}
                  onClose={() => setIsOrderOpen(false)}
                  isMobile={true}
                />
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
