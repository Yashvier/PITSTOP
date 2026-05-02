'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { 
  Plus, 
  Trash2, 
  Bell, 
  ExternalLink, 
  TrendingDown, 
  TrendingUp,
  Mail, 
  AlertCircle,
  X,
  RefreshCw,
  Trophy,
  Activity,
  Package,
  Search,
  LayoutDashboard,
  Car,
  Settings,
  LogOut,
  ChevronRight,
  Info
} from 'lucide-react';

interface PriceHistory {
  id: string;
  price: number;
  timestamp: string;
}

interface TrackedItem {
  id: string;
  name: string;
  query: string;
  threshold: number;
  lastPrice: number | null;
  emailEnabled: boolean;
  targetEmail: string | null;
  history: PriceHistory[];
}

interface Notification {
  id: string;
  message: string;
  item: TrackedItem;
  createdAt: string;
}

// Custom Toast Component
const NotificationToast = ({ notification, onDismiss }: { notification: Notification; onDismiss: (id: string) => void }) => {
  useEffect(() => {
    const timer = setTimeout(() => onDismiss(notification.id), 5000);
    return () => clearTimeout(timer);
  }, [notification.id, onDismiss]);

  return (
    <div className="toast">
      <div className="logo-box" style={{ width: '40px', height: '40px', borderRadius: '10px' }}>
        <Bell size={20} color="white" />
      </div>
      <div className="flex-1">
        <div className="flex justify-between items-start mb-1">
          <p style={{ fontSize: '10px', fontWeight: 900, color: '#FF6B00', textTransform: 'uppercase', letterSpacing: '1px' }}>Deal Alert</p>
          <X size={14} className="cursor-pointer" onClick={() => onDismiss(notification.id)} style={{ color: '#555' }} />
        </div>
        <p className="text-white font-bold text-sm" style={{ lineHeight: '1.2' }}>{notification.message}</p>
        <p style={{ fontSize: '10px', color: '#555', marginTop: '4px' }}>Just now • Pitstop Engine</p>
      </div>
    </div>
  );
};

// Custom SVG Price Chart
const PriceChart = ({ data }: { data: PriceHistory[] }) => {
  if (!data || data.length < 2) {
    return (
      <div className="chart-placeholder">
        <Car style={{ opacity: 0.05 }} size={60} strokeWidth={1} />
        <p style={{ position: 'absolute', fontSize: '9px', color: '#444', fontWeight: 800 }}>INSUFFICIENT DATA</p>
      </div>
    );
  }

  const prices = data.map(d => d.price);
  const min = Math.min(...prices) * 0.95;
  const max = Math.max(...prices) * 1.05;
  const range = max - min;
  
  const width = 300;
  const height = 120;
  
  const points = data.map((d, i) => {
    const x = (i / (data.length - 1)) * width;
    const y = height - ((d.price - min) / range) * height;
    return `${x},${y}`;
  }).join(' ');

  const areaPoints = `0,${height} ${points} ${width},${height}`;

  return (
    <div className="chart-placeholder">
      <svg width="100%" height="100%" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" style={{ display: 'block' }}>
        <defs>
          <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FF6B00" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#FF6B00" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={areaPoints} fill="url(#chartGradient)" />
        <polyline
          fill="none"
          stroke="#FF6B00"
          strokeWidth="3"
          strokeLinejoin="round"
          strokeLinecap="round"
          points={points}
          style={{ filter: 'drop-shadow(0 4px 8px rgba(255,107,0,0.5))' }}
        />
        {data.map((d, i) => (
          <circle 
            key={i} 
            cx={(i / (data.length - 1)) * width} 
            cy={height - ((d.price - min) / range) * height} 
            r="4" 
            fill="#FF6B00" 
            stroke="#060607" 
            strokeWidth="2" 
          />
        ))}
      </svg>
    </div>
  );
};

export default function Dashboard() {
  const [items, setItems] = useState<TrackedItem[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [activeToasts, setActiveToasts] = useState<Notification[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard');

  const [newItem, setNewItem] = useState({
    name: '',
    url: '',
    threshold: '',
    targetEmail: '',
    emailEnabled: true
  });

  const [settings, setSettings] = useState({
    emailNotifications: true,
    scanFrequency: 'Every 24 hours'
  });

  const [collectionFilter, setCollectionFilter] = useState('');
  const [collectionSort, setCollectionSort] = useState('newest');

  const fetchData = useCallback(async () => {
    try {
      const [itemsRes, notifRes, settingsRes] = await Promise.all([
        fetch('/api/items'),
        fetch('/api/notifications'),
        fetch('/api/settings')
      ]);
      const itemsData = await itemsRes.json();
      const notifData = await notifRes.json();
      const settingsData = await settingsRes.json();
      
      // Check for new notifications to show toasts
      if (notifData.length > notifications.length) {
        const newOnes = notifData.filter((n: Notification) => !notifications.find(prev => prev.id === n.id));
        setActiveToasts(prev => [...prev, ...newOnes]);
      }
      
      setItems(itemsData);
      setNotifications(notifData);
      setSettings(settingsData);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setIsLoading(false);
    }
  }, [notifications]);

  useEffect(() => {
    fetchData();
    // Poll for notifications every 30 seconds
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, [fetchData]);

  // Save settings when they change
  useEffect(() => {
    if (isLoading) return;
    const saveSettings = async () => {
      try {
        await fetch('/api/settings', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(settings)
        });
      } catch (error) {
        console.error('Error saving settings:', error);
      }
    };
    const debounce = setTimeout(saveSettings, 1000);
    return () => clearTimeout(debounce);
  }, [settings, isLoading]);

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/items', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newItem)
      });
      if (res.ok) {
        setIsModalOpen(false);
        setNewItem({ name: '', url: '', threshold: '', targetEmail: '', emailEnabled: true });
        fetchData();
      }
    } catch (error) {
      console.error('Error adding item:', error);
    }
  };

  const handleDeleteItem = async (id: string) => {
    if (!confirm('Are you sure you want to stop tracking this asset?')) return;
    try {
      await fetch(`/api/items/${id}`, { method: 'DELETE' });
      fetchData();
    } catch (error) {
      console.error('Error deleting item:', error);
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await fetch('/api/cron');
      fetchData();
    } catch (error) {
      console.error('Error refreshing prices:', error);
    } finally {
      setIsRefreshing(false);
    }
  };

  const markAsRead = async (id: string) => {
    try {
      await fetch('/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
      });
      setNotifications(prev => prev.filter(n => n.id !== id));
      setActiveToasts(prev => prev.filter(n => n.id !== id));
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  return (
    <div className="app-container">
      {/* SIDEBAR */}
      <aside className="sidebar lg-flex">
        <div className="logo-container">
          <div className="logo-box">
            <Trophy color="white" size={24} />
          </div>
          <h1 className="text-2xl font-black tracking-tighter text-white" style={{ fontFamily: 'var(--font-heading)' }}>PITSTOP</h1>
        </div>

        <nav className="nav-links">
          <div className={`nav-item ${activeTab === 'dashboard' ? 'active' : ''}`} onClick={() => setActiveTab('dashboard')}>
            <LayoutDashboard size={20} />
            <span>Dashboard</span>
          </div>
          <div className={`nav-item ${activeTab === 'collection' ? 'active' : ''}`} onClick={() => setActiveTab('collection')}>
            <Package size={20} />
            <span>Collection</span>
          </div>
          <div className={`nav-item ${activeTab === 'market' ? 'active' : ''}`} onClick={() => setActiveTab('market')}>
            <Activity size={20} />
            <span>Market Live</span>
          </div>
          <div className={`nav-item ${activeTab === 'alerts' ? 'active' : ''}`} onClick={() => setActiveTab('alerts')}>
            <div style={{ position: 'relative' }}>
              <Bell size={20} />
              {notifications.length > 0 && (
                <div style={{ position: 'absolute', top: -4, right: -4, width: 8, height: 8, background: '#FF6B00', borderRadius: '50%', border: '2px solid var(--bg-side)' }}></div>
              )}
            </div>
            <span>Alerts</span>
          </div>
          <div className={`nav-item ${activeTab === 'settings' ? 'active' : ''}`} onClick={() => setActiveTab('settings')}>
            <Settings size={20} />
            <span>Settings</span>
          </div>
        </nav>

        <div className="user-profile">
          <div className="w-10 h-10 rounded-full bg-[#FF6B00] flex items-center justify-center text-white font-black" style={{ boxShadow: '0 0 15px var(--accent-glow)' }}>Y</div>
          <div className="flex-1">
            <p className="text-sm font-bold text-white">Yashvier</p>
            <p style={{ fontSize: '9px', color: '#555', textTransform: 'uppercase', fontWeight: 900, letterSpacing: '0.5px' }}>Premium Founder</p>
          </div>
          <LogOut size={18} className="cursor-pointer" style={{ color: '#444' }} />
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="main-content">
        {/* TOP BAR */}
        <header className="top-bar">
          <div className="search-container">
            <Search style={{ position: 'absolute', left: '18px', top: '50%', transform: 'translateY(-50%)', color: '#666' }} size={20} />
            <input 
              type="text" 
              placeholder="Search assets, marketplaces, or series..." 
              className="search-input"
            />
          </div>

          <div className="flex items-center gap-6">
            <button 
              onClick={handleRefresh}
              className="refresh-btn"
              style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--glass-border)', padding: '12px', borderRadius: '16px', cursor: 'pointer', transition: 'all 0.3s ease' }}
            >
              <RefreshCw size={20} className={`${isRefreshing ? 'animate-spin' : ''}`} style={{ color: isRefreshing ? '#FF6B00' : '#888' }} />
            </button>
            <button 
              onClick={() => setIsModalOpen(true)}
              className="btn-primary"
            >
              <Plus size={18} strokeWidth={3} />
              <span>Track New Asset</span>
            </button>
          </div>
        </header>

        {/* CONTENT SWITCHER */}
        <div className="content-padding animate-fade">
          {activeTab === 'dashboard' && (
            <>
              {/* Stats Grid */}
              <div className="stats-grid">
                <div className="premium-card">
                  <p style={{ fontSize: '10px', fontWeight: 900, color: '#555', textTransform: 'uppercase', letterSpacing: '1.5px', marginBottom: '12px' }}>Net Asset Value</p>
                  <h2 className="text-4xl font-black text-white" style={{ fontFamily: 'var(--font-heading)' }}>
                    ₹{items.reduce((acc, i) => acc + (i.lastPrice || 0), 0).toLocaleString()}
                  </h2>
                  <div className="flex items-center gap-2" style={{ marginTop: '12px', fontSize: '11px', color: '#10b981', fontWeight: 800 }}>
                    <div style={{ padding: '4px', background: 'rgba(16, 185, 129, 0.1)', borderRadius: '6px' }}>
                      <TrendingUp size={14} />
                    </div>
                    <span>+5.2% SINCE LAST SCAN</span>
                  </div>
                </div>

                <div className="premium-card">
                  <p style={{ fontSize: '10px', fontWeight: 900, color: '#555', textTransform: 'uppercase', letterSpacing: '1.5px', marginBottom: '12px' }}>Active Scanners</p>
                  <h2 className="text-4xl font-black text-white" style={{ fontFamily: 'var(--font-heading)' }}>{items.length}</h2>
                  <div className="flex items-center gap-2" style={{ marginTop: '12px', fontSize: '11px', color: '#FF6B00', fontWeight: 800 }}>
                    <Activity size={14} />
                    <span>SYSTEMS NOMINAL</span>
                  </div>
                </div>

                <div className="premium-card" style={{ background: 'linear-gradient(165deg, rgba(255, 107, 0, 0.1) 0%, rgba(255, 107, 0, 0.02) 100%)' }}>
                  <p style={{ fontSize: '10px', fontWeight: 900, color: '#FF6B00', textTransform: 'uppercase', letterSpacing: '1.5px', marginBottom: '12px' }}>Latest Intelligence</p>
                  <h2 className="text-xl font-bold text-white">
                    {notifications[0]?.message.split(':')[1]?.trim() || 'No Recent Deals'}
                  </h2>
                  <div className="flex items-center gap-2" style={{ marginTop: '12px', fontSize: '11px', color: notifications.length > 0 ? '#10b981' : '#555', fontWeight: 800 }}>
                    {notifications.length > 0 ? <TrendingDown size={14} /> : <Activity size={14} />}
                    <span>{notifications.length > 0 ? 'NEW DEAL DETECTED' : 'SYSTEM SCANNING...'}</span>
                  </div>
                </div>
              </div>

              {/* Activity Summary Bar */}
              <div className="premium-card mb-12 flex items-center justify-between" style={{ padding: '20px 40px', background: 'rgba(255,255,255,0.02)' }}>
                <div className="flex items-center gap-10">
                  <div className="flex flex-col">
                    <span style={{ fontSize: '9px', color: '#555', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '1px' }}>Engine Status</span>
                    <span className="text-white text-xs font-bold flex items-center gap-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-[#10b981]"></div>
                      Operational
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <span style={{ fontSize: '9px', color: '#555', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '1px' }}>Last Global Scan</span>
                    <span className="text-white text-xs font-bold">14m ago</span>
                  </div>
                  <div className="flex flex-col">
                    <span style={{ fontSize: '9px', color: '#555', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '1px' }}>Database Health</span>
                    <span className="text-white text-xs font-bold">99.9%</span>
                  </div>
                </div>
                <div className="flex gap-2">
                  {items.slice(0, 5).map(item => (
                    <div key={item.id} className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center" title={item.name}>
                      <Car size={14} style={{ color: item.lastPrice && item.lastPrice <= item.threshold ? '#FF6B00' : '#333' }} />
                    </div>
                  ))}
                </div>
              </div>

              {/* Cards Grid */}
              <div className="cards-grid">
                {isLoading ? (
                  <div style={{ textAlign: 'center', padding: '100px 0', width: '100%', gridColumn: '1 / -1' }}>
                    <RefreshCw size={40} className="animate-spin mb-4" style={{ color: '#FF6B00', margin: '0 auto' }} />
                    <p style={{ color: '#555', textTransform: 'uppercase', fontWeight: 900, letterSpacing: '3px', fontSize: '12px' }}>Synchronizing Market Intelligence...</p>
                  </div>
                ) : items.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '120px 0', border: '2px dashed var(--glass-border)', borderRadius: '40px', gridColumn: '1 / -1' }}>
                    <Package size={48} style={{ color: '#333', marginBottom: '24px' }} />
                    <h3 className="text-white mb-2 text-2xl font-black">No assets tracked</h3>
                    <p style={{ color: '#555', marginBottom: '32px' }}>Start monitoring Hot Wheels prices across India.</p>
                    <button onClick={() => setIsModalOpen(true)} className="btn-primary" style={{ margin: '0 auto' }}>Initialize Collection</button>
                  </div>
                ) : (
                  items.map(item => (
                    <div key={item.id} className="premium-card">
                      <div className="flex justify-between items-center mb-6">
                        <div style={{ background: 'rgba(255,255,255,0.05)', padding: '6px 12px', borderRadius: '10px', border: '1px solid var(--glass-border)' }}>
                          <span style={{ fontSize: '9px', fontWeight: 900, color: '#888', textTransform: 'uppercase', letterSpacing: '1.5px' }}>
                            {item.query.includes('amazon') ? 'Amazon.in' : item.query.includes('flipkart') ? 'Flipkart' : 'Marketplace'}
                          </span>
                        </div>
                        <div className="flex gap-2">
                          <a href={item.query} target="_blank" rel="noopener noreferrer" style={{ color: '#555' }}>
                            <ExternalLink size={16} />
                          </a>
                          <Trash2 size={16} onClick={() => handleDeleteItem(item.id)} className="cursor-pointer" style={{ color: '#444' }} />
                        </div>
                      </div>

                      <h3 className="text-white font-black mb-1" style={{ fontSize: '1.5rem', fontFamily: 'var(--font-heading)' }}>{item.name}</h3>
                      <p style={{ fontSize: '10px', color: '#555', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '20px' }}>Hot Wheels Collectors Edition</p>

                      <PriceChart data={item.history} />

                      <div className="flex justify-between items-end" style={{ paddingTop: '20px', borderTop: '1px solid var(--glass-border)' }}>
                        <div>
                          <p style={{ fontSize: '10px', fontWeight: 900, color: '#555', textTransform: 'uppercase', marginBottom: '6px' }}>Current Market Price</p>
                          <h4 className="text-white font-black text-3xl">₹{item.lastPrice?.toLocaleString() || '---'}</h4>
                        </div>
                        <div className="flex flex-col items-end gap-2">
                          <span style={{ fontSize: '9px', fontWeight: 900, color: '#555' }}>TARGET: ₹{item.threshold}</span>
                          {item.lastPrice && item.lastPrice <= item.threshold ? (
                            <div style={{ background: '#10b981', color: 'white', fontSize: '9px', fontWeight: 900, padding: '6px 12px', borderRadius: '8px', boxShadow: '0 4px 12px rgba(16, 185, 129, 0.3)' }}>DEAL DETECTED</div>
                          ) : (
                            <div style={{ background: 'rgba(255,255,255,0.03)', color: '#888', fontSize: '9px', fontWeight: 900, padding: '6px 12px', borderRadius: '8px', border: '1px solid var(--glass-border)' }}>MONITORING</div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </>
          )}

          {activeTab === 'alerts' && (
            <div className="flex flex-col gap-4">
              <h2 className="text-3xl font-black text-white mb-6" style={{ fontFamily: 'var(--font-heading)' }}>INTELLIGENCE LOGS</h2>
              {notifications.length === 0 ? (
                <div style={{ padding: '80px', textAlign: 'center', background: 'rgba(255,255,255,0.02)', borderRadius: '32px', border: '1px solid var(--glass-border)' }}>
                  <Bell size={40} style={{ color: '#222', marginBottom: '16px' }} />
                  <p style={{ color: '#555', fontWeight: 800 }}>No active alerts in the last 24 hours.</p>
                </div>
              ) : (
                notifications.map(notif => (
                  <div key={notif.id} className="premium-card flex items-center justify-between" style={{ padding: '24px 32px' }}>
                    <div className="flex items-center gap-6">
                      <div className="logo-box" style={{ background: 'rgba(255, 107, 0, 0.1)', boxShadow: 'none' }}>
                        <AlertCircle color="#FF6B00" size={24} />
                      </div>
                      <div>
                        <h4 className="text-white font-bold">{notif.message}</h4>
                        <p style={{ fontSize: '11px', color: '#555', marginTop: '4px' }}>{new Date(notif.createdAt).toLocaleString()}</p>
                      </div>
                    </div>
                    <button onClick={() => markAsRead(notif.id)} style={{ background: 'transparent', border: '1px solid var(--glass-border)', color: '#888', padding: '8px 16px', borderRadius: '12px', fontSize: '11px', fontWeight: 800, cursor: 'pointer' }}>
                      DISMISS
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="premium-card animate-fade" style={{ maxWidth: '800px' }}>
              <h2 className="text-2xl font-black text-white mb-8" style={{ fontFamily: 'var(--font-heading)' }}>SYSTEM CONFIGURATION</h2>
              <div className="flex flex-col gap-8">
                <div className="flex justify-between items-center pb-6" style={{ borderBottom: '1px solid var(--glass-border)' }}>
                  <div>
                    <h4 className="text-white font-bold">Email Notifications</h4>
                    <p style={{ fontSize: '12px', color: '#555', marginTop: '4px' }}>Receive price drop alerts directly to your inbox.</p>
                  </div>
                  <div 
                    onClick={() => setSettings(prev => ({ ...prev, emailNotifications: !prev.emailNotifications }))}
                    style={{ 
                      width: '50px', 
                      height: '26px', 
                      background: settings.emailNotifications ? '#FF6B00' : '#222', 
                      borderRadius: '13px', 
                      position: 'relative', 
                      cursor: 'pointer',
                      transition: 'all 0.3s ease'
                    }}
                  >
                    <div style={{ 
                      position: 'absolute', 
                      left: settings.emailNotifications ? '28px' : '4px', 
                      top: '4px', 
                      width: '18px', 
                      height: '18px', 
                      background: 'white', 
                      borderRadius: '50%',
                      transition: 'all 0.3s cubic-bezier(0.23, 1, 0.32, 1)'
                    }}></div>
                  </div>
                </div>
                <div className="flex justify-between items-center pb-6" style={{ borderBottom: '1px solid var(--glass-border)' }}>
                  <div>
                    <h4 className="text-white font-bold">Scan Frequency</h4>
                    <p style={{ fontSize: '12px', color: '#555', marginTop: '4px' }}>How often the engine checks for price updates.</p>
                  </div>
                  <select 
                    value={settings.scanFrequency}
                    onChange={(e) => setSettings(prev => ({ ...prev, scanFrequency: e.target.value }))}
                    style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid var(--glass-border)', color: 'white', padding: '8px 16px', borderRadius: '10px', outline: 'none' }}
                  >
                    <option value="Every 1 hour">Every 1 hour</option>
                    <option value="Every 6 hours">Every 6 hours</option>
                    <option value="Every 24 hours">Every 24 hours</option>
                  </select>
                </div>
                <div className="flex justify-between items-center">
                  <div>
                    <h4 className="text-white font-bold">Data Management</h4>
                    <p style={{ fontSize: '12px', color: '#555', marginTop: '4px' }}>Clear cache or export your collection data.</p>
                  </div>
                  <div className="flex gap-4">
                    <button style={{ color: '#FF6B00', fontSize: '11px', fontWeight: 900, background: 'rgba(255, 107, 0, 0.1)', border: 'none', padding: '8px 16px', borderRadius: '10px', cursor: 'pointer' }}>EXPORT CSV</button>
                    <button style={{ color: '#ff4444', fontSize: '11px', fontWeight: 900, background: 'rgba(255, 68, 68, 0.1)', border: 'none', padding: '8px 16px', borderRadius: '10px', cursor: 'pointer' }}>PURGE CACHE</button>
                  </div>
                </div>
              </div>
            </div>
          )}
          
          {activeTab === 'collection' && (
            <div className="animate-fade">
              <div className="flex justify-between items-center mb-8">
                <h2 className="text-3xl font-black text-white" style={{ fontFamily: 'var(--font-heading)' }}>ASSET REPOSITORY</h2>
                <div className="flex gap-4">
                  <select 
                    value={collectionSort} 
                    onChange={(e) => setCollectionSort(e.target.value)}
                    style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid var(--glass-border)', color: 'white', padding: '8px 16px', borderRadius: '12px', fontSize: '12px', fontWeight: 700 }}
                  >
                    <option value="newest">NEWEST FIRST</option>
                    <option value="price-high">PRICE: HIGH TO LOW</option>
                    <option value="price-low">PRICE: LOW TO HIGH</option>
                    <option value="name">NAME: A-Z</option>
                  </select>
                </div>
              </div>

              <div className="premium-card" style={{ padding: '0', overflow: 'hidden' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--glass-border)', background: 'rgba(255,255,255,0.02)' }}>
                      <th style={{ padding: '20px 32px', fontSize: '10px', fontWeight: 900, color: '#555', textTransform: 'uppercase', letterSpacing: '1px' }}>Asset</th>
                      <th style={{ padding: '20px 32px', fontSize: '10px', fontWeight: 900, color: '#555', textTransform: 'uppercase', letterSpacing: '1px' }}>Marketplace</th>
                      <th style={{ padding: '20px 32px', fontSize: '10px', fontWeight: 900, color: '#555', textTransform: 'uppercase', letterSpacing: '1px' }}>Current Price</th>
                      <th style={{ padding: '20px 32px', fontSize: '10px', fontWeight: 900, color: '#555', textTransform: 'uppercase', letterSpacing: '1px' }}>Threshold</th>
                      <th style={{ padding: '20px 32px', fontSize: '10px', fontWeight: 900, color: '#555', textTransform: 'uppercase', letterSpacing: '1px' }}>Status</th>
                      <th style={{ padding: '20px 32px', fontSize: '10px', fontWeight: 900, color: '#555', textTransform: 'uppercase', letterSpacing: '1px' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items
                      .filter(item => item.name.toLowerCase().includes(collectionFilter.toLowerCase()))
                      .sort((a, b) => {
                        if (collectionSort === 'price-high') return (b.lastPrice || 0) - (a.lastPrice || 0);
                        if (collectionSort === 'price-low') return (a.lastPrice || 0) - (b.lastPrice || 0);
                        if (collectionSort === 'name') return a.name.localeCompare(b.name);
                        return new Date(b.id).getTime() - new Date(a.id).getTime(); // Placeholder for newest
                      })
                      .map(item => (
                      <tr key={item.id} style={{ borderBottom: '1px solid var(--glass-border)', transition: 'background 0.3s' }} className="hover:bg-white/5">
                        <td style={{ padding: '24px 32px' }}>
                          <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center">
                              <Car size={20} style={{ color: '#FF6B00' }} />
                            </div>
                            <div>
                              <p className="text-white font-bold">{item.name}</p>
                              <p style={{ fontSize: '10px', color: '#555' }}>Added {new Date().toLocaleDateString()}</p>
                            </div>
                          </div>
                        </td>
                        <td style={{ padding: '24px 32px' }}>
                          <span style={{ fontSize: '11px', fontWeight: 800, color: '#888' }}>
                            {item.query.includes('amazon') ? 'AMAZON.IN' : 'FLIPKART'}
                          </span>
                        </td>
                        <td style={{ padding: '24px 32px' }}>
                          <p className="text-white font-black">₹{item.lastPrice?.toLocaleString() || '---'}</p>
                        </td>
                        <td style={{ padding: '24px 32px' }}>
                          <p style={{ color: '#555', fontWeight: 800 }}>₹{item.threshold}</p>
                        </td>
                        <td style={{ padding: '24px 32px' }}>
                          {item.lastPrice && item.lastPrice <= item.threshold ? (
                            <div style={{ display: 'inline-flex', padding: '4px 12px', background: 'rgba(16, 185, 129, 0.1)', color: '#10b981', borderRadius: '6px', fontSize: '10px', fontWeight: 900 }}>STRIKE</div>
                          ) : (
                            <div style={{ display: 'inline-flex', padding: '4px 12px', background: 'rgba(255, 255, 255, 0.03)', color: '#555', borderRadius: '6px', fontSize: '10px', fontWeight: 900 }}>TRACKING</div>
                          )}
                        </td>
                        <td style={{ padding: '24px 32px' }}>
                          <div className="flex gap-3">
                            <a href={item.query} target="_blank" rel="noopener noreferrer" className="p-2 rounded-lg hover:bg-white/5" style={{ color: '#555' }}>
                              <ExternalLink size={16} />
                            </a>
                            <button onClick={() => handleDeleteItem(item.id)} className="p-2 rounded-lg hover:bg-red-500/10" style={{ color: '#444' }}>
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'market' && (
            <div className="animate-fade">
              <div className="flex justify-between items-center mb-8">
                <h2 className="text-3xl font-black text-white" style={{ fontFamily: 'var(--font-heading)' }}>MARKET INTELLIGENCE</h2>
                <div className="flex items-center gap-2" style={{ color: '#FF6B00', fontSize: '12px', fontWeight: 900 }}>
                  <div className="w-2 h-2 rounded-full bg-[#FF6B00] animate-pulse"></div>
                  LIVE UPDATES
                </div>
              </div>

              <div className="stats-grid" style={{ marginBottom: '32px' }}>
                <div className="premium-card" style={{ padding: '24px' }}>
                  <p style={{ fontSize: '10px', fontWeight: 900, color: '#555', textTransform: 'uppercase', marginBottom: '8px' }}>Market Sentiment</p>
                  <h4 className="text-white font-bold">Bullish</h4>
                  <p style={{ fontSize: '11px', color: '#10b981', marginTop: '4px' }}>+12% volume increase</p>
                </div>
                <div className="premium-card" style={{ padding: '24px' }}>
                  <p style={{ fontSize: '10px', fontWeight: 900, color: '#555', textTransform: 'uppercase', marginBottom: '8px' }}>Top Gainer</p>
                  <h4 className="text-white font-bold">Bone Shaker RLC</h4>
                  <p style={{ fontSize: '11px', color: '#10b981', marginTop: '4px' }}>+₹450 today</p>
                </div>
                <div className="premium-card" style={{ padding: '24px' }}>
                  <p style={{ fontSize: '10px', fontWeight: 900, color: '#555', textTransform: 'uppercase', marginBottom: '8px' }}>Hot Marketplace</p>
                  <h4 className="text-white font-bold">Amazon.in</h4>
                  <p style={{ fontSize: '11px', color: '#888', marginTop: '4px' }}>8 active deals</p>
                </div>
              </div>

              <div className="flex flex-col gap-4">
                <h3 style={{ fontSize: '12px', fontWeight: 900, color: '#555', textTransform: 'uppercase', letterSpacing: '2px' }}>Recent Market Events</h3>
                {items.length === 0 ? (
                  <div className="premium-card" style={{ textAlign: 'center', padding: '60px' }}>
                    <p style={{ color: '#444', fontWeight: 800 }}>No intelligence data available. Start tracking assets.</p>
                  </div>
                ) : (
                  items.flatMap(item => item.history.map(h => ({ ...h, itemName: item.name }))).sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()).slice(0, 10).map((event, idx) => (
                    <div key={idx} className="premium-card flex items-center justify-between" style={{ padding: '20px 32px' }}>
                      <div className="flex items-center gap-6">
                        <div className="w-10 h-10 rounded-full flex items-center justify-center" style={{ background: 'rgba(255, 107, 0, 0.1)' }}>
                          <Activity size={18} color="#FF6B00" />
                        </div>
                        <div>
                          <p className="text-white font-bold">
                            <span style={{ color: '#FF6B00' }}>{event.itemName}</span> updated to ₹{event.price}
                          </p>
                          <p style={{ fontSize: '10px', color: '#555', marginTop: '2px' }}>{new Date(event.timestamp).toLocaleString()}</p>
                        </div>
                      </div>
                      <ChevronRight size={18} style={{ color: '#333' }} />
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </main>

      {/* NOTIFICATION TOASTER */}
      <div className="notification-container">
        {activeToasts.map(toast => (
          <NotificationToast 
            key={toast.id} 
            notification={toast} 
            onDismiss={(id) => setActiveToasts(prev => prev.filter(t => t.id !== id))} 
          />
        ))}
      </div>

      {/* Track New Modal */}
      {isModalOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
          <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.9)', backdropFilter: 'blur(15px)' }} onClick={() => setIsModalOpen(false)}></div>
          <div className="premium-card" style={{ maxWidth: '600px', width: '100%', background: '#0b0b0c', position: 'relative', zIndex: 10, padding: '48px', border: '1px solid rgba(255,107,0,0.2)', boxShadow: '0 0 100px rgba(255,107,0,0.1)' }}>
            <h2 className="text-white font-black mb-10" style={{ fontSize: '2.5rem', fontFamily: 'var(--font-heading)', lineHeight: '1' }}>INITIATE<br/>TRACKING</h2>
            
            <form onSubmit={handleAddItem} className="flex flex-col gap-6">
              <div className="flex flex-col gap-3">
                <label style={{ fontSize: '10px', fontWeight: 900, color: '#555', textTransform: 'uppercase', letterSpacing: '2px' }}>Asset Designation</label>
                <input required value={newItem.name} onChange={e => setNewItem({...newItem, name: e.target.value})} style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--glass-border)', padding: '18px', borderRadius: '18px', color: 'white', outline: 'none' }} placeholder="e.g. 1970 Dodge Charger RLC" />
              </div>
              
              <div className="flex flex-col gap-3">
                <label style={{ fontSize: '10px', fontWeight: 900, color: '#555', textTransform: 'uppercase', letterSpacing: '2px' }}>Marketplace URL</label>
                <input required value={newItem.url} onChange={e => setNewItem({...newItem, url: e.target.value})} style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--glass-border)', padding: '18px', borderRadius: '18px', color: 'white', outline: 'none' }} placeholder="Paste Amazon or Flipkart link" />
              </div>

              <div className="flex gap-6">
                <div className="flex flex-col gap-3 flex-1">
                  <label style={{ fontSize: '10px', fontWeight: 900, color: '#555', textTransform: 'uppercase', letterSpacing: '2px' }}>Strike Price (₹)</label>
                  <input required type="number" value={newItem.threshold} onChange={e => setNewItem({...newItem, threshold: e.target.value})} style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--glass-border)', padding: '18px', borderRadius: '18px', color: 'white', outline: 'none' }} placeholder="1500" />
                </div>
              </div>

              <button type="submit" className="btn-primary" style={{ padding: '22px', fontSize: '1rem', marginTop: '16px', justifyContent: 'center' }}>START INTELLIGENCE SCAN</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

