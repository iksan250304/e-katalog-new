import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Lock, X, ShieldCheck, AlertCircle, User, Chrome, Mail, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { cn } from '../lib/utils.js';
import { auth, sendPasswordResetEmail } from '../firebase.js';

export default function LoginModal({ isOpen, onClose, onLoginSuccess, onGoogleLogin }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [isResetMode, setIsResetMode] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetSent, setResetSent] = useState(false);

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
      if (err.code === 'auth/operation-not-allowed') {
        setError('Metode login ini belum diaktifkan di Firebase Console.');
      } else if (err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
        setError('Username atau password salah.');
      } else if (err.code === 'custom/admin-exists') {
        setError(err.message);
      } else {
        setError(err.message || 'Gagal masuk. Silakan coba lagi.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      // If user enters 'admin', we target the recovery email specifically
      const targetEmail = resetEmail.toLowerCase() === 'admin' ? 'designsansico@gmail.com' : resetEmail;
      await sendPasswordResetEmail(auth, targetEmail);
      setResetSent(true);
    } catch (err) {
      if (err.code === 'auth/user-not-found') {
        setError('Email tidak terdaftar.');
      } else if (err.code === 'auth/invalid-email') {
        setError('Format email tidak valid.');
      } else {
        setError('Gagal mengirim email reset. Silakan coba lagi.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleClick = async () => {
    setError(null);
    setIsGoogleLoading(true);
    try {
      await onGoogleLogin();
      onClose();
    } catch (err) {
      if (err.code === 'auth/popup-closed-by-user') {
        // Just ignore or set a mild message
        console.log('User closed the popup');
      } else if (err.code === 'auth/operation-not-allowed') {
        setError('Google Login belum diaktifkan di Firebase Console.');
      } else {
        setError('Gagal masuk dengan Google.');
      }
    } finally {
      setIsGoogleLoading(false);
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
                  {isResetMode ? <Mail size={32} /> : <ShieldCheck size={32} />}
                </div>
                
                <div className="space-y-2">
                  <h2 className="text-2xl font-black text-slate-900 tracking-tight">
                    {isResetMode ? "Reset Password" : "Warehouse Access"}
                  </h2>
                  {isResetMode && (
                    <p className="text-xs text-slate-500 font-medium max-w-[250px] mx-auto">
                      Masukkan email Anda untuk menerima link konfirmasi reset password.
                    </p>
                  )}
                </div>

                {!isResetMode ? (
                  <form onSubmit={handleSubmit} className="w-full space-y-4">
                    <div className="space-y-2 text-left">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">
                        Username
                      </label>
                      <div className="relative">
                        <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                        <input
                          autoFocus
                          type="text"
                          value={username}
                          onChange={(e) => {
                            setUsername(e.target.value);
                            setError(null);
                          }}
                          className={cn(
                            "w-full pl-12 pr-4 py-4 bg-slate-50 border rounded-2xl outline-none transition-all font-medium",
                            error 
                              ? "border-red-200 ring-4 ring-red-500/10" 
                              : "border-slate-200 focus:border-red-500 focus:ring-4 focus:ring-red-500/10"
                          )}
                          placeholder="Username"
                        />
                      </div>
                    </div>

                    <div className="space-y-2 text-left">
                      <div className="flex items-center justify-between ml-1">
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                          Password
                        </label>
                        <button 
                          type="button"
                          onClick={() => {
                            setIsResetMode(true);
                            setError(null);
                          }}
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
                          onChange={(e) => {
                            setPassword(e.target.value);
                            setError(null);
                          }}
                          className={cn(
                            "w-full pl-12 pr-4 py-4 bg-slate-50 border rounded-2xl outline-none transition-all font-medium",
                            error 
                              ? "border-red-200 ring-4 ring-red-500/10" 
                              : "border-slate-200 focus:border-red-500 focus:ring-4 focus:ring-red-500/10"
                          )}
                          placeholder="••••••••"
                        />
                      </div>
                      {error && (
                        <motion.p 
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          className="text-[10px] font-bold text-red-500 uppercase tracking-wider flex items-center gap-1 ml-1"
                        >
                          <AlertCircle size={12} /> {error}
                        </motion.p>
                      )}
                    </div>

                    <button
                      disabled={isLoading || isGoogleLoading || !username || !password}
                      type="submit"
                      className={cn(
                        "w-full py-4 rounded-2xl font-bold text-white transition-all shadow-lg active:scale-[0.98] flex items-center justify-center gap-2",
                        isLoading || isGoogleLoading || !username || !password
                          ? "bg-slate-200 text-slate-400 cursor-not-allowed shadow-none"
                          : "bg-red-600 hover:bg-red-700 shadow-red-200"
                      )}
                    >
                      {isLoading ? (
                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      ) : (
                        "Verifikasi & Masuk"
                      )}
                    </button>
                  </form>
                ) : (
                  <div className="w-full space-y-6">
                    {resetSent ? (
                      <motion.div 
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="bg-emerald-50 border border-emerald-100 rounded-2xl p-6 text-center space-y-4"
                      >
                        <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
                          <CheckCircle2 size={24} />
                        </div>
                        <div className="space-y-1">
                          <h4 className="text-sm font-bold text-emerald-900">Email Terkirim!</h4>
                          <p className="text-xs text-emerald-700">
                            Link reset password telah dikirim ke email Anda. Silakan cek inbox atau folder spam.
                          </p>
                        </div>
                        <button 
                          onClick={() => {
                            setIsResetMode(false);
                            setResetSent(false);
                            setResetEmail('');
                          }}
                          className="w-full py-3 bg-emerald-600 text-white font-bold rounded-xl text-xs uppercase tracking-widest hover:bg-emerald-700 transition-all"
                        >
                          Kembali ke Login
                        </button>
                      </motion.div>
                    ) : (
                      <form onSubmit={handleResetPassword} className="w-full space-y-4">
                        <div className="space-y-2 text-left">
                          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">
                            Email Pemulihan
                          </label>
                          <div className="relative">
                            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                            <input
                              autoFocus
                              type="text"
                              value={resetEmail}
                              onChange={(e) => {
                                setResetEmail(e.target.value);
                                setError(null);
                              }}
                              className={cn(
                                "w-full pl-12 pr-4 py-4 bg-slate-50 border rounded-2xl outline-none transition-all font-medium",
                                error 
                                  ? "border-red-200 ring-4 ring-red-500/10" 
                                  : "border-slate-200 focus:border-amber-500 focus:ring-4 focus:ring-amber-500/10"
                              )}
                              placeholder="Ketik 'admin' atau email Anda"
                            />
                          </div>
                          {error && (
                            <motion.p 
                              initial={{ opacity: 0, x: -10 }}
                              animate={{ opacity: 1, x: 0 }}
                              className="text-[10px] font-bold text-red-500 uppercase tracking-wider flex items-center gap-1 ml-1"
                            >
                              <AlertCircle size={12} /> {error}
                            </motion.p>
                          )}
                        </div>

                        <button
                          disabled={isLoading || !resetEmail}
                          type="submit"
                          className={cn(
                            "w-full py-4 rounded-2xl font-bold text-white transition-all shadow-lg active:scale-[0.98] flex items-center justify-center gap-2",
                            isLoading || !resetEmail
                              ? "bg-slate-200 text-slate-400 cursor-not-allowed shadow-none"
                              : "bg-amber-600 hover:bg-amber-700 shadow-amber-200"
                          )}
                        >
                          {isLoading ? (
                            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          ) : (
                            "Kirim Link Konfirmasi"
                          )}
                        </button>

                        <button 
                          type="button"
                          onClick={() => {
                            setIsResetMode(false);
                            setError(null);
                          }}
                          className="w-full flex items-center justify-center gap-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest hover:text-slate-600 transition-colors"
                        >
                          <ArrowLeft size={12} /> Kembali ke Login
                        </button>
                      </form>
                    )}
                  </div>
                )}

                {!isResetMode && (
                  <>
                    <div className="w-full flex items-center gap-4">
                      <div className="h-px flex-grow bg-slate-100" />
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Atau Masuk Sebagai Sales</span>
                      <div className="h-px flex-grow bg-slate-100" />
                    </div>

                    <button
                      onClick={handleGoogleClick}
                      disabled={isLoading || isGoogleLoading}
                      className={cn(
                        "w-full py-4 rounded-2xl font-bold transition-all shadow-lg active:scale-[0.98] flex items-center justify-center gap-3 border-2",
                        isGoogleLoading
                          ? "bg-slate-50 text-slate-400 border-slate-100 cursor-not-allowed"
                          : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50 hover:border-slate-300 shadow-slate-100"
                      )}
                    >
                      {isGoogleLoading ? (
                        <div className="w-5 h-5 border-2 border-slate-300 border-t-slate-600 rounded-full animate-spin" />
                      ) : (
                        <>
                          <Chrome size={20} className="text-blue-500" />
                          <span>Masuk dengan Google</span>
                        </>
                      )}
                    </button>
                  </>
                )}

                <div className="w-full pt-4 border-t border-slate-100">
                  <p className="text-[10px] text-center text-slate-400 font-bold uppercase tracking-widest">
                    Sansico Medica Security System
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
