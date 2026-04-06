import { ShoppingBag, Trash2, Plus, Minus, Send, X, CheckCircle2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils.js';
import { useState } from 'react';
import { db, collection, addDoc, serverTimestamp, handleFirestoreError, OperationType } from '../firebase.js';

export default function OrderDraft({
  items,
  onUpdateQuantity,
  onRemoveItem,
  onClearOrder,
  onClose,
  isMobile = false
}) {
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [discount, setDiscount] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [error, setError] = useState(null);

  const discountValue = typeof discount === 'string' ? (parseInt(discount) || 0) : discount;
  const subtotal = items.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
  const discountAmount = (subtotal * discountValue) / 100;
  const totalPrice = subtotal - discountAmount;

  const handleSubmit = async () => {
    if (!customerName) {
      setError('Mohon isi nama pelanggan');
      setTimeout(() => setError(null), 3000);
      return;
    }
    
    setIsSubmitting(true);
    setError(null);
    
    try {
      // 1. Save to Firestore
      const orderData = {
        customerName,
        customerPhone,
        notes,
        discount: discountValue,
        items: items.map(item => ({
          productId: item.productId,
          productName: item.product.name,
          quantity: item.quantity,
          price: item.product.price
        })),
        subtotal,
        discountAmount,
        total: totalPrice,
        createdAt: serverTimestamp(),
        status: 'submitted'
      };

      await addDoc(collection(db, 'orders'), orderData);

      // 2. Generate WhatsApp message
      const orderDetails = items.map(item => 
        `- ${item.product.name} (${item.quantity}x) @ Rp ${item.product.price.toLocaleString('id-ID')}`
      ).join('\n');
      
      const message = `*HALO ${customerName.toUpperCase()}*\n` +
        `Berikut adalah rincian pesanan Anda di *Sansico Medica*:\n\n` +
        `*Item:*\n${orderDetails}\n\n` +
        `*Subtotal:* Rp ${subtotal.toLocaleString('id-ID')}\n` +
        `*Diskon:* ${discountValue}% (-Rp ${discountAmount.toLocaleString('id-ID')})\n` +
        `*TOTAL:* Rp ${totalPrice.toLocaleString('id-ID')}\n\n` +
        `*Catatan:* ${notes || '-'}\n\n` +
        `_Terima kasih telah mempercayai kami._`;

      const encodedMessage = encodeURIComponent(message);
      
      // Clean customer phone number (Recipient)
      let cleanCustomerPhone = customerPhone.replace(/\D/g, '');
      
      if (cleanCustomerPhone) {
        // Ensure it starts with 62
        if (cleanCustomerPhone.startsWith('0')) {
          cleanCustomerPhone = '62' + cleanCustomerPhone.substring(1);
        } else if (!cleanCustomerPhone.startsWith('62')) {
          cleanCustomerPhone = '62' + cleanCustomerPhone;
        }

        const whatsappUrl = `https://api.whatsapp.com/send?phone=${cleanCustomerPhone}&text=${encodedMessage}`;
        window.open(whatsappUrl, '_blank');
      }

      setIsSuccess(true);
      setTimeout(() => {
        onClearOrder();
        onClose();
        setIsSuccess(false);
        setCustomerName('');
        setCustomerPhone('');
        setNotes('');
      }, 2000);

    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'orders');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-white shadow-2xl">
      <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-red-600 text-white rounded-lg">
            <ShoppingBag size={20} />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">Draft Pesanan</h2>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
              {items.length} Item Terpilih
            </p>
          </div>
        </div>
        <button 
          onClick={onClose}
          className="p-2 hover:bg-slate-200 rounded-full transition-colors text-slate-400 hover:text-slate-600"
        >
          <X size={20} />
        </button>
      </div>

      <div className="flex-grow overflow-y-auto p-6 space-y-6 custom-scrollbar">
        {isSuccess ? (
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="h-full flex flex-col items-center justify-center text-center space-y-4 py-20"
          >
            <div className="w-20 h-20 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center shadow-inner">
              <CheckCircle2 size={40} />
            </div>
            <div className="space-y-1">
              <h3 className="text-xl font-bold text-slate-900">Pesanan Berhasil!</h3>
              <p className="text-sm text-slate-500 font-medium">Data pesanan sedang di proses oleh tim gudang.</p>
            </div>
          </motion.div>
        ) : items.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center space-y-4 opacity-50">
            <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center text-slate-300">
              <ShoppingBag size={32} />
            </div>
            <div>
              <p className="text-slate-500 font-medium">Belum ada item pesanan</p>
              <p className="text-xs text-slate-400">Pilih produk dari katalog untuk memulai</p>
            </div>
          </div>
        ) : (
          <>
            <div className="space-y-4">
              <AnimatePresence mode="popLayout">
                {items.map((item) => (
                  <motion.div
                    key={item.productId}
                    layout
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="flex gap-4 p-3 bg-slate-50 rounded-xl border border-slate-100 group"
                  >
                    <div className="flex-grow min-w-0">
                      <h4 className="text-sm font-bold text-slate-800 truncate leading-tight mb-1">
                        {item.product.name}
                      </h4>
                      <p className="text-[11px] font-mono text-red-600 font-bold mb-2">
                        Rp {item.product.price.toLocaleString('id-ID')}
                      </p>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-lg p-1">
                          <button 
                            onClick={() => onUpdateQuantity(item.productId, -1)}
                            className="p-1 hover:bg-slate-50 rounded text-slate-500"
                          >
                            <Minus size={12} />
                          </button>
                          <span className="w-8 text-center text-xs font-bold text-slate-700">
                            {item.quantity}
                          </span>
                          <button 
                            onClick={() => onUpdateQuantity(item.productId, 1)}
                            className="p-1 hover:bg-slate-50 rounded text-slate-500"
                          >
                            <Plus size={12} />
                          </button>
                        </div>
                        <button 
                          onClick={() => onRemoveItem(item.productId)}
                          className="p-2 text-slate-300 hover:text-red-500 transition-colors"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>

            <div className="space-y-4 pt-4 border-t border-slate-100">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Nama Pelanggan</label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Contoh: RS Medika Jaya"
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition-all"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">No. WA Pelanggan</label>
                  <input
                    type="text"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="628..."
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition-all"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Diskon (%)</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={discount}
                  onFocus={(e) => e.target.select()}
                  onBlur={() => {
                    if (discount === '') setDiscount(0);
                  }}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === '') {
                      setDiscount('');
                    } else {
                      const num = parseInt(val);
                      if (!isNaN(num)) {
                        setDiscount(Math.min(100, Math.max(0, num)));
                      }
                    }
                  }}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition-all"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Catatan Tambahan</label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Instruksi pengiriman, diskon khusus, dll..."
                  rows={3}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition-all resize-none"
                />
              </div>
            </div>
          </>
        )}
      </div>

      {items.length > 0 && !isSuccess && (
        <div className="p-6 bg-slate-50 border-t border-slate-100 space-y-4">
          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                className="p-3 bg-red-50 border border-red-100 text-red-600 text-xs font-bold rounded-xl text-center"
              >
                {error}
              </motion.div>
            )}
          </AnimatePresence>
          <div className="space-y-1">
            {discountValue > 0 && (
              <>
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>Subtotal</span>
                  <span className="font-mono">Rp {subtotal.toLocaleString('id-ID')}</span>
                </div>
                <div className="flex items-center justify-between text-xs text-emerald-600">
                  <span>Diskon ({discountValue}%)</span>
                  <span className="font-mono">-Rp {discountAmount.toLocaleString('id-ID')}</span>
                </div>
              </>
            )}
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-500">Total Estimasi</span>
              <span className="text-2xl font-black text-slate-900">
                Rp {totalPrice.toLocaleString('id-ID')}
              </span>
            </div>
          </div>
          
          <button
            onClick={handleSubmit}
            disabled={items.length === 0 || isSubmitting}
            className={cn(
              "w-full py-4 rounded-xl font-bold text-sm uppercase tracking-widest flex items-center justify-center gap-3 transition-all duration-300 shadow-lg",
              items.length === 0 || isSubmitting
                ? "bg-slate-200 text-slate-400 cursor-not-allowed shadow-none"
                : "bg-red-600 text-white hover:bg-red-700 active:scale-[0.98] shadow-red-200"
            )}
          >
            {isSubmitting ? (
              <>
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                  className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full"
                />
                Mengirim...
              </>
            ) : (
              <>
                <Send size={18} />
                Simpan & Kirim Pesanan
              </>
            )}
          </button>
          
          <button 
            onClick={onClearOrder}
            className="w-full py-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest hover:text-red-500 transition-colors"
          >
            Batalkan Semua
          </button>
        </div>
      )}
    </div>
  );
}
