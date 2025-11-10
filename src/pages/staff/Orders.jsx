// src/pages/staff/Orders.jsx
import React, { useEffect, useState, useMemo, useRef } from "react";
import { useNavigate } from "react-router-dom";
import StaffSidebar from "../../components/StaffSidebar";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../components/Toast";
import { API_BASE, API_HOST } from "../../lib/config";
import {
  FiSearch,
  FiChevronLeft,
  FiChevronRight,
  FiTruck,
  FiPackage,
  FiUser,
  FiClock,
  FiFilter,
  FiX,
  FiDownload,
  FiList,
  FiBell,
  FiBellOff,
  FiSun,
  FiMoon,
  FiChevronUp,
  FiChevronDown,
  FiMaximize2,
  FiMinimize2,
  FiEye,
  FiRefreshCw,
  FiColumns,
  FiMoreVertical,
  FiCheck,
  FiAlertCircle
} from "react-icons/fi";

function fmtCurrency(val) {
  const num = Number(val ?? 0);
  try {
    return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(num);
  } catch {
    return `₹${num.toFixed(2)}`;
  }
}

function fmtDate(d) {
  if (!d) return "-";
  try { 
    const date = new Date(d);
    return date.toLocaleDateString("en-IN", { 
      day: '2-digit', 
      month: '2-digit', 
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }); 
  } catch { return d; }
}

function StatusBadge({ status }) {
  const map = {
    confirmed: { 
      text: "Confirmed", 
      color: "text-emerald-700 dark:text-emerald-300", 
      bg: "bg-emerald-50 dark:bg-emerald-900/20",
      border: "border-emerald-200 dark:border-emerald-800",
      icon: <FiCheck className="w-3 h-3" />
    },
    placed: { 
      text: "Placed", 
      color: "text-blue-700 dark:text-blue-300", 
      bg: "bg-blue-50 dark:bg-blue-900/20",
      border: "border-blue-200 dark:border-blue-800",
      icon: <FiPackage className="w-3 h-3" />
    },
    pending_payment: { 
      text: "Pending", 
      color: "text-amber-700 dark:text-amber-300", 
      bg: "bg-amber-50 dark:bg-amber-900/20",
      border: "border-amber-200 dark:border-amber-800",
      icon: <FiClock className="w-3 h-3" />
    },
    paid: { 
      text: "Paid", 
      color: "text-green-700 dark:text-green-300", 
      bg: "bg-green-50 dark:bg-green-900/20",
      border: "border-green-200 dark:border-green-800",
      icon: <FiCheck className="w-3 h-3" />
    },
    cancelled: { 
      text: "Cancelled", 
      color: "text-red-700 dark:text-red-300", 
      bg: "bg-red-50 dark:bg-red-900/20",
      border: "border-red-200 dark:border-red-800",
      icon: <FiX className="w-3 h-3" />
    },
    verified: { 
      text: "Verified", 
      color: "text-indigo-700 dark:text-indigo-300", 
      bg: "bg-indigo-50 dark:bg-indigo-900/20",
      border: "border-indigo-200 dark:border-indigo-800",
      icon: <FiCheck className="w-3 h-3" />
    }
  };
  const cfg = map[status] || { 
    text: status || "—", 
    color: "text-gray-600 dark:text-gray-400", 
    bg: "bg-gray-100 dark:bg-gray-800",
    border: "border-gray-200 dark:border-gray-700"
  };
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border ${cfg.bg} ${cfg.color} ${cfg.border} transition-all duration-200`}>
      {cfg.icon}
      {cfg.text}
    </span>
  );
}

// Loading Skeleton Component
function TableSkeleton() {
  return (
    <div className="animate-pulse">
      {[...Array(5)].map((_, i) => (
        <div key={i} className="flex items-center space-x-4 p-4 border-b dark:border-gray-700">
          <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-8"></div>
          <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-20"></div>
          <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-32"></div>
          <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-24"></div>
          <div className="flex-1 h-4 bg-gray-200 dark:bg-gray-700 rounded"></div>
        </div>
      ))}
    </div>
  );
}

export default function StaffOrders() {
  const navigate = useNavigate();
  const { token } = useAuth();
  const toast = useToast();

  // Theme toggle
  const [isDark, setIsDark] = useState(() => {
    if (typeof window === "undefined") return false;
    const stored = localStorage.getItem("theme");
    if (stored) return stored === "dark";
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  });

  useEffect(() => {
    if (typeof document === "undefined") return;
    if (isDark) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  }, [isDark]);

  // Data
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [usersLoading, setUsersLoading] = useState(true);
  const [productsLoading, setProductsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // UI States
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [sortBy, setSortBy] = useState("created_at");
  const [sortOrder, setSortOrder] = useState("desc");
  const [selectedRows, setSelectedRows] = useState(new Set());
  const [compactView, setCompactView] = useState(false);
  const [showColumnMenu, setShowColumnMenu] = useState(false);
  const [visibleColumns, setVisibleColumns] = useState({
    id: true,
    vendor: true,
    status: true,
    items: true,
    quantity: true,
    amount: true,
    vehicle: false,
    address: true,
    date: true,
    actions: true
  });

  // notification sound
  const audioRef = useRef(null);
  const prevOrdersRef = useRef({});
  const [soundEnabled, setSoundEnabled] = useState(() => {
    try {
      return localStorage.getItem("staff_orders_sound_enabled") === "true";
    } catch {
      return false;
    }
  });

  const NOTIFY_AUDIO_PATH = "/sounds/mixkit-positive-notification-951.wav";

  async function apiRequest(path, { method = "GET", body = null } = {}) {
    try {
      const headers = { 
        'Accept': 'application/json',
        'Authorization': `Bearer ${token}`
      };
      if (body && !(body instanceof FormData)) {
        headers["Content-Type"] = "application/json";
      }

      const baseUrl = 'https://be.haldiram.knocknockindia.com/api';
      const url = `${baseUrl}${path}`;
      
      const res = await fetch(url, {
        method,
        headers,
        body: body && !(body instanceof FormData) ? JSON.stringify(body) : body
      });

      const text = await res.text();
      let data;
      try {
        data = text ? JSON.parse(text) : null;
      } catch {
        data = text;
      }

      if (!res.ok) {
        throw new Error(data?.detail || data?.message || `Request failed: ${res.status}`);
      }

      return data;
    } catch (error) {
      console.error('API request failed:', error);
      throw error;
    }
  }

  // Load orders
  useEffect(() => {
    let mounted = true;
    async function loadAll() {
      try {
        setLoading(true);
        const ordersData = await apiRequest("/v2/orders/", { method: "GET" });
        if (!mounted) return;
        const arr = Array.isArray(ordersData) ? ordersData : [];
        setOrders(arr);
        const map = {};
        arr.forEach(o => { map[o.id] = o.status; });
        prevOrdersRef.current = map;
      } catch (err) {
        toast(err.message || "Failed to load orders", "error");
      } finally {
        setLoading(false);
      }
    }
    loadAll();
    return () => { mounted = false; };
  }, [token]);

  // Load products
  useEffect(() => {
    let mounted = true;
    async function loadProducts() {
      try {
        setProductsLoading(true);
        let data = [];
        try {
          data = await apiRequest("/products-with-stock/products", { method: "GET" });
        } catch (e) {
          data = await apiRequest("/products", { method: "GET" });
        }
        if (!mounted) return;
        setProducts(Array.isArray(data) ? data : []);
      } catch (err) {
        toast(err.message || "Failed to load products", "error");
      } finally {
        setProductsLoading(false);
      }
    }
    loadProducts();
    return () => { mounted = false; };
  }, [token]);

  // Load users
  useEffect(() => {
    let mounted = true;
    async function loadUsers() {
      try {
        setUsersLoading(true);
        const data = await apiRequest("/users/", { method: "GET" });
        if (!mounted) return;
        setUsers(Array.isArray(data) ? data : []);
      } catch (err) {
        toast(err.message || "Failed to load users", "error");
      } finally {
        setUsersLoading(false);
      }
    }
    loadUsers();
    return () => { mounted = false; };
  }, [token]);

  const usersMap = useMemo(() => {
    const map = {};
    (users || []).forEach((u) => { if (u && typeof u.id !== "undefined") map[u.id] = u; });
    return map;
  }, [users]);

  const productsMap = useMemo(() => {
    const map = {};
    (products || []).forEach((p) => { if (p && typeof p.id !== "undefined") map[p.id] = p; });
    return map;
  }, [products]);

  // Only confirmed orders
  const confirmedOrders = useMemo(() => (orders || []).filter(o => o.status?.toLowerCase() === "confirm"), [orders]);

  // Search & Sort
  const filtered = useMemo(() => {
    let result = confirmedOrders;
    
    if (query.trim()) {
      const q = query.toLowerCase();
      result = result.filter(o =>
        String(o.id).includes(q) ||
        (String(o.vendor_id).includes(q)) ||
        (usersMap[o.vendor_id]?.name?.toLowerCase().includes(q)) ||
        (o.items && o.items.some(it => String(it.product_id).includes(q)))
      );
    }

    // Sort
    result = [...result].sort((a, b) => {
      let aVal = a[sortBy];
      let bVal = b[sortBy];
      
      if (sortBy === "vendor") {
        aVal = usersMap[a.vendor_id]?.name || "";
        bVal = usersMap[b.vendor_id]?.name || "";
      }
      
      if (sortBy === "quantity") {
        aVal = Array.isArray(a.items) ? a.items.reduce((s, it) => s + (Number(it.qty) || 0), 0) : 0;
        bVal = Array.isArray(b.items) ? b.items.reduce((s, it) => s + (Number(it.qty) || 0), 0) : 0;
      }

      if (sortBy === "amount") {
        aVal = Number(a.total_amount || 0);
        bVal = Number(b.total_amount || 0);
      }

      if (sortOrder === "asc") {
        return aVal > bVal ? 1 : -1;
      } else {
        return aVal < bVal ? 1 : -1;
      }
    });

    return result;
  }, [confirmedOrders, query, sortBy, sortOrder, usersMap]);

  // Pagination
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  useEffect(() => { if (page > pageCount) setPage(1); }, [pageCount, page]);
  const pageItems = filtered.slice((page - 1) * pageSize, page * pageSize);

  // Stats
  const totalOrders = confirmedOrders.length;
  const totalQty = confirmedOrders.reduce((s, o) => s + (Array.isArray(o.items) ? o.items.reduce((ss, it) => ss + (Number(it.qty) || 0), 0) : 0), 0);
  const totalValue = confirmedOrders.reduce((s, o) => s + (Number(o.total_amount || o.total || 0) || 0), 0);

  // Polling
  const pollingRef = useRef(null);
  useEffect(() => {
    audioRef.current = new Audio(NOTIFY_AUDIO_PATH);
    audioRef.current.load();

    async function poll() {
      try {
        const latest = await apiRequest("/v2/orders/", { method: "GET" });
        const arr = Array.isArray(latest) ? latest : [];
        setOrders(arr);

        const prevMap = prevOrdersRef.current || {};
        const becameConfirmed = [];
        const newMap = {};
        arr.forEach(a => {
          const id = a.id;
          const prevStatus = prevMap[id];
          const currStatus = a.status;
          if ((prevStatus !== "confirmed") && String(currStatus).toLowerCase() === "confirmed") {
            becameConfirmed.push(a);
          }
          newMap[id] = currStatus;
        });

        prevOrdersRef.current = newMap;

        if (becameConfirmed.length > 0) {
          if (soundEnabled && audioRef.current) {
            try {
              audioRef.current.currentTime = 0;
              await audioRef.current.play().catch(() => {});
            } catch (e) {
              console.warn("play error", e);
            }
          }

          becameConfirmed.slice(0, 3).forEach(n => {
            toast(`Order #${n.id} is now confirmed`, "success");
          });
        }
      } catch (err) {
        console.warn("poll error", err);
      }
    }

    poll();
    pollingRef.current = setInterval(poll, 10000);

    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current);
    };
  }, [token, soundEnabled, NOTIFY_AUDIO_PATH, toast]);

  function toggleSound() {
    const next = !soundEnabled;
    setSoundEnabled(next);
    try { localStorage.setItem("staff_orders_sound_enabled", next ? "true" : "false"); } catch {}
    if (next && audioRef.current) {
      audioRef.current.currentTime = 0;
      audioRef.current.play().catch(() => {});
    }
  }

  async function handleRefresh() {
    setRefreshing(true);
    try {
      const ordersData = await apiRequest("/v2/orders/", { method: "GET" });
      setOrders(Array.isArray(ordersData) ? ordersData : []);
      toast("Orders refreshed", "success");
    } catch (err) {
      toast("Failed to refresh", "error");
    } finally {
      setRefreshing(false);
    }
  }

  function handleSort(field) {
    if (sortBy === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortBy(field);
      setSortOrder("desc");
    }
  }

  function toggleSelectAll() {
    if (selectedRows.size === pageItems.length) {
      setSelectedRows(new Set());
    } else {
      setSelectedRows(new Set(pageItems.map(o => o.id)));
    }
  }

  function toggleSelectRow(id) {
    const newSelected = new Set(selectedRows);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedRows(newSelected);
  }

  const rowHeight = compactView ? "h-10" : "h-14";
  const fontSize = compactView ? "text-xs" : "text-sm";

  return (
    <div className="min-h-screen flex bg-gradient-to-br from-gray-50 to-gray-100 dark:from-slate-900 dark:to-slate-800">
      <StaffSidebar />
      <main className="flex-1 p-4 overflow-hidden">
        <div className="h-full bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-gray-200 dark:border-slate-700 flex flex-col">
          
          {/* Enhanced Header with z-index */}
          <div className="relative z-30 px-6 py-4 border-b border-gray-200 dark:border-slate-700 bg-gradient-to-r from-white to-gray-50 dark:from-slate-800 dark:to-slate-900">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="p-2 bg-indigo-100 dark:bg-indigo-900/30 rounded-lg">
                  <FiList className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                </div>
                <div>
                  <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100">
                    Confirmed Orders
                  </h1>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Manage and track confirmed orders
                  </p>
                </div>
              </div>

              {/* Stats Cards */}
              <div className="flex items-center gap-3">
                <div className="px-4 py-2 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                  <div className="text-xs text-blue-600 dark:text-blue-400 font-medium">Total Orders</div>
                  <div className="text-lg font-bold text-blue-700 dark:text-blue-300">{totalOrders}</div>
                </div>
                <div className="px-4 py-2 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
                  <div className="text-xs text-green-600 dark:text-green-400 font-medium">Total Quantity</div>
                  <div className="text-lg font-bold text-green-700 dark:text-green-300">{totalQty}</div>
                </div>
                <div className="px-4 py-2 bg-purple-50 dark:bg-purple-900/20 rounded-lg border border-purple-200 dark:border-purple-800">
                  <div className="text-xs text-purple-600 dark:text-purple-400 font-medium">Total Value</div>
                  <div className="text-lg font-bold text-purple-700 dark:text-purple-300">{fmtCurrency(totalValue)}</div>
                </div>
              </div>
            </div>

            {/* Toolbar with improved z-index */}
            <div className="mt-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                {/* Enhanced Search */}
                <div className="relative">
                  <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search orders..."
                    className="w-64 pl-10 pr-8 py-2 text-sm border-2 rounded-lg bg-white dark:bg-slate-700 text-gray-900 dark:text-gray-100 border-gray-200 dark:border-slate-600 focus:outline-none focus:border-indigo-500 dark:focus:border-indigo-400 transition-colors duration-200"
                  />
                  {query && (
                    <button 
                      onClick={() => setQuery("")} 
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1 hover:bg-gray-100 dark:hover:bg-slate-600 rounded transition-colors duration-200"
                    >
                      <FiX className="w-4 h-4 text-gray-400" />
                    </button>
                  )}
                </div>

                <button
                  onClick={handleRefresh}
                  disabled={refreshing}
                  className={`p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-700 transition-all duration-200 ${refreshing ? 'animate-spin' : ''}`}
                  title="Refresh"
                >
                  <FiRefreshCw className="w-4 h-4" />
                </button>

                <button
                  onClick={() => setCompactView(!compactView)}
                  className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-700 transition-colors duration-200"
                  title={compactView ? "Normal view" : "Compact view"}
                >
                  {compactView ? <FiMaximize2 className="w-4 h-4" /> : <FiMinimize2 className="w-4 h-4" />}
                </button>

                {/* Column selector with proper z-index */}
                <div className="relative">
                  <button 
                    onClick={() => setShowColumnMenu(!showColumnMenu)}
                    className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-700 transition-colors duration-200"
                    title="Columns"
                  >
                    <FiColumns className="w-4 h-4" />
                  </button>
                  {showColumnMenu && (
                    <>
                      <div className="fixed inset-0 z-40" onClick={() => setShowColumnMenu(false)} />
                      <div className="absolute top-full mt-2 right-0 w-48 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg shadow-lg z-50">
                        <div className="p-2 space-y-1">
                          {Object.entries(visibleColumns).map(([key, visible]) => (
                            <label key={key} className="flex items-center gap-2 px-2 py-1.5 cursor-pointer hover:bg-gray-50 dark:hover:bg-slate-700 rounded transition-colors duration-200">
                              <input
                                type="checkbox"
                                checked={visible}
                                onChange={(e) => setVisibleColumns({...visibleColumns, [key]: e.target.checked})}
                                className="w-4 h-4 text-indigo-600 rounded border-gray-300 focus:ring-indigo-500"
                              />
                              <span className="text-sm capitalize">{key.replace('_', ' ')}</span>
                            </label>
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                </div>

                <select
                  value={pageSize}
                  onChange={(e) => setPageSize(Number(e.target.value))}
                  className="px-3 py-2 text-sm border-2 rounded-lg bg-white dark:bg-slate-700 border-gray-200 dark:border-slate-600 focus:outline-none focus:border-indigo-500 transition-colors duration-200"
                >
                  <option value="25">25 rows</option>
                  <option value="50">50 rows</option>
                  <option value="100">100 rows</option>
                  <option value="200">200 rows</option>
                </select>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => toast("Export not implemented", "info")}
                  className="px-4 py-2 text-sm bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors duration-200 flex items-center gap-2 shadow-sm"
                >
                  <FiDownload className="w-4 h-4" /> Export
                </button>

                <button
                  onClick={toggleSound}
                  className={`p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-700 transition-all duration-200 ${soundEnabled ? 'text-green-600 bg-green-50 dark:bg-green-900/20' : 'text-gray-400'}`}
                  title={soundEnabled ? "Disable sound" : "Enable sound"}
                >
                  {soundEnabled ? <FiBell className="w-4 h-4" /> : <FiBellOff className="w-4 h-4" />}
                </button>

                <button
                  onClick={() => setIsDark(!isDark)}
                  className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-700 transition-colors duration-200"
                  title="Toggle theme"
                >
                  {isDark ? <FiSun className="w-4 h-4 text-yellow-500" /> : <FiMoon className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>

          {/* Enhanced Table with proper scrolling */}
          <div className="flex-1 overflow-auto relative">
            <table className="w-full">
              <thead className="sticky top-0 z-20 bg-gray-50 dark:bg-slate-900">
                <tr className="border-b border-gray-200 dark:border-slate-700">
                  <th className="w-10 px-4 py-3">
                    <input
                      type="checkbox"
                      checked={selectedRows.size === pageItems.length && pageItems.length > 0}
                      onChange={toggleSelectAll}
                      className="w-4 h-4 text-indigo-600 rounded border-gray-300 focus:ring-indigo-500"
                    />
                  </th>
                  {visibleColumns.id && (
                    <th 
                      onClick={() => handleSort('id')}
                      className={`px-4 py-3 text-left ${fontSize} font-semibold text-gray-700 dark:text-gray-300 cursor-pointer hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors duration-200`}
                    >
                      <div className="flex items-center gap-2">
                        Order ID
                        {sortBy === 'id' && (sortOrder === 'asc' ? <FiChevronUp className="w-4 h-4" /> : <FiChevronDown className="w-4 h-4" />)}
                      </div>
                    </th>
                  )}
                  {visibleColumns.vendor && (
                    <th 
                      onClick={() => handleSort('vendor')}
                      className={`px-4 py-3 text-left ${fontSize} font-semibold text-gray-700 dark:text-gray-300 cursor-pointer hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors duration-200`}
                    >
                      <div className="flex items-center gap-2">
                        Customer
                        {sortBy === 'vendor' && (sortOrder === 'asc' ? <FiChevronUp className="w-4 h-4" /> : <FiChevronDown className="w-4 h-4" />)}
                      </div>
                    </th>
                  )}
                  {visibleColumns.status && (
                    <th className={`px-4 py-3 text-left ${fontSize} font-semibold text-gray-700 dark:text-gray-300`}>Status</th>
                  )}
                  {visibleColumns.items && (
                    <th className={`px-4 py-3 text-left ${fontSize} font-semibold text-gray-700 dark:text-gray-300`}>Items</th>
                  )}
                  {visibleColumns.quantity && (
                    <th 
                      onClick={() => handleSort('quantity')}
                      className={`px-4 py-3 text-center ${fontSize} font-semibold text-gray-700 dark:text-gray-300 cursor-pointer hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors duration-200`}
                    >
                      <div className="flex items-center justify-center gap-2">
                        Qty
                        {sortBy === 'quantity' && (sortOrder === 'asc' ? <FiChevronUp className="w-4 h-4" /> : <FiChevronDown className="w-4 h-4" />)}
                      </div>
                    </th>
                  )}
                  {visibleColumns.amount && (
                    <th 
                      onClick={() => handleSort('amount')}
                      className={`px-4 py-3 text-right ${fontSize} font-semibold text-gray-700 dark:text-gray-300 cursor-pointer hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors duration-200`}
                    >
                      <div className="flex items-center justify-end gap-2">
                        Amount
                        {sortBy === 'amount' && (sortOrder === 'asc' ? <FiChevronUp className="w-4 h-4" /> : <FiChevronDown className="w-4 h-4" />)}
                      </div>
                    </th>
                  )}
                  {visibleColumns.vehicle && (
                    <th className={`px-4 py-3 text-left ${fontSize} font-semibold text-gray-700 dark:text-gray-300`}>Vehicle</th>
                  )}
                  {visibleColumns.address && (
                    <th className={`px-4 py-3 text-left ${fontSize} font-semibold text-gray-700 dark:text-gray-300`}>Address</th>
                  )}
                  {visibleColumns.date && (
                    <th 
                      onClick={() => handleSort('created_at')}
                      className={`px-4 py-3 text-left ${fontSize} font-semibold text-gray-700 dark:text-gray-300 cursor-pointer hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors duration-200`}
                    >
                      <div className="flex items-center gap-2">
                        Date
                        {sortBy === 'created_at' && (sortOrder === 'asc' ? <FiChevronUp className="w-4 h-4" /> : <FiChevronDown className="w-4 h-4" />)}
                      </div>
                    </th>
                  )}
                  {visibleColumns.actions && (
                    <th className={`px-4 py-3 text-center ${fontSize} font-semibold text-gray-700 dark:text-gray-300`}>Actions</th>
                  )}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="20">
                      <TableSkeleton />
                    </td>
                  </tr>
                ) : pageItems.length === 0 ? (
                  <tr>
                    <td colSpan="20" className="text-center py-12">
                      <div className="flex flex-col items-center gap-2">
                        <FiPackage className="w-12 h-12 text-gray-300 dark:text-gray-600" />
                        <p className="text-gray-500 dark:text-gray-400 font-medium">No confirmed orders found</p>
                        <p className="text-sm text-gray-400 dark:text-gray-500">Orders will appear here once confirmed</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  pageItems.map((order, idx) => {
                    const qty = Array.isArray(order.items) ? order.items.reduce((s, it) => s + (Number(it.qty) || 0), 0) : 0;
                    const itemCount = Array.isArray(order.items) ? order.items.length : 0;
                    const isSelected = selectedRows.has(order.id);
                    
                    return (
                      <tr 
                        key={order.id}
                        className={`${rowHeight} border-b border-gray-100 dark:border-slate-700 hover:bg-gray-50 dark:hover:bg-slate-700/50 transition-colors duration-150 ${isSelected ? 'bg-indigo-50 dark:bg-indigo-900/20' : ''}`}
                      >
                        <td className="px-4">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleSelectRow(order.id)}
                            className="w-4 h-4 text-indigo-600 rounded border-gray-300 focus:ring-indigo-500"
                          />
                        </td>
                        {visibleColumns.id && (
                          <td className={`px-4 ${fontSize} font-medium`}>
                            <span className="text-indigo-600 dark:text-indigo-400 font-semibold">
                              #{order.id}
                            </span>
                          </td>
                        )}
                        {visibleColumns.vendor && (
                          <td className={`px-4 ${fontSize} text-gray-900 dark:text-gray-100`}>
                            <div className="flex items-center gap-2">
                              <div className="w-8 h-8 bg-gradient-to-br from-indigo-500 to-purple-500 rounded-full flex items-center justify-center text-white text-xs font-bold">
                                {usersMap[order.vendor_id]?.name?.charAt(0).toUpperCase() || 'V'}
                              </div>
                              <div>
                                <p className="font-medium">{usersMap[order.vendor_id]?.name || `Vendor #${order.vendor_id}`}</p>
                                <p className="text-xs text-gray-500 dark:text-gray-400">ID: {order.vendor_id}</p>
                              </div>
                            </div>
                          </td>
                        )}
                        {visibleColumns.status && (
                          <td className={`px-4 ${fontSize}`}>
                            <StatusBadge status={order.status} />
                          </td>
                        )}
                        {visibleColumns.items && (
                          <td className={`px-4 ${fontSize} text-gray-600 dark:text-gray-400`}>
                            <span className="inline-flex items-center gap-1">
                              <FiPackage className="w-4 h-4" />
                              {itemCount} {itemCount === 1 ? 'item' : 'items'}
                            </span>
                          </td>
                        )}
                        {visibleColumns.quantity && (
                          <td className={`px-4 ${fontSize} text-center font-semibold text-gray-900 dark:text-gray-100`}>
                            <span className="inline-flex items-center justify-center min-w-[2rem] px-2 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded-full">
                              {qty}
                            </span>
                          </td>
                        )}
                        {visibleColumns.amount && (
                          <td className={`px-4 ${fontSize} text-right font-bold text-gray-900 dark:text-gray-100`}>
                            <span className="text-green-600 dark:text-green-400">
                              {fmtCurrency(order.total_amount)}
                            </span>
                          </td>
                        )}
                        {visibleColumns.vehicle && (
                          <td className={`px-4 ${fontSize} text-gray-600 dark:text-gray-400`}>
                            <div className="flex items-center gap-1">
                              <FiTruck className="w-4 h-4" />
                              {order.vehicle_id || '-'}
                            </div>
                          </td>
                        )}
                        {visibleColumns.address && (
                          <td className={`px-4 ${fontSize} text-gray-600 dark:text-gray-400`}>
                            <span className="truncate max-w-[200px] block" title={order.shipping_address}>
                              {order.shipping_address || '-'}
                            </span>
                          </td>
                        )}
                        {visibleColumns.date && (
                          <td className={`px-4 ${fontSize} text-gray-600 dark:text-gray-400`}>
                            <div className="flex items-center gap-1">
                              <FiClock className="w-3 h-3" />
                              {fmtDate(order.created_at)}
                            </div>
                          </td>
                        )}
                        {visibleColumns.actions && (
                          <td className={`px-4 ${fontSize} text-center`}>
                            <div className="flex items-center justify-center gap-1">
                              <button
                                onClick={() => navigate(`/staff/orders/${order.id}`)}
                                className="p-2 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 rounded-lg transition-colors duration-200"
                                title="View details"
                              >
                                <FiEye className="w-4 h-4" />
                              </button>
                              <button
                                className="p-2 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-700 rounded-lg transition-colors duration-200"
                                title="More options"
                              >
                                <FiMoreVertical className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Enhanced Footer with proper z-index */}
          <div className="relative z-10 px-6 py-3 border-t border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <span className="text-sm text-gray-600 dark:text-gray-400">
                  {selectedRows.size > 0 && (
                    <span className="font-medium text-indigo-600 dark:text-indigo-400">
                      {selectedRows.size} selected • 
                    </span>
                  )}
                  Showing <span className="font-medium">{(page - 1) * pageSize + 1}</span> to <span className="font-medium">{Math.min(page * pageSize, filtered.length)}</span> of <span className="font-medium">{filtered.length}</span> orders
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPage(1)}
                  disabled={page === 1}
                  className="px-3 py-1.5 text-sm rounded-lg hover:bg-gray-100 dark:hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
                >
                  First
                </button>
                <button
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
                >
                  <FiChevronLeft className="w-4 h-4" />
                </button>
                
                <div className="flex items-center gap-2">
                  <span className="text-sm">Page</span>
                  <input
                    type="number"
                    value={page}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (val >= 1 && val <= pageCount) setPage(val);
                    }}
                    className="w-16 px-2 py-1 text-sm text-center border-2 rounded-lg bg-white dark:bg-slate-700 border-gray-200 dark:border-slate-600 focus:outline-none focus:border-indigo-500"
                    min="1"
                    max={pageCount}
                  />
                  <span className="text-sm text-gray-600 dark:text-gray-400">of {pageCount}</span>
                </div>
                
                <button
                  onClick={() => setPage(p => Math.min(pageCount, p + 1))}
                  disabled={page === pageCount}
                  className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
                >
                  <FiChevronRight className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setPage(pageCount)}
                  disabled={page === pageCount}
                  className="px-3 py-1.5 text-sm rounded-lg hover:bg-gray-100 dark:hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
                >
                  Last
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}