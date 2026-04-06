import { useState, useEffect } from 'react';
import { db, collection, query, orderBy, onSnapshot, handleFirestoreError, OperationType, updateDoc, doc, serverTimestamp, deleteDoc } from '../firebase.js';
import { motion, AnimatePresence } from 'motion/react';
import { FileText, Clock, CheckCircle2, ChevronRight, Search, Calendar, X, CheckCircle, Trash2 } from 'lucide-react';
import { cn } from '../lib/utils.js';

export default function OrderHistory({ userRole = 'sales' }) {
  const [orders, setOrders] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [isUpdating, setIsUpdating] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editedItems, setEditedItems] = useState([]);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  useEffect(() => {
    const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const orderList = [];
      snapshot.forEach((doc) => {
        orderList.push({ id: doc.id, ...doc.data() });
      });
      setOrders(orderList);
      setIsLoading(false);
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, 'orders');
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleUpdateStatus = async (orderId, newStatus) => {
    setIsUpdating(true);
    try {
      const updateData = { status: newStatus };
      if (newStatus === 'completed') {
        updateData.completedAt = serverTimestamp();
      }
      
      // If we were editing, save the items too
      if (isEditing && editedItems.length > 0) {
        updateData.items = editedItems;
        // Recalculate total if items changed
        const subtotal = editedItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        const discountAmount = selectedOrder?.discount ? (subtotal * selectedOrder.discount / 100) : 0;
        updateData.subtotal = subtotal;
        updateData.discountAmount = discountAmount;
        updateData.total = subtotal - discountAmount;
      }

      await updateDoc(doc(db, 'orders', orderId), updateData);
      
      if (selectedOrder && selectedOrder.id === orderId) {
        setSelectedOrder({ 
          ...selectedOrder, 
          ...updateData,
          completedAt: newStatus === 'completed' ? { toDate: () => new Date() } : selectedOrder.completedAt 
        });
      }
      setIsEditing(false);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `orders/${orderId}`);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleUpdateItems = async () => {
    if (!selectedOrder) return;
    setIsUpdating(true);
    try {
      const subtotal = editedItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
      const discountAmount = selectedOrder.discount ? (subtotal * selectedOrder.discount / 100) : 0;
      const total = subtotal - discountAmount;

      const updateData = {
        items: editedItems,
        subtotal,
        discountAmount,
        total
      };

      await updateDoc(doc(db, 'orders', selectedOrder.id), updateData);
      setSelectedOrder({ ...selectedOrder, ...updateData });
      setIsEditing(false);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `orders/${selectedOrder.id}`);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleDeleteOrder = async (orderId) => {
    setIsDeleting(true);
    try {
      await deleteDoc(doc(db, 'orders', orderId));
      setSelectedOrder(null);
      setShowDeleteConfirm(false);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `orders/${orderId}`);
    } finally {
      setIsDeleting(false);
    }
  };

  const filteredOrders = orders.filter(o => {
    const matchesSearch = o.customerName.toLowerCase().includes(search.toLowerCase()) ||
                         o.id.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'all' || o.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const getStatusDisplay = (status) => {
    switch (status) {
      case 'submitted':
        return {
          label: 'Sedang di proses oleh tim gudang',
          class: 'bg-amber-50 text-amber-600 border-amber-100',
          icon: <Clock size={10} />
        };
      case 'completed':
        return {
          label: 'Selesai',
          class: 'bg-emerald-50 text-emerald-600 border-emerald-100',
          icon: <CheckCircle2 size={10} />
        };
      default:
        return {
          label: status,
          class: 'bg-slate-50 text-slate-600 border-slate-100',
          icon: <Clock size={10} />
        };
    }
  };

  const counts = {
    all: orders.length,
    submitted: orders.filter(o => o.status === 'submitted').length,
    completed: orders.filter(o => o.status === 'completed').length
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 px-2 md:px-0">
        <div>
          <h2 className="text-xl md:text-2xl font-black text-slate-900 tracking-tight">
            {userRole === 'warehouse' ? 'Kelola Pesanan' : 'Daftar Pesanan'}
          </h2>
          <p className="text-xs md:text-sm text-slate-500">
            {userRole === 'warehouse' 
              ? 'Kelola dan selesaikan pesanan dari tim sales' 
              : 'Pantau status pesanan yang telah dikirim'}
          </p>
        </div>
        
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input
            type="text"
            placeholder="Cari nama pelanggan..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-red-500/20 focus:border-red-500 outline-none transition-all shadow-sm"
          />
        </div>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-2 custom-scrollbar">
        <button
          onClick={() => setStatusFilter('all')}
          className={cn(
            "px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all whitespace-nowrap border flex items-center gap-2",
            statusFilter === 'all' 
              ? "bg-slate-900 text-white border-slate-900 shadow-lg shadow-slate-200" 
              : "bg-white text-slate-500 border-slate-200 hover:border-slate-300"
          )}
        >
          Semua Pesanan
          <span className={cn(
            "px-1.5 py-0.5 rounded-md text-[10px]",
            statusFilter === 'all' ? "bg-white/20 text-white" : "bg-slate-100 text-slate-500"
          )}>
            {counts.all}
          </span>
        </button>
        <button
          onClick={() => setStatusFilter('submitted')}
          className={cn(
            "px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all whitespace-nowrap border flex items-center gap-2",
            statusFilter === 'submitted' 
              ? "bg-amber-600 text-white border-amber-600 shadow-lg shadow-amber-100" 
              : "bg-white text-slate-500 border-slate-200 hover:border-amber-200"
          )}
        >
          Pesanan Masuk
          <span className={cn(
            "px-1.5 py-0.5 rounded-md text-[10px]",
            statusFilter === 'submitted' ? "bg-white/20 text-white" : "bg-amber-50 text-amber-600"
          )}>
            {counts.submitted}
          </span>
        </button>
        <button
          onClick={() => setStatusFilter('completed')}
          className={cn(
            "px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all whitespace-nowrap border flex items-center gap-2",
            statusFilter === 'completed' 
              ? "bg-emerald-600 text-white border-emerald-600 shadow-lg shadow-emerald-100" 
              : "bg-white text-slate-500 border-slate-200 hover:border-emerald-200"
          )}
        >
          Selesai
          <span className={cn(
            "px-1.5 py-0.5 rounded-md text-[10px]",
            statusFilter === 'completed' ? "bg-white/20 text-white" : "bg-emerald-50 text-emerald-600"
          )}>
            {counts.completed}
          </span>
        </button>
      </div>

      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-20 space-y-4">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
            className="w-10 h-10 border-4 border-slate-200 border-t-red-600 rounded-full"
          />
          <p className="text-slate-400 font-medium animate-pulse">Memuat riwayat pesanan...</p>
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center space-y-4 shadow-sm">
          <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center text-slate-300 mx-auto">
            <FileText size={32} />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900">Belum Ada Pesanan</h3>
            <p className="text-sm text-slate-500">Pesanan yang Anda buat akan muncul di sini.</p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          <AnimatePresence mode="popLayout">
            {filteredOrders.map((order) => {
              const statusInfo = getStatusDisplay(order.status);
              return (
                <motion.div
                  key={order.id}
                  layout
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  onClick={() => setSelectedOrder(order)}
                  className="bg-white border border-slate-200 rounded-2xl p-4 md:p-6 hover:shadow-md transition-all group cursor-pointer"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 md:gap-6">
                    <div className="flex items-start gap-3 md:gap-4">
                      <div className={cn(
                        "p-2.5 md:p-3 rounded-xl transition-colors shrink-0",
                        order.status === 'completed' 
                          ? "bg-emerald-50 text-emerald-600" 
                          : "bg-amber-50 text-amber-600"
                      )}>
                        {order.status === 'completed' ? <CheckCircle2 size={20} className="md:w-6 md:h-6" /> : <Clock size={20} className="md:w-6 md:h-6" />}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2 mb-1">
                          <h4 className="text-base md:text-lg font-bold text-slate-900 truncate">{order.customerName}</h4>
                          <span className={cn(
                            "w-fit px-2 py-0.5 text-[9px] md:text-[10px] font-bold uppercase rounded-full flex items-center gap-1 border",
                            statusInfo.class
                          )}>
                            {statusInfo.icon} {statusInfo.label}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 md:gap-x-4 gap-y-1 text-[10px] md:text-xs text-slate-500 font-medium">
                          <span className="flex items-center gap-1">
                            <FileText size={10} className="md:w-3 md:h-3" /> ID: {order.id.substring(0, 8)}...
                          </span>
                          <span className="flex items-center gap-1">
                            <Calendar size={10} className="md:w-3 md:h-3" /> {order.createdAt?.toDate().toLocaleDateString('id-ID', { 
                              day: 'numeric', 
                              month: 'short', 
                              year: 'numeric'
                            })}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between md:justify-end gap-4 md:gap-8 border-t md:border-t-0 pt-3 md:pt-0">
                      <div className="text-left md:text-right">
                        <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-0.5 md:mb-1">Total Pesanan</p>
                        <p className="text-lg md:text-xl font-black text-slate-900">
                          Rp {order.total.toLocaleString('id-ID')}
                        </p>
                      </div>
                      <button className="p-2 bg-slate-50 text-slate-400 rounded-lg group-hover:bg-slate-900 group-hover:text-white transition-all active:scale-95">
                        <ChevronRight size={18} className="md:w-5 md:h-5" />
                      </button>
                    </div>
                  </div>
                  
                  <div className="mt-4 md:mt-6 pt-4 md:pt-6 border-t border-slate-50 flex flex-wrap gap-1.5 md:gap-2">
                    {order.items.slice(0, 2).map((item, idx) => (
                      <span key={idx} className="px-2 md:px-3 py-1 md:py-1.5 bg-slate-50 text-slate-600 text-[10px] md:text-[11px] font-bold rounded-lg border border-slate-100 truncate max-w-[150px]">
                        {item.productName} ({item.quantity}x)
                      </span>
                    ))}
                    {order.items.length > 2 && (
                      <span className="px-2 md:px-3 py-1 md:py-1.5 bg-slate-50 text-slate-400 text-[10px] md:text-[11px] font-bold rounded-lg border border-slate-100">
                        +{order.items.length - 2} item lainnya
                      </span>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      {/* Order Detail Modal */}
      <AnimatePresence>
        {selectedOrder && (
          <div className="fixed inset-0 flex items-center justify-center z-[100] p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedOrder(null)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative bg-white w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-red-600 text-white rounded-lg">
                    <FileText size={20} />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">Detail Pesanan</h3>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">ID: {selectedOrder.id}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {userRole === 'warehouse' && (
                    <button
                      onClick={() => setShowDeleteConfirm(true)}
                      className="p-2 hover:bg-red-50 rounded-full transition-colors text-red-400 hover:text-red-600"
                      title="Hapus Pesanan"
                    >
                      <Trash2 size={20} />
                    </button>
                  )}
                  <button 
                    onClick={() => setSelectedOrder(null)}
                    className="p-2 hover:bg-slate-200 rounded-full transition-colors text-slate-400 hover:text-slate-600"
                  >
                    <X size={20} />
                  </button>
                </div>
              </div>

              <div className="flex-grow overflow-y-auto p-8 space-y-8 custom-scrollbar">
                {/* Status Section */}
                <div className={cn(
                  "p-4 rounded-2xl border flex items-center gap-4",
                  getStatusDisplay(selectedOrder.status).class
                )}>
                  <div className="w-10 h-10 rounded-xl bg-white/50 flex items-center justify-center">
                    {getStatusDisplay(selectedOrder.status).icon}
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider opacity-60">Status Pesanan</p>
                    <p className="text-sm font-bold">{getStatusDisplay(selectedOrder.status).label}</p>
                  </div>
                </div>

                {/* Customer Info */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-1">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Pelanggan</p>
                    <p className="text-base font-bold text-slate-900">{selectedOrder.customerName}</p>
                    <p className="text-sm text-slate-500">{selectedOrder.customerPhone || 'Tidak ada nomor telepon'}</p>
                  </div>
                  <div className="space-y-1 md:text-right">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Tanggal Pesanan</p>
                    <p className="text-base font-bold text-slate-900">
                      {selectedOrder.createdAt?.toDate().toLocaleDateString('id-ID', { 
                        day: 'numeric', 
                        month: 'long', 
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </p>
                    {selectedOrder.status === 'completed' && selectedOrder.completedAt && (
                      <div className="mt-2 pt-2 border-t border-slate-100">
                        <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest flex items-center justify-end gap-1">
                          <CheckCircle size={10} /> Selesai Pada
                        </p>
                        <p className="text-xs font-bold text-emerald-700">
                          {selectedOrder.completedAt?.toDate().toLocaleDateString('id-ID', { 
                            day: 'numeric', 
                            month: 'long', 
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Items Table */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Rincian Item</p>
                    {userRole === 'warehouse' && selectedOrder.status === 'submitted' && !isEditing && (
                      <button 
                        onClick={() => {
                          setIsEditing(true);
                          setEditedItems([...selectedOrder.items]);
                        }}
                        className="text-[10px] font-bold text-red-600 uppercase tracking-widest hover:underline"
                      >
                        Edit Item
                      </button>
                    )}
                  </div>
                  <div className="border border-slate-100 rounded-2xl overflow-x-auto custom-scrollbar">
                    <table className="w-full text-left border-collapse min-w-[500px]">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-100">
                           <th className="px-4 py-3 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Item</th>
                          <th className="px-4 py-3 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-center">Qty</th>
                          <th className="px-4 py-3 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-right">Harga</th>
                          <th className="px-4 py-3 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-right">Subtotal</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-50">
                        {(isEditing ? editedItems : selectedOrder.items).map((item, idx) => (
                          <tr key={idx} className="text-sm">
                            <td className="px-4 py-3 font-bold text-slate-900">{item.productName}</td>
                            <td className="px-4 py-3 text-center text-slate-600">
                              {isEditing ? (
                                <div className="flex items-center justify-center gap-2">
                                  <button 
                                    type="button"
                                    onClick={() => {
                                      setEditedItems(prev => {
                                        const newItems = [...prev];
                                        if (newItems[idx].quantity > 1) {
                                          newItems[idx].quantity--;
                                        }
                                        return newItems;
                                      });
                                    }}
                                    className="w-6 h-6 rounded-md bg-slate-100 flex items-center justify-center hover:bg-slate-200 active:scale-90 transition-transform"
                                  >
                                    -
                                  </button>
                                  <span className="w-8 text-center font-bold">{item.quantity}</span>
                                  <button 
                                    type="button"
                                    onClick={() => {
                                      setEditedItems(prev => {
                                        const newItems = [...prev];
                                        newItems[idx].quantity++;
                                        return newItems;
                                      });
                                    }}
                                    className="w-6 h-6 rounded-md bg-slate-100 flex items-center justify-center hover:bg-slate-200 active:scale-90 transition-transform"
                                  >
                                    +
                                  </button>
                                </div>
                              ) : (
                                `${item.quantity}x`
                              )}
                            </td>
                            <td className="px-4 py-3 text-right text-slate-600 font-mono">Rp {item.price.toLocaleString('id-ID')}</td>
                            <td className="px-4 py-3 text-right font-bold text-slate-900 font-mono">Rp {(item.price * item.quantity).toLocaleString('id-ID')}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Summary */}
                <div className="bg-slate-50 rounded-2xl p-6 space-y-3">
                  <div className="flex justify-between text-sm text-slate-500">
                    <span>Subtotal</span>
                    <span className="font-mono">
                      Rp {(isEditing ? editedItems.reduce((sum, item) => sum + (item.price * item.quantity), 0) : (selectedOrder.subtotal || selectedOrder.total)).toLocaleString('id-ID')}
                    </span>
                  </div>
                  {selectedOrder.discountAmount && selectedOrder.discountAmount > 0 && (
                    <div className="flex justify-between text-sm text-emerald-600">
                      <span>Diskon ({selectedOrder.discount}%)</span>
                      <span className="font-mono">-Rp {selectedOrder.discountAmount.toLocaleString('id-ID')}</span>
                    </div>
                  )}
                  <div className="pt-3 border-t border-slate-200 flex justify-between items-center">
                    <span className="font-bold text-slate-900">Total Akhir</span>
                    <span className="text-xl font-black text-red-600">Rp {selectedOrder.total.toLocaleString('id-ID')}</span>
                  </div>
                </div>

                {/* Notes */}
                {selectedOrder.notes && (
                  <div className="space-y-2">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Catatan</p>
                    <div className="p-4 bg-amber-50 border border-amber-100 rounded-xl text-sm text-amber-800 italic">
                      "{ selectedOrder.notes }"
                    </div>
                  </div>
                )}
              </div>

              <div className="p-6 bg-slate-50 border-t border-slate-100 flex gap-3">
                {isEditing ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setIsEditing(false);
                        setEditedItems([]);
                      }}
                      className="flex-1 py-3 px-4 rounded-xl border border-slate-200 text-slate-600 font-bold text-sm hover:bg-slate-50 active:scale-95 transition-all"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      onClick={handleUpdateItems}
                      disabled={isUpdating}
                      className="flex-1 py-3 px-4 rounded-xl bg-slate-900 text-white font-bold text-sm hover:bg-slate-800 active:scale-95 transition-all shadow-lg shadow-slate-200 disabled:opacity-50"
                    >
                      {isUpdating ? 'Menyimpan...' : 'Simpan Perubahan'}
                    </button>
                  </>
                ) : (
                  <>
                    {userRole === 'warehouse' && selectedOrder.status === 'submitted' && (
                      <button 
                        type="button"
                        onClick={() => handleUpdateStatus(selectedOrder.id, 'completed')}
                        disabled={isUpdating}
                        className="flex-1 py-3 bg-emerald-600 text-white font-bold rounded-xl hover:bg-emerald-700 active:scale-95 transition-all shadow-lg shadow-emerald-100 flex items-center justify-center gap-2 disabled:opacity-50"
                      >
                        {isUpdating ? (
                          <motion.div
                            animate={{ rotate: 360 }}
                            transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                            className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full"
                          />
                        ) : (
                          <CheckCircle2 size={18} />
                        )}
                        Kelola & Selesaikan Pesanan
                      </button>
                    )}
                    <button 
                      type="button"
                      onClick={() => setSelectedOrder(null)}
                      className={cn(
                        "py-3 font-bold rounded-xl transition-all active:scale-95",
                        userRole === 'warehouse' && selectedOrder.status === 'submitted'
                          ? "px-6 bg-slate-200 text-slate-600 hover:bg-slate-300"
                          : "w-full bg-slate-900 text-white hover:bg-slate-800 shadow-lg"
                      )}
                    >
                      Tutup Detail
                    </button>
                  </>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {showDeleteConfirm && selectedOrder && (
          <div className="fixed inset-0 flex items-center justify-center z-[110] p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowDeleteConfirm(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative bg-white w-full max-w-md rounded-3xl shadow-2xl p-8 text-center space-y-6"
            >
              <div className="w-20 h-20 bg-red-50 text-red-600 rounded-full flex items-center justify-center mx-auto">
                <Trash2 size={40} />
              </div>
              <div className="space-y-2">
                <h3 className="text-xl font-bold text-slate-900">Hapus Pesanan?</h3>
                <p className="text-slate-500">
                  Apakah Anda yakin ingin menghapus pesanan dari <span className="font-bold text-slate-900">{selectedOrder.customerName}</span>? Tindakan ini tidak dapat dibatalkan.
                </p>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  className="flex-1 py-3 px-4 rounded-xl border border-slate-200 text-slate-600 font-bold text-sm hover:bg-slate-50 active:scale-95 transition-all"
                >
                  Batal
                </button>
                <button
                  onClick={() => handleDeleteOrder(selectedOrder.id)}
                  disabled={isDeleting}
                  className="flex-1 py-3 px-4 rounded-xl bg-red-600 text-white font-bold text-sm hover:bg-red-700 active:scale-95 transition-all shadow-lg shadow-red-100 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isDeleting ? (
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                      className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full"
                    />
                  ) : (
                    <Trash2 size={16} />
                  )}
                  Hapus Sekarang
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
