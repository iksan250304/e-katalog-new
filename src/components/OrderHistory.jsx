import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { FileText, Clock, CheckCircle2, ChevronRight, Search, Calendar, X, Package, User, Phone, Truck, Trash2 } from 'lucide-react';
import { cn } from '../lib/utils.js';

export default function OrderHistory({ userRole = 'sales' }) {
  const [orders, setOrders] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [isUpdating, setIsUpdating] = useState(false);

  // --- AMBIL DATA DARI MYSQL ---
  const fetchOrders = async () => {
    try {
      const res = await fetch('http://localhost/sansico-medica-new/manage_orders.php?action=get_orders');
      const data = await res.json();
      setOrders(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Gagal memuat pesanan:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
    const interval = setInterval(fetchOrders, 30000);
    return () => clearInterval(interval);
  }, []);

  // --- UPDATE STATUS KE MYSQL ---
  const handleUpdateStatus = async (orderId, newStatus) => {
    setIsUpdating(true);
    try {
      const formData = new FormData();
      formData.append('id', orderId);
      formData.append('status', newStatus);

      const res = await fetch('http://localhost/sansico-medica-new/manage_orders.php?action=update_status', {
        method: 'POST',
        body: formData
      });
      const data = await res.json();

      if (data.status === 'success') {
        fetchOrders(); 
        setSelectedOrder(null);
      } else {
        alert(data.message);
      }
    } catch (err) {
      alert("Gagal update status.");
    } finally {
      setIsUpdating(false);
    }
  };

  // --- HAPUS PESANAN ---
  const handleDeleteOrder = async (orderId) => {
    if (!window.confirm("Apakah Anda yakin ingin menghapus pesanan ini? Data yang dihapus tidak bisa dikembalikan.")) return;
    
    setIsUpdating(true);
    try {
      const formData = new FormData();
      formData.append('id', orderId);

      const res = await fetch('http://localhost/sansico-medica-new/manage_orders.php?action=delete_order', {
        method: 'POST',
        body: formData
      });
      const data = await res.json();

      if (data.status === 'success') {
        fetchOrders();
        setSelectedOrder(null);
      } else {
        alert(data.message);
      }
    } catch (err) {
      alert("Gagal menghapus pesanan.");
    } finally {
      setIsUpdating(false);
    }
  };

  // --- KIRIM WHATSAPP (DIRECT) ---
  const handleSendToWhatsApp = (order) => {
    const items = Array.isArray(order.items) 
      ? order.items 
      : JSON.parse(order.detail_barang || '[]');

    const itemsText = items.map((item, index) => 
      `${index + 1}. *${item.name || item.productName}*%0A    Jml: ${item.quantity}x%0A    Sub: Rp ${Number(item.price * item.quantity).toLocaleString('id-ID')}`
    ).join('%0A%0A');

    const message = 
      `*SANSICO MEDICA - NOTIFIKASI PESANAN*%0A` +
      `--------------------------------------------%0A` +
      `*Pelanggan:* ${order.nama_pelanggan}%0A` +
      `*ID Order:* #${order.id}%0A%0A` +
      `*RINCIAN BARANG:*%0A${itemsText}%0A%0A` +
      `--------------------------------------------%0A` +
      `*Subtotal:* Rp ${Number(order.subtotal).toLocaleString('id-ID')}%0A` +
      `*Diskon:* ${order.diskon}%%0A` +
      `*TOTAL AKHIR: Rp ${Number(order.total).toLocaleString('id-ID')}*%0A%0A` +
      `Mohon tunggu konfirmasi selanjutnya dari tim kami. Terima kasih!`;

    const cleanPhone = order.no_wa.replace(/\D/g, '');
    const formattedPhone = cleanPhone.startsWith('0') ? '62' + cleanPhone.slice(1) : cleanPhone;

    window.location.href = `https://wa.me/${formattedPhone}?text=${message}`;
  };

  const getStatusDisplay = (status) => {
    const currentStatus = status ? status.toLowerCase().trim() : 'submitted';

    switch (currentStatus) {
      case 'completed':
      case 'selesai':
        return { 
          label: 'Pesanan Selesai & Telah Dikirim', 
          class: 'bg-emerald-50 text-emerald-600 border-emerald-100', 
          icon: <CheckCircle2 size={14} /> 
        };
      
      case 'submitted':
      case 'pending':
      default: 
        return { 
          label: 'Sedang Diproses oleh Warehouse', 
          class: 'bg-amber-50 text-amber-600 border-amber-100', 
          icon: <Clock size={14} /> 
        };
    }
  };

  const filteredOrders = orders.filter(o => {
    const matchesSearch = o.nama_pelanggan.toLowerCase().includes(search.toLowerCase()) ||
                         o.id.toString().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'all' || 
                         (statusFilter === 'submitted' && o.status !== 'completed') || 
                         (statusFilter === 'completed' && o.status === 'completed');
    return matchesSearch && matchesStatus;
  });

  const counts = {
    all: orders.length,
    submitted: orders.filter(o => o.status !== 'completed').length,
    completed: orders.filter(o => o.status === 'completed').length
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* HEADER & SEARCH */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 px-2 md:px-0">
        <div>
          <h2 className="text-xl md:text-2xl font-black text-slate-900 tracking-tight">
            {userRole === 'warehouse' || userRole === 'admin' ? 'Kelola Logistik Pengiriman' : 'Monitoring Pesanan'}
          </h2>
          <p className="text-xs md:text-sm text-slate-500 font-medium tracking-tight">Koordinasi real-time antara Sales dan Warehouse</p>
        </div>
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input
            type="text"
            placeholder="Cari nama atau ID pesanan..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-2xl text-sm outline-none focus:ring-4 focus:ring-red-500/5 transition-all shadow-sm"
          />
        </div>
      </div>

      {/* FILTER TABS */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 custom-scrollbar">
        {['all', 'submitted', 'completed'].map((f) => (
          <button
            key={f}
            onClick={() => setStatusFilter(f)}
            className={cn(
              "px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all whitespace-nowrap border flex items-center gap-2",
              statusFilter === f ? "bg-slate-900 text-white border-slate-900 shadow-lg" : "bg-white text-slate-500 border-slate-200 hover:border-slate-300"
            )}
          >
            {f === 'all' ? 'Riwayat Order' : f === 'submitted' ? 'Pesanan Masuk' : 'Selesai'}
            <span className={cn(
              "px-1.5 py-0.5 rounded-md text-[10px]",
              statusFilter === f ? "bg-white/20" : "bg-slate-100"
            )}>
              {counts[f]}
            </span>
          </button>
        ))}
      </div>

      {/* LIST ORDERS */}
      <div className="grid grid-cols-1 gap-4">
        {isLoading ? (
          <div className="py-20 text-center"><div className="w-10 h-10 border-4 border-t-red-600 rounded-full animate-spin mx-auto" /></div>
        ) : filteredOrders.map((order) => (
          <motion.div
            layout
            key={order.id}
            onClick={() => setSelectedOrder(order)}
            className="bg-white border border-slate-200 rounded-3xl p-5 md:p-7 hover:shadow-xl transition-all cursor-pointer group"
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="flex items-start gap-5">
                <div className={cn("p-4 rounded-2xl", order.status === 'completed' ? "bg-emerald-50 text-emerald-600" : "bg-amber-50 text-amber-600")}>
                  {order.status === 'completed' ? <CheckCircle2 size={28} /> : <Truck size={28} />}
                </div>
                <div>
                  <h4 className="text-xl font-black text-slate-900 mb-1">{order.nama_pelanggan}</h4>
                  <div className="flex items-center gap-3">
                     <span className={cn("px-2.5 py-1 text-[9px] font-black uppercase rounded-lg border", getStatusDisplay(order.status).class)}>
                      {getStatusDisplay(order.status).label}
                    </span>
                    <span className="text-xs font-bold text-slate-400">ID: #{order.id}</span>
                  </div>
                </div>
              </div>
              <div className="text-right">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Total Tagihan</p>
                <p className="text-2xl font-black text-slate-900">Rp {Number(order.total).toLocaleString('id-ID')}</p>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* DETAIL MODAL */}
      <AnimatePresence>
        {selectedOrder && (
          <div className="fixed inset-0 flex items-center justify-center z-[100] p-4 bg-slate-900/70 backdrop-blur-sm">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }} className="bg-white w-full max-w-2xl rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
              <div className="p-7 border-b flex justify-between items-center">
                <h3 className="font-black text-lg">Detail Dokumen Pesanan</h3>
                <button onClick={() => setSelectedOrder(null)}><X size={20} /></button>
              </div>

              <div className="p-8 overflow-y-auto space-y-7 custom-scrollbar">
                <div className={cn("p-5 rounded-3xl border flex items-center gap-5", getStatusDisplay(selectedOrder.status).class)}>
                  <div className="w-12 h-12 rounded-2xl bg-white/90 flex items-center justify-center shadow-sm">
                    {getStatusDisplay(selectedOrder.status).icon}
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-widest opacity-70">Posisi Alur Kerja</p>
                    <p className="text-base font-black leading-tight">{getStatusDisplay(selectedOrder.status).label}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-8 border-b pb-7">
                  <div className="space-y-1">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Info Pelanggan</p>
                    <p className="text-lg font-black text-slate-900">{selectedOrder.nama_pelanggan}</p>
                    <p className="text-sm text-slate-500">{selectedOrder.no_wa}</p>
                    
                    {/* TOMBOL WA DIRECT (KHUSUS SALES) */}
                    {userRole === 'sales' && (
                      <button 
                        onClick={() => handleSendToWhatsApp(selectedOrder)}
                        className="flex items-center gap-2 mt-2 px-4 py-2 bg-emerald-50 text-emerald-700 rounded-xl text-xs font-bold border border-emerald-100 hover:bg-emerald-100 transition-colors"
                      >
                        <Phone size={14} /> Kirim Nota ke WA
                      </button>
                    )}
                  </div>
                  <div className="text-right space-y-1">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Waktu Masuk</p>
                    <p className="text-sm font-bold text-slate-800">{new Date(selectedOrder.created_at).toLocaleString('id-ID')}</p>
                  </div>
                </div>

                <div className="space-y-4">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Daftar Barang Keluar</p>
                  <div className="border rounded-3xl overflow-hidden">
                    <table className="w-full text-left">
                      <thead className="bg-slate-50 border-b">
                        <tr className="text-[10px] font-bold text-slate-400 uppercase">
                          <th className="px-6 py-4">Item</th>
                          <th className="px-6 py-4 text-center">Qty</th>
                          <th className="px-6 py-4 text-right">Nilai</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-50">
                        {selectedOrder.items && selectedOrder.items.map((item, idx) => (
                          <tr key={idx}>
                            <td className="px-6 py-4 font-black text-slate-900 text-sm">{item.name || item.productName}</td>
                            <td className="px-6 py-4 text-center font-bold text-slate-500 text-sm">{item.quantity}x</td>
                            <td className="px-6 py-4 text-right font-black text-slate-900 text-sm">Rp {Number(item.price * item.quantity).toLocaleString('id-ID')}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="bg-slate-900 rounded-3xl p-6 text-white flex justify-between items-center shadow-xl">
                  <span className="font-black uppercase text-sm tracking-widest">Total Akhir</span>
                  <span className="text-3xl font-black">Rp {Number(selectedOrder.total).toLocaleString('id-ID')}</span>
                </div>
              </div>

              {/* ACTION FOOTER */}
              <div className="p-7 border-t bg-slate-50 flex gap-4">
                {(userRole === 'admin' || userRole === 'warehouse') && selectedOrder.status !== 'completed' && (
                  <button 
                    onClick={() => handleUpdateStatus(selectedOrder.id, 'completed')}
                    disabled={isUpdating}
                    className="flex-1 py-4 bg-emerald-600 text-white font-black rounded-2xl shadow-lg hover:bg-emerald-700 active:scale-95 transition-all flex items-center justify-center gap-2"
                  >
                    {isUpdating ? <div className="w-5 h-5 border-2 border-t-white rounded-full animate-spin" /> : <>Selesaikan Pengiriman</>}
                  </button>
                )}

                {(
                  (userRole === 'admin') || 
                  (userRole === 'sales' && selectedOrder.status !== 'completed')
                ) && (
                  <button 
                    onClick={() => handleDeleteOrder(selectedOrder.id)}
                    disabled={isUpdating}
                    className="flex-1 py-4 bg-red-50 text-red-600 border border-red-100 font-black rounded-2xl hover:bg-red-100 active:scale-95 transition-all flex items-center justify-center gap-2"
                  >
                    <Trash2 size={20} /> Hapus Pesanan
                  </button>
                )}

                <button 
                  onClick={() => setSelectedOrder(null)} 
                  className={cn(
                    "px-10 py-4 bg-slate-200 text-slate-600 font-black rounded-2xl hover:bg-slate-300",
                    ((userRole === 'sales' || userRole === 'warehouse') && selectedOrder.status === 'completed') && "flex-1"
                  )}
                >
                  Tutup
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}