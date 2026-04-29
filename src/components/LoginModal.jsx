import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Lock, X, ShieldCheck, AlertCircle, User, KeyRound, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { cn } from '../lib/utils.js';

export default function LoginModal({ isOpen, onClose, onLoginSuccess, onResetPassword }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  
  // States khusus Reset Password (MySQL)
  const [isResetMode, setIsResetMode] = useState(false);
  const [jawaban, setJawaban] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [resetSuccess, setResetSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      await onLoginSuccess(username, password);
      setUsername('');
      setPassword('');
      onClose();
    } catch (err) {
      setError(err.message || 'Gagal masuk. Silakan coba lagi.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const result = await onResetPassword(username, jawaban, newPassword);
      if (result.success) {
        setResetSuccess(true);
      } else {
        setError(result.message);
      }
    } catch (err) {
      setError("Gagal menghubungi server.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-[60]"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md bg-white rounded-3xl shadow-2xl z-[70] overflow-hidden"
          >
            <div className="relative p-8">
              <button 
                onClick={onClose}
                className="absolute top-6 right-6 p-2 text-slate-400 hover:bg-slate-100 rounded-full transition-colors"
              >
                <X size={20} />
              </button>

              <div className="flex flex-col items-center text-center space-y-6">
                <div className={cn(
                  "w-16 h-16 rounded-2xl flex items-center justify-center shadow-inner transition-colors",
                  isResetMode ? "bg-amber-50 text-amber-600" : "bg-red-50 text-red-600"
                )}>
                  {isResetMode ? <KeyRound size={32} /> : <ShieldCheck size={32} />}
                </div>
                
                <div className="space-y-2">
                  <h2 className="text-2xl font-black text-slate-900 tracking-tight">
                    {isResetMode ? "Reset Password" : "Secure System Access"}
                  </h2>
                  <p className="text-xs text-slate-500 font-medium px-4">
                    {isResetMode 
                      ? "Verifikasi identitas Anda dengan jawaban keamanan yang sudah didaftarkan." 
                      : "Silakan masuk untuk mengakses sistem sesuai peran Anda sebagai Admin atau Sales."}
                  </p>
                </div>

                {!isResetMode ? (
                  <form onSubmit={handleSubmit} className="w-full space-y-4">
                    <div className="space-y-2 text-left">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Username</label>
                      <div className="relative">
                        <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                        <input
                          autoFocus
                          type="text"
                          value={username}
                          onChange={(e) => { setUsername(e.target.value); setError(null); }}
                          className="w-full pl-12 pr-4 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:border-red-500 focus:ring-4 focus:ring-red-500/10 transition-all font-medium"
                          placeholder="admin"
                        />
                      </div>
                    </div>

                    <div className="space-y-2 text-left">
                      <div className="flex items-center justify-between ml-1">
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Password</label>
                        <button 
                          type="button"
                          onClick={() => { setIsResetMode(true); setError(null); }}
                          className="text-[10px] font-bold text-red-600 uppercase tracking-widest hover:underline"
                        >
                          Lupa Password?
                        </button>
                      </div>
                      <div className="relative">
                        <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                        <input
                          type="password"
                          value={password}
                          onChange={(e) => { setPassword(e.target.value); setError(null); }}
                          className="w-full pl-12 pr-4 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:border-red-500 focus:ring-4 focus:ring-red-500/10 transition-all font-medium"
                          placeholder="••••••••"
                        />
                      </div>
                      {error && (
                        <p className="text-[10px] font-bold text-red-500 uppercase tracking-wider flex items-center gap-1 ml-1">
                          <AlertCircle size={12} /> {error}
                        </p>
                      )}
                    </div>

                    <button
                      disabled={isLoading || !username || !password}
                      type="submit"
                      className={cn(
                        "w-full py-4 rounded-2xl font-bold text-white transition-all shadow-lg active:scale-[0.98] flex items-center justify-center gap-2",
                        isLoading || !username || !password ? "bg-slate-200 text-slate-400" : "bg-red-600 hover:bg-red-700 shadow-red-200"
                      )}
                    >
                      {isLoading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : "Verifikasi & Masuk"}
                    </button>
                  </form>
                ) : (
                  <div className="w-full">
                    {resetSuccess ? (
                      <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-6 text-center space-y-4">
                        <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
                          <CheckCircle2 size={24} />
                        </div>
                        <p className="text-xs font-bold text-emerald-700">Password berhasil diperbarui! Silakan login kembali.</p>
                        <button 
                          onClick={() => { setIsResetMode(false); setResetSuccess(false); setPassword(''); }}
                          className="w-full py-3 bg-emerald-600 text-white font-bold rounded-xl text-xs uppercase tracking-widest hover:bg-emerald-700 transition-all"
                        >
                          Ke Halaman Login
                        </button>
                      </div>
                    ) : (
                      <form onSubmit={handleResetSubmit} className="w-full space-y-4">
                        <div className="space-y-1 text-left">
                           <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Username Admin</label>
                           <input
                             type="text"
                             value={username}
                             onChange={(e) => setUsername(e.target.value)}
                             className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-amber-500 transition-all text-sm"
                             placeholder="Ketik username admin"
                           />
                        </div>
                        <div className="space-y-1 text-left">
                           <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Jawaban Keamanan</label>
                           <input
                             type="text"
                             value={jawaban}
                             onChange={(e) => setJawaban(e.target.value)}
                             className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-amber-500 transition-all text-sm"
                             placeholder="Apa jawaban rahasia Anda?"
                           />
                        </div>
                        <div className="space-y-1 text-left">
                           <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Password Baru</label>
                           <input
                             type="password"
                             value={newPassword}
                             onChange={(e) => setNewPassword(e.target.value)}
                             className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-amber-500 transition-all text-sm"
                             placeholder="••••••••"
                           />
                        </div>

                        {error && <p className="text-[10px] font-bold text-red-500 flex items-center gap-1"><AlertCircle size={12} /> {error}</p>}

                        <button
                          disabled={isLoading || !username || !jawaban || !newPassword}
                          type="submit"
                          className="w-full py-4 bg-amber-600 hover:bg-amber-700 text-white rounded-2xl font-bold shadow-lg shadow-amber-100 transition-all flex items-center justify-center"
                        >
                          {isLoading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : "Update Password"}
                        </button>

                        <button 
                          type="button"
                          onClick={() => { setIsResetMode(false); setError(null); }}
                          className="w-full flex items-center justify-center gap-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest hover:text-slate-600 transition-colors"
                        >
                          <ArrowLeft size={12} /> Kembali ke Login
                        </button>
                      </form>
                    )}
                  </div>
                )}

                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest pt-4 border-t border-slate-100 w-full">
                  Sansico Medica Security System
                </p>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}