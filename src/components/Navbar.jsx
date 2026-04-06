import { ShoppingBag, Menu, User, Lock, X, LogOut, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils.js';
import { useState } from 'react';
import logo from '../assets/logo.svg';

export default function Navbar({ orderCount, onOpenOrder, currentTab, onTabChange, onHomeClick, userRole, onRoleToggle, currentUser }) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const handleTabClick = (tab) => {
    onTabChange(tab);
    setIsMenuOpen(false);
  };

  return (
    <>
      <nav className="h-16 md:h-20 bg-white border-b border-slate-200 sticky top-0 z-40 px-3 md:px-6 lg:px-10 flex items-center justify-between shadow-sm shadow-slate-100/50">
        <div 
          onClick={onHomeClick}
          className="flex items-center gap-3 md:gap-4 cursor-pointer group active:scale-95 transition-transform shrink-0"
        >
          <div className="w-10 h-10 md:w-12 md:h-12 bg-red-600 rounded-xl flex items-center justify-center overflow-hidden shadow-lg shadow-red-100 group-hover:shadow-red-200 transition-all">
            <img src={logo} alt="Sansico Medica" className="w-full h-full object-cover" />
          </div>
          <div className="flex flex-col">
            <h1 className="text-sm md:text-xl font-bold text-slate-900 tracking-tight leading-none mb-0.5 md:mb-1">
              Sansico<span className="text-red-600"> Medica</span>
            </h1>
            <p className="text-[9px] md:text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none">
              e-katalog sales
            </p>
          </div>
        </div>

        <div className="hidden md:flex items-center gap-8 text-sm font-bold text-slate-500 uppercase tracking-wider">
          <button 
            type="button"
            onClick={() => onTabChange(userRole === 'sales' ? 'catalog' : 'admin')}
            className={cn(
              "pb-1 transition-all active:scale-95",
              (currentTab === 'catalog' || currentTab === 'admin') ? "text-red-600 border-b-2 border-red-600" : "hover:text-slate-900"
            )}
          >
            {userRole === 'sales' ? 'PRODUK KATALOG' : 'ADMIN PANEL'}
          </button>
          <button 
            type="button"
            onClick={() => onTabChange('history')}
            className={cn(
              "pb-1 transition-all active:scale-95",
              currentTab === 'history' ? "text-red-600 border-b-2 border-red-600" : "hover:text-slate-900"
            )}
          >
            {userRole === 'sales' ? 'PESANAN' : 'PROSES PESANAN'}
          </button>
        </div>

        <div className="flex items-center gap-1.5 md:gap-3">
          {userRole === 'sales' && (
            <button 
              onClick={onOpenOrder}
              className="relative p-2 md:p-2.5 bg-slate-50 md:bg-slate-100 text-slate-600 hover:bg-slate-200 rounded-lg md:rounded-xl transition-all group active:scale-95"
            >
              <ShoppingBag size={18} className="md:w-5 md:h-5" />
              {orderCount > 0 && (
                <motion.span 
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute -top-1 -right-1 w-4 h-4 md:w-5 md:h-5 bg-red-600 text-white text-[8px] md:text-[10px] font-bold flex items-center justify-center rounded-full border-2 border-white shadow-sm"
                >
                  {orderCount}
                </motion.span>
              )}
            </button>
          )}
          
          <div className="h-6 w-[1px] bg-slate-200 mx-0.5 hidden sm:block" />
          
          <div className="flex items-center gap-1.5 md:gap-2">
            {currentUser && (
              <div className={cn(
                "flex items-center gap-2 md:gap-3 p-1 md:p-1.5 md:pr-4 border rounded-lg md:rounded-xl transition-all group",
                userRole === 'warehouse' 
                  ? "bg-red-50 border-red-200" 
                  : "bg-slate-50 border-slate-200"
              )}>
                <div className={cn(
                  "w-7 h-7 md:w-8 md:h-8 rounded-md md:rounded-lg flex items-center justify-center transition-colors overflow-hidden",
                  userRole === 'warehouse' ? "bg-red-600 text-white" : "bg-slate-200 text-slate-500"
                )}>
                  {currentUser.photoURL ? (
                    <img src={currentUser.photoURL} alt={currentUser.displayName || ''} className="w-full h-full object-cover" />
                  ) : (
                    <User size={14} className="md:w-4 md:h-4" />
                  )}
                </div>
                <div className="text-left hidden lg:block">
                  <p className={cn(
                    "text-[10px] font-bold leading-none mb-0.5 truncate max-w-[120px]",
                    userRole === 'warehouse' ? "text-red-700" : "text-slate-900"
                  )}>
                    {currentUser.displayName || 'User'}
                  </p>
                  <p className="text-[9px] font-medium text-slate-400 leading-none truncate max-w-[120px]">
                    {currentUser.email}
                  </p>
                </div>
              </div>
            )}

            <button 
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="md:hidden p-2 bg-slate-50 text-slate-600 rounded-lg active:scale-95 transition-all"
            >
              {isMenuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>

            <button 
              onClick={onRoleToggle}
              className={cn(
                "hidden sm:flex text-[8px] font-bold uppercase tracking-wider transition-all border px-3 py-1.5 rounded-lg items-center gap-1.5 active:scale-95",
                !currentUser 
                  ? "text-slate-500 hover:text-red-600 border-slate-200 bg-white hover:border-red-200" 
                  : "text-red-500 hover:text-red-600 border-red-100 bg-red-50 hover:bg-red-100"
              )}
            >
              {!currentUser ? (
                <>
                  <Lock size={10} />
                  <span>Login</span>
                </>
              ) : (
                <>
                  <LogOut size={10} />
                  <span>Logout</span>
                </>
              )}
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile Menu Overlay */}
      <AnimatePresence>
        {isMenuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMenuOpen(false)}
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[45] md:hidden"
            />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed top-0 right-0 h-full w-[280px] bg-white z-[50] shadow-2xl md:hidden flex flex-col"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                <span className="text-xs font-black text-slate-400 uppercase tracking-widest">Menu Navigasi</span>
                <button onClick={() => setIsMenuOpen(false)} className="p-2 text-slate-400 hover:text-slate-600">
                  <X size={20} />
                </button>
              </div>

              <div className="flex-grow p-4 space-y-2">
                <button
                  onClick={() => handleTabClick(userRole === 'sales' ? 'catalog' : 'admin')}
                  className={cn(
                    "w-full flex items-center justify-between p-4 rounded-2xl text-sm font-bold transition-all",
                    (currentTab === 'catalog' || currentTab === 'admin') 
                      ? "bg-red-50 text-red-600" 
                      : "text-slate-600 hover:bg-slate-50"
                  )}
                >
                  <span>{userRole === 'sales' ? 'Produk Katalog' : 'Admin Panel'}</span>
                  <ChevronRight size={16} className={cn((currentTab === 'catalog' || currentTab === 'admin') ? "opacity-100" : "opacity-0")} />
                </button>
                <button
                  onClick={() => handleTabClick('history')}
                  className={cn(
                    "w-full flex items-center justify-between p-4 rounded-2xl text-sm font-bold transition-all",
                    currentTab === 'history' 
                      ? "bg-red-50 text-red-600" 
                      : "text-slate-600 hover:bg-slate-50"
                  )}
                >
                  <span>{userRole === 'sales' ? 'Daftar Pesanan' : 'Proses Pesanan'}</span>
                  <ChevronRight size={16} className={cn(currentTab === 'history' ? "opacity-100" : "opacity-0")} />
                </button>
              </div>

              <div className="p-6 border-t border-slate-100 space-y-4">
                {currentUser && (
                  <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-2xl border border-slate-100">
                    <div className="w-10 h-10 rounded-xl bg-slate-200 flex items-center justify-center overflow-hidden shrink-0">
                      {currentUser.photoURL ? (
                        <img src={currentUser.photoURL} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <User size={20} className="text-slate-400" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">{currentUser.displayName || 'User'}</p>
                      <p className="text-[10px] text-slate-400 truncate">{currentUser.email}</p>
                    </div>
                  </div>
                )}
                <button
                  onClick={() => {
                    onRoleToggle();
                    setIsMenuOpen(false);
                  }}
                  className={cn(
                    "w-full py-4 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 transition-all",
                    !currentUser 
                      ? "bg-red-600 text-white shadow-lg shadow-red-100" 
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  )}
                >
                  {!currentUser ? <Lock size={16} /> : <LogOut size={16} />}
                  <span>{!currentUser ? 'Login Sekarang' : 'Keluar Sesi'}</span>
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
