import React, { useState, useEffect } from 'react';
import { 
  Radar, 
  Plus, 
  Trash2, 
  RefreshCw, 
  Settings, 
  Monitor, 
  Cpu, 
  Activity, 
  CheckCircle, 
  XCircle,
  AlertTriangle,
  Info
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';

const API_BASE = 'http://localhost:8207/api';

// --- Types ---
const deviceSchema = z.object({
  ip: z.string().ip({ message: "请输入有效的 IP 地址" }),
  model: z.string().min(1, "型号不能为空"),
});

// --- Components ---

const Modal = ({ isOpen, onClose, onConfirm, title, children, type = 'info', confirmText = '确定', cancelText = '取消' }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="glass-card w-full max-w-md rounded-2xl overflow-hidden"
      >
        <div className="p-6">
          <div className="flex items-center gap-3 mb-4">
            {type === 'warning' && <AlertTriangle className="text-yellow-500" />}
            {type === 'info' && <Info className="text-blue-500" />}
            {type === 'error' && <XCircle className="text-red-500" />}
            <h3 className="text-xl font-bold text-slate-100">{title}</h3>
          </div>
          <div className="text-slate-300">
            {children}
          </div>
          <div className="flex justify-end gap-3 mt-8">
            <button 
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-slate-700 hover:bg-slate-600 transition-colors text-slate-100"
            >
              {cancelText}
            </button>
            <button 
              onClick={() => {
                if (onConfirm) onConfirm();
                else onClose();
              }}
              className={`px-4 py-2 rounded-lg transition-colors text-white font-medium ${type === 'warning' ? 'bg-red-600 hover:bg-red-500' : 'bg-primary-600 hover:bg-primary-500'}`}
            >
              {confirmText}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

const Toast = ({ message, type = 'success', onClose }) => {
  useEffect(() => {
    const timer = setTimeout(onClose, 3000);
    return () => clearTimeout(timer);
  }, [onClose]);

  const icons = {
    success: <CheckCircle className="text-green-500" />,
    error: <XCircle className="text-red-500" />,
    info: <Info className="text-blue-500" />
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 50, x: -50 }}
      animate={{ opacity: 1, y: 0, x: 0 }}
      exit={{ opacity: 0, scale: 0.5 }}
      className="fixed bottom-8 left-8 z-[100] glass-card px-6 py-4 rounded-xl flex items-center gap-4 shadow-2xl border-l-4 border-l-primary-500"
    >
      {icons[type]}
      <span className="text-slate-100 font-medium">{message}</span>
    </motion.div>
  );
};

function App() {
  const [devices, setDevices] = useState([]);
  const [isScanning, setIsScanning] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [modal, setModal] = useState({ isOpen: false, title: '', message: '', type: 'info', onConfirm: null });

  const { register, handleSubmit, reset, formState: { errors } } = useForm({
    resolver: zodResolver(deviceSchema)
  });

  const addToast = (message, type = 'success') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
  };

  const removeToast = (id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  const fetchDevices = async () => {
    try {
      const res = await axios.get(`${API_BASE}/devices`);
      setDevices(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleScan = async () => {
    setIsScanning(true);
    addToast('正在扫描设备...', 'info');
    try {
      const res = await axios.post(`${API_BASE}/scan`);
      setDevices(res.data.devices);
      addToast(`扫描完成，发现 ${res.data.count} 个设备`, 'success');
    } catch (err) {
      addToast('扫描失败，请检查网络连接', 'error');
    } finally {
      setIsScanning(false);
    }
  };

  const handleManualAdd = async (data) => {
    try {
      const res = await axios.post(`${API_BASE}/devices/manual`, data);
      setDevices(prev => [...prev, res.data.device]);
      reset();
      addToast('设备添加成功', 'success');
    } catch (err) {
      addToast(err.response?.data?.error || '添加失败', 'error');
    }
  };

  const handleDelete = (mac) => {
    setModal({
      isOpen: true,
      title: '确认删除',
      message: '确定要移除该设备吗？',
      type: 'warning',
      onConfirm: async () => {
        try {
          await axios.delete(`${API_BASE}/devices/${mac}`);
          setDevices(prev => prev.filter(d => d.mac !== mac));
          addToast('设备已移除', 'success');
        } catch (err) {
          addToast('移除失败', 'error');
        }
        setModal(prev => ({ ...prev, isOpen: false }));
      }
    });
  };

  useEffect(() => {
    fetchDevices();
    const interval = setInterval(fetchDevices, 5000);
    return () => clearInterval(interval);
  }, []);

  return (
    <>
      {/* Explicit Top Drag Region for macOS hiddenInset */}
      <div className="fixed top-0 left-0 right-0 h-8 drag-region z-50 pointer-events-none" />
      
      <div className="min-h-screen w-full flex flex-col p-6 md:p-10 max-w-7xl mx-auto pt-10 md:pt-14">
        {/* Header (Now correctly spaced below the drag region) */}
        <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-12">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-primary-500/20">
            <Radar className="text-white w-8 h-8" />
          </div>
          <div>
            <h1 className="text-3xl font-black tracking-tight text-white mb-1">设备发现工具</h1>
            <p className="text-slate-400 font-medium">Device Discovery Tool v1.0</p>
          </div>
        </div>

        <div className="flex gap-4 w-full md:w-auto no-drag">
          <button 
            onClick={handleScan}
            disabled={isScanning}
            className={`flex-1 md:flex-none flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-bold transition-all ${
              isScanning 
              ? 'bg-slate-700 text-slate-400 cursor-not-allowed' 
              : 'bg-primary-600 hover:bg-primary-500 text-white shadow-lg shadow-primary-500/30'
            }`}
          >
            <RefreshCw className={`w-5 h-5 ${isScanning ? 'animate-spin' : ''}`} />
            {isScanning ? '扫描中...' : '开始扫描'}
          </button>
        </div>
      </header>

      <main className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Manual Add Card */}
        <section className="lg:col-span-1">
          <div className="glass-card p-8 rounded-3xl h-full sticky top-10">
            <div className="flex items-center gap-3 mb-8">
              <Plus className="text-primary-400 w-6 h-6" />
              <h2 className="text-xl font-bold">手动添加设备</h2>
            </div>

            <form onSubmit={handleSubmit(handleManualAdd)} className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-slate-400 mb-2 ml-1">IP 地址</label>
                <input 
                  {...register('ip')}
                  placeholder="192.168.1.100"
                  className={`w-full bg-slate-800/50 border ${errors.ip ? 'border-red-500/50' : 'border-slate-700'} rounded-xl px-4 py-3 text-white placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-primary-500/50 transition-all`}
                />
                {errors.ip && <p className="text-red-400 text-xs mt-2 ml-1">{errors.ip.message}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-400 mb-2 ml-1">设备型号</label>
                <input 
                  {...register('model')}
                  placeholder="例如: 智能网关 L1"
                  className={`w-full bg-slate-800/50 border ${errors.model ? 'border-red-500/50' : 'border-slate-700'} rounded-xl px-4 py-3 text-white placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-primary-500/50 transition-all`}
                />
                {errors.model && <p className="text-red-400 text-xs mt-2 ml-1">{errors.model.message}</p>}
              </div>

              <button 
                type="submit"
                className="w-full py-4 rounded-xl bg-slate-100 text-slate-900 font-black hover:bg-white transition-all transform active:scale-[0.98]"
              >
                添加设备
              </button>
            </form>
          </div>
        </section>

        {/* Device List Section */}
        <section className="lg:col-span-2">
          <div className="glass-card rounded-3xl overflow-hidden min-h-[600px] flex flex-col">
            <div className="p-8 border-b border-white/5 flex justify-between items-center">
              <div className="flex items-center gap-3">
                <Monitor className="text-primary-400 w-6 h-6" />
                <h2 className="text-xl font-bold">发现的设备 ({devices.length})</h2>
              </div>
              <Activity className={`${devices.length > 0 ? 'text-green-500' : 'text-slate-600'} animate-pulse`} />
            </div>

            <div className="flex-1 p-4 md:p-8 overflow-x-auto">
              {devices.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-slate-500 py-20">
                  <div className="w-20 h-20 rounded-full bg-slate-800 flex items-center justify-center mb-6">
                    <Monitor className="w-10 h-10 opacity-30" />
                  </div>
                  <p className="text-lg font-medium">暂未发现设备</p>
                  <p className="text-sm mt-2">点击“开始扫描”尝试自动发现</p>
                </div>
              ) : (
                <div className="space-y-4">
                  <AnimatePresence>
                    {devices.map((device) => (
                      <motion.div 
                        key={device.mac}
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        className="group flex flex-col md:flex-row items-start md:items-center gap-4 md:gap-8 p-6 rounded-2xl bg-white/5 hover:bg-white/10 border border-transparent hover:border-white/10 transition-all"
                      >
                        <div className="w-12 h-12 rounded-xl bg-slate-800 flex items-center justify-center group-hover:bg-primary-500/20 group-hover:text-primary-400 transition-colors">
                          <Cpu className="w-6 h-6" />
                        </div>

                        <div className="flex-1 min-w-0">
                          <h3 className="font-bold text-lg text-white mb-1 truncate">{device.model}</h3>
                          <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-400">
                             <span className="flex items-center gap-1"><Info size={14}/> {device.ip}</span>
                             <span className="flex items-center gap-1 font-mono uppercase text-xs opacity-60">{device.mac}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-6 w-full md:w-auto justify-between md:justify-end">
                           <button 
                            onClick={() => handleDelete(device.mac)}
                            className="p-3 rounded-xl hover:bg-red-500/20 text-slate-500 hover:text-red-400 transition-all border border-transparent hover:border-red-500/20"
                           >
                            <Trash2 size={20} />
                           </button>
                        </div>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* Overlays */}
      <AnimatePresence>
        {toasts.map(toast => (
          <Toast key={toast.id} {...toast} onClose={() => removeToast(toast.id)} />
        ))}
      </AnimatePresence>

      <Modal 
        isOpen={modal.isOpen} 
        onClose={() => setModal(prev => ({ ...prev, isOpen: false }))} 
        onConfirm={() => {
          if (modal.onConfirm) modal.onConfirm();
        }}
        title={modal.title}
        type={modal.type}
        confirmText="确认移除"
      >
        <p>{modal.message}</p>
      </Modal>

      <footer className="mt-auto pt-10 text-center text-slate-600 text-sm">
        <p>© 2026 Antigravity Device Discovery Tool. All rights reserved.</p>
      </footer>
    </div>
    </>
  );
}

export default App;
