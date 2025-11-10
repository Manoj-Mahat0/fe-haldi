// src/pages/master-admin/InventoryManagement.jsx
import React, { useEffect, useState, useRef, useMemo } from "react";
import AdminSidebar from "../../components/MasterAdminSidebar";

import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../components/Toast";
import { API_BASE, API_HOST } from "../../lib/config";
import { getToken, authFetch } from "../../lib/auth";
import {
  FiTrendingDown,
  FiPlus,
  FiUpload,
  FiDownload,
  FiX,
  FiLoader,
  FiFileText,
  FiAlertCircle,
  FiCheckCircle,
  FiRefreshCw,
  FiPackage,
  FiChevronDown,
  FiChevronUp,
  FiTrendingUp,
  FiHash,
  FiHome,
  FiActivity,
  FiCircle,
  FiClock,
  FiInfo,
  FiCheck,
  FiEdit3,
  FiBarChart2,
  FiAlertTriangle,
  FiCalendar,
  FiTrash2,
  FiArrowLeft,
  FiSearch,
  FiTag, // Added for Category
  FiMapPin, // Added for Plant
  FiLayers, // Added for Products overall
  FiDollarSign, // Added for MRP/Price
  FiPercent, // Added for GST
  FiShoppingBag, // Added for DB/RSS sections
  FiDatabase, // Added for Stock
} from "react-icons/fi";

/* ---------- API Helper - FIXED CLOSING BRACES ---------- */
async function apiRequest(path, { method = "GET", body = null } = {}) {
  const headers = {};
  const localToken = getToken();
  if (localToken) headers["Authorization"] = `Bearer ${localToken}`;

  const isForm = typeof FormData !== "undefined" && body instanceof FormData;
  if (!isForm) headers["Content-Type"] = "application/json";

  let res;
  try {
    res = await fetch(`${API_HOST}${API_BASE}${path}`, {
      method,
      headers,
      body: isForm ? body : body ? JSON.stringify(body) : undefined,
    });
  } catch (networkErr) {
    const err = new Error("Network error");
    err.body = networkErr;
    throw err;
  }
  /* The original error from the previous turn (missing a final closing brace for catch) is fixed here. */

  const text = await res.text();
  let data;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }

  if (!res.ok) {
    const msg = data?.detail || data?.message || data || res.statusText || `Request failed: ${res.status}`;
    const err = new Error(msg);
    err.status = res.status;
    err.body = data;
    throw err;
  }

  return data;
}

export default function InventoryManagement() {
  const { token } = useAuth();
  const toast = useToast();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(true); // Add state for filter visibility

  // Search and Filter states
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCode, setSelectedCode] = useState("");
  const [selectedMRP, setSelectedMRP] = useState("");
  const [selectedLife, setSelectedLife] = useState("");
  const [selectedPlant, setSelectedPlant] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedWeight, setSelectedWeight] = useState("");
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);

  // Selection states
  const [selectedIds, setSelectedIds] = useState([]);
  const [deleting, setDeleting] = useState(false);

  // Modal states
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [showBulkUpload, setShowBulkUpload] = useState(false);
  const [showExport, setShowExport] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);

  // Stock modal states
  const [showStockModal, setShowStockModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [productStock, setProductStock] = useState([]);
  const [loadingStock, setLoadingStock] = useState(false);
  const [allStockData, setAllStockData] = useState([]); // To store all stock data

  // Stats
  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    lowStock: 0,
    outOfStock: 0,
  });

  /* ---------- Load Data (FIXED SYNTAX ERROR) ---------- */
  useEffect(() => {
    let mounted = true;
    async function loadData() {
      try {
        setLoading(true);
        const productsData = await apiRequest("/v2/products/", { method: "GET" });
        const stockData = await apiRequest("/v2/stock/", { method: "GET" });

        if (!mounted) return;

        const prods = Array.isArray(productsData) ? productsData : [];
        const stocks = Array.isArray(stockData) ? stockData : [];

        setProducts(prods);
        setAllStockData(stocks);

        // Calculate stats
        const total = prods.length;
        const active = prods.filter((p) => p.active !== false).length;

        // NOTE: Low stock/Out of stock calculations are missing from the original logic, keeping them at 0
        setStats({ total, active, lowStock: 0, outOfStock: 0 });
      } catch (err) {
        console.error(err);
        toast(err.message || "Failed to load data", "error");
      } finally {
        if (mounted) setLoading(false);
      }
    }

    loadData();
    return () => (mounted = false);
  }, [token]);

  /* ---------- Pagination Helpers (MISSING) ---------- */
  function handlePreviousPage() {
    setCurrentPage(prev => Math.max(prev - 1, 1));
  }

  function handleNextPage() {
    setCurrentPage(prev => Math.min(prev + 1, totalPages));
  }

  /* ---------- Refresh Data (FIXED CLOSING BRACE) ---------- */
  async function handleRefresh() {
    try {
      setLoading(true);
      const productsData = await apiRequest("/v2/products/", { method: "GET" });
      const stockData = await apiRequest("/v2/stock/", { method: "GET" });

      const prods = Array.isArray(productsData) ? productsData : [];
      const stocks = Array.isArray(stockData) ? stockData : [];

      setProducts(prods);
      setAllStockData(stocks);

      const total = prods.length;
      const active = prods.filter((p) => p.active !== false).length;
      setStats({ total, active, lowStock: 0, outOfStock: 0 });

      toast("Data refreshed", "success");
    } catch (err) {
      toast(err?.message || "Refresh failed", "error");
    } finally {
      setLoading(false);
    }
  }


  // Function to fetch stock for a product
  async function fetchProductStock(productId) {
    try {
      setLoadingStock(true);
      const stockData = await apiRequest(`/v2/stock/?product_id=${productId}`, { method: "GET" });
      setProductStock(Array.isArray(stockData) ? stockData : []);
    } catch (err) {
      console.error(err);
      toast(err.message || "Failed to load stock data", "error");
      setProductStock([]);
    } finally {
      setLoadingStock(false);
    }
  }


  // Function to handle stock modal open
  function handleOpenStockModal(product) {
    setSelectedProduct(product);
    setShowStockModal(true);
    fetchProductStock(product.id);
  }

  // Get unique plants and categories
  const plants = useMemo(() => {
    return [...new Set(products.map(p => p.plant_name).filter(Boolean))].sort();
  }, [products]);

  const categories = useMemo(() => {
    return [...new Set(products.map(p => p.main_category).filter(Boolean))].sort();
  }, [products]);

  // Calculate stock quantity for each product
  const productsWithStock = useMemo(() => {
    return products.map(product => {
      const stockEntries = allStockData.filter(stock => stock.product_id === product.id);
      const totalStock = stockEntries.reduce((sum, stock) => sum + stock.quantity, 0);
      return {
        ...product,
        totalStock: totalStock,
        stockEntries: stockEntries
      };
    });
  }, [products, allStockData]);

  // Filter and Pagination logic (UPDATED to use productsWithStock)
  const filteredProducts = useMemo(() => {
    return productsWithStock.filter(product => {
      const matchesSearch =
        !searchQuery ||
        product.product_name?.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesCode = !selectedCode || product.product_code === selectedCode;
      const matchesMRP = !selectedMRP || product.mrp == selectedMRP;
      const matchesLife = !selectedLife || product.life_of_product_in_months == selectedLife;
      const matchesPlant = !selectedPlant || product.plant_name === selectedPlant;
      const matchesCategory = !selectedCategory || product.main_category === selectedCategory;
      const matchesWeight = !selectedWeight || product.weight === selectedWeight;

      return matchesSearch && matchesCode && matchesMRP && matchesLife && matchesPlant && matchesCategory && matchesWeight;
    });
  }, [productsWithStock, searchQuery, selectedCode, selectedMRP, selectedLife, selectedPlant, selectedCategory, selectedWeight]);

  const totalPages = useMemo(() => {
    return Math.ceil(filteredProducts.length / itemsPerPage);
  }, [filteredProducts, itemsPerPage]);

  const paginatedProducts = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredProducts.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredProducts, currentPage, itemsPerPage]);



  // Selection handlers (FIXED CLOSING BRACE)
  const toggleSelectAll = () => {
    const allCurrentIds = paginatedProducts.map(p => p.id);
    const allSelected = allCurrentIds.every(id => selectedIds.includes(id));

    if (allSelected) {
      setSelectedIds(prev => prev.filter(id => !allCurrentIds.includes(id)));
    } else {
      setSelectedIds(prev => [...new Set([...prev, ...allCurrentIds])]);
    }
  };

  const toggleSelectOne = (id) => {
    setSelectedIds(prev =>
      prev.includes(id)
        ? prev.filter(itemId => itemId !== id)
        : [...prev, id]
    );
  };

  /* ---------- Delete Single Product (FIXED CLOSING BRACES) ---------- */
  async function handleDeleteOne(product) {
    if (!window.confirm(`Are you sure you want to delete "${product.product_name}"?`)) {
      return;
    }

    try {
      await apiRequest(`/v2/products/${product.id}`, { method: "DELETE" });
      setProducts(prev => prev.filter(p => p.id !== product.id));
      toast("Product deleted successfully", "success");
    } catch (err) {
      console.error(err);
      toast(err.message || "Failed to delete product", "error");
    }
  }


  /* ---------- Delete Multiple Products (FIXED CLOSING BRACES) ---------- */
  async function handleBatchDelete() {
    if (selectedIds.length === 0) {
      toast("No products selected", "error");
      return;
    }

    if (!window.confirm(`Are you sure you want to delete ${selectedIds.length} product(s)? This action cannot be undone.`)) {
      return;
    }

    setDeleting(true);
    try {
      // Delete each product
      const deletePromises = selectedIds.map(id =>
        apiRequest(`/v2/products/${id}`, { method: "DELETE" })
      );

      await Promise.all(deletePromises);

      setProducts(prev => prev.filter(p => !selectedIds.includes(p.id)));
      setSelectedIds([]);
      toast(`${selectedIds.length} product(s) deleted successfully`, "success");
    } catch (err) {
      console.error(err);
      toast(err.message || "Failed to delete products", "error");
    } finally {
      setDeleting(false);
    }
  }


  /* ---------- Edit Product (UNCHANGED) ---------- */
  function handleEditProduct(product) {
    setEditingProduct(product);
    setShowAddProduct(true);
  }

  /* ---------- Save Product (FIXED CLOSING BRACE - NOTE: isEditing is not defined here) ---------- */
  // The original placeholder for this function is removed, as its implementation should be inside the Drawer component.



  return (
    <div className="min-h-screen flex bg-gray-50 dark:bg-gray-900 transition-colors">
      <AdminSidebar />

      <div className="flex-1 p-6 md:p-8">
        {/* Header - FIXED JSX ATTRIBUTE CLOSING BRACES */}
        <div className="flex items-start justify-between gap-4 mb-8">
          <div className="flex items-center gap-3">
            <div className="bg-indigo-50 dark:bg-indigo-900/20 p-3 rounded-xl">
              <FiPackage className="text-indigo-600 dark:text-indigo-300 w-7 h-7" />
            </div>
            <div>
              <h1 className="text-3xl font-extrabold text-gray-900 dark:text-gray-100">
                Inventory Management
              </h1>
              <p className="text-md text-gray-500 dark:text-gray-400">
                Manage your product catalog, prices, and stock operations.
              </p>
            </div>
          </div>

          <button
            onClick={handleRefresh}
            disabled={loading}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-sm font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors disabled:opacity-50 shadow-sm"
          >
            <FiRefreshCw className={loading ? "animate-spin w-4 h-4" : "w-4 h-4"} />
            Refresh Data
          </button>
        </div>

        {/* Stats Cards - DECREASED SIZE */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 **gap-4** mb-6">
          <StatCard
            icon={<FiLayers className="w-5 h-5" />}
            label="Total Products"
            value={stats.total}
            color="indigo"
          />
          <StatCard
            icon={<FiCheckCircle className="w-5 h-5" />}
            label="Active Products"
            value={stats.active}
            color="emerald"
          />
          <StatCard
            icon={<FiTag className="w-5 h-5" />}
            label="Unique Categories"
            value={categories.length}
            color="amber"
          />
          <StatCard
            icon={<FiMapPin className="w-5 h-5" />}
            label="Active Plants"
            value={plants.length}
            color="purple"
          />
        </div>

        {/* Action Buttons - DECREASED SIZE */}
        <div className="grid grid-cols-1 md:grid-cols-3 **gap-4** mb-6">
          <ActionCard
            icon={<FiPlus className="w-6 h-6" />}

            buttonText="Add Product"
            color="blue"
            onClick={() => {
              setEditingProduct(null);
              setShowAddProduct(true);
            }}
          />

          <ActionCard
            icon={<FiUpload className="w-6 h-6" />}

            buttonText="Upload File"
            color="purple"
            onClick={() => setShowBulkUpload(true)}
          />

          <ActionCard
            icon={<FiDownload className="w-6 h-6" />}

            buttonText="Export Data"
            color="emerald"
            onClick={() => setShowExport(true)}
          />
        </div>

        {/* Search and Filters - FIXED SYNTAX ERROR ON LINE 467 AND OTHERS */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg border border-gray-100 dark:border-gray-700 p-6 mb-6">
          {/* Filter Toggle Button */}
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Filters</h3>
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="flex items-center gap-2 px-3 py-2 rounded-lg bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
            >
              {showFilters ? (
                <>
                  <FiChevronUp className="w-4 h-4" />
                  <span>Hide Filters</span>
                </>
              ) : (
                <>
                  <FiChevronDown className="w-4 h-4" />
                  <span>Show Filters</span>
                </>
              )}
            </button>
          </div>

          {/* Collapsible Filter Content */}
          {showFilters && (
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {/* Product Name Filter Dropdown */}
              <div className="relative">
                <FiPackage className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <select
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full pl-10 pr-4 py-2.5 border rounded-xl border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-100 text-sm focus:ring-2 focus:ring-blue-500 appearance-none"
                >
                  <option value="">All Products</option>
                  {[...new Set(products.map(product => product.product_name))].map((name, index) => (
                    <option key={index} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
                <FiChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 pointer-events-none" />
              </div>

              {/* Product Code Filter Dropdown */}
              <div className="relative">
                <FiHash className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <select
                  value={selectedCode}
                  onChange={(e) => {
                    setSelectedCode(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full pl-10 pr-4 py-2.5 border rounded-xl border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-100 text-sm focus:ring-2 focus:ring-blue-500 appearance-none"
                >
                  <option value="">All Codes</option>
                  {[...new Set(products.map(product => product.product_code))].map((code, index) => (
                    <option key={index} value={code}>
                      {code}
                    </option>
                  ))}
                </select>
                <FiChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 pointer-events-none" />
              </div>

              {/* MRP Filter Dropdown */}
              <div className="relative">
                <FiDollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <select
                  value={selectedMRP}
                  onChange={(e) => {
                    setSelectedMRP(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full pl-10 pr-4 py-2.5 border rounded-xl border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-100 text-sm focus:ring-2 focus:ring-blue-500 appearance-none"
                >
                  <option value="">All MRP</option>
                  {[...new Set(products.map(product => product.mrp))].map((mrp, index) => (
                    <option key={index} value={mrp}>
                      ₹{mrp}
                    </option>
                  ))}
                </select>
                <FiChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 pointer-events-none" />
              </div>

              {/* Life of Product Filter Dropdown */}
              <div className="relative">
                <FiClock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <select
                  value={selectedLife}
                  onChange={(e) => {
                    setSelectedLife(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full pl-10 pr-4 py-2.5 border rounded-xl border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-100 text-sm focus:ring-2 focus:ring-blue-500 appearance-none"
                >
                  <option value="">All Lifespans</option>
                  {[...new Set(products.map(product => product.life_of_product_in_months))].map((life, index) => (
                    <option key={index} value={life}>
                      {life} months
                    </option>
                  ))}
                </select>
                <FiChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 pointer-events-none" />
              </div>

              {/* Plant Filter Dropdown */}
              <div className="relative">
                <FiMapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <select
                  value={selectedPlant}
                  onChange={(e) => {
                    setSelectedPlant(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full pl-10 pr-4 py-2.5 border rounded-xl border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-100 text-sm focus:ring-2 focus:ring-blue-500 appearance-none"
                >
                  <option value="">All Plants</option>
                  {plants.map(plant => (
                    <option key={plant} value={plant}>{plant}</option>
                  ))}
                </select>
                <FiChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 pointer-events-none" />
              </div>

              {/* Category Filter Dropdown */}
              <div className="relative">
                <FiTag className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <select
                  value={selectedCategory}
                  onChange={(e) => {
                    setSelectedCategory(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full pl-10 pr-4 py-2.5 border rounded-xl border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-100 text-sm focus:ring-2 focus:ring-blue-500 appearance-none"
                >
                  <option value="">All Categories</option>
                  {categories.map(category => (
                    <option key={category} value={category}>{category}</option>
                  ))}
                </select>
                <FiChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 pointer-events-none" />
              </div>

              {/* Weight Filter Dropdown */}
              <div className="relative">
                <FiActivity className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <select
                  value={selectedWeight}
                  onChange={(e) => {
                    setSelectedWeight(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full pl-10 pr-4 py-2.5 border rounded-xl border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-100 text-sm focus:ring-2 focus:ring-blue-500 appearance-none"
                >
                  <option value="">All Weights</option>
                  {[...new Set(products.map(product => product.weight))].map((weight, index) => (
                    <option key={index} value={weight}>
                      {weight}
                    </option>
                  ))}
                </select>
                <FiChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 pointer-events-none" />
              </div>

              {/* Clear Filters Button */}
              <button
                onClick={() => {
                  setSearchQuery("");
                  setSelectedCode("");
                  setSelectedMRP("");
                  setSelectedLife("");
                  setSelectedPlant("");
                  setSelectedCategory("");
                  setSelectedWeight("");
                  setCurrentPage(1);
                }}
                className="px-4 py-2.5 border rounded-xl border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 text-sm font-medium hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              >
                Clear Filters
              </button>
            </div>
          )}

          <div className="mt-5 flex items-center justify-between text-sm pt-4 border-t border-gray-100 dark:border-gray-700">
            <span className="text-gray-600 dark:text-gray-400 font-medium">
              Displaying <span className="font-semibold text-gray-800 dark:text-gray-200">{filteredProducts.length}</span> of {products.length} total products
            </span>

            {selectedIds.length > 0 && (
              <button
                onClick={handleBatchDelete}
                disabled={deleting}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-red-600 text-white font-semibold hover:bg-red-700 disabled:opacity-50 transition-colors shadow-md"
              >
                <FiTrash2 className="w-4 h-4" />
                {deleting ? 'Deleting...' : `Delete Selected (${selectedIds.length})`}
              </button>
            )}
          </div>
        </div>

        {/* Products Table - FIXED JSX ATTRIBUTE CLOSING BRACES */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-100 dark:border-gray-700 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-900 border-b-2 border-indigo-500 dark:border-indigo-400">
                <tr>
                  <th className="px-4 py-3 text-left">
                    <input
                      type="checkbox"
                      checked={paginatedProducts.length > 0 && paginatedProducts.every(p => selectedIds.includes(p.id))}
                      onChange={toggleSelectAll}
                      className="h-4 w-4 rounded-md border-gray-300 dark:border-gray-600 text-indigo-600 focus:ring-indigo-500"
                    />
                  </th>
                  <TableHeader label="Product Code" />
                  <TableHeader label="Product Name" />
                  <TableHeader label="MRP" icon={FiDollarSign} />
                  <TableHeader label="Quantity" icon={FiDatabase} />
                  <th className="px-6 py-3 text-center text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-100 dark:divide-gray-700">
                {loading ? (
                  <tr>
                    <td colSpan="6" className="px-6 py-8 text-center text-md text-indigo-500 dark:text-indigo-400 font-medium">
                      <FiRefreshCw className="inline animate-spin mr-2 w-5 h-5" /> Loading Product Data...
                    </td>
                  </tr>
                ) : paginatedProducts.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="px-6 py-8 text-center text-md text-gray-500 dark:text-gray-400">
                      <FiAlertCircle className="inline mr-2 w-5 h-5" /> No products found matching your criteria.
                    </td>
                  </tr>
                ) : (
                  paginatedProducts.map((product) => (
                    <tr
                      key={product.id}
                      className={`hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors ${selectedIds.includes(product.id) ? 'bg-blue-50 dark:bg-blue-900/20 border-l-4 border-blue-500' : ''
                        }`}
                    >
                      <td className="px-4 py-4">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(product.id)}
                          onChange={() => toggleSelectOne(product.id)}
                          className="h-4 w-4 rounded-md border-gray-300 dark:border-gray-600 text-blue-600 focus:ring-blue-500"
                        />
                      </td>
                      <td className="px-6 py-4 text-sm font-semibold text-gray-900 dark:text-gray-100 font-mono">
                        {product.product_code}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-800 dark:text-gray-200">
                        <div className="max-w-xs truncate font-medium" title={product.product_name}>
                          {product.product_name}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm font-extrabold text-emerald-600 dark:text-emerald-400">
                        ₹{product.mrp}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-400">
                        {product.totalStock || 0}
                      </td>
                      <td className="px-6 py-4 text-center">
                        <div className="inline-flex items-center gap-2">
                          <button
                            onClick={() => handleOpenStockModal(product)}
                            className="p-2 rounded-xl bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-200 dark:hover:bg-indigo-800/40 transition-colors shadow-sm"
                            title="Stock"
                          >
                            <FiDatabase className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleEditProduct(product)}
                            className="p-2 rounded-xl bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 hover:bg-blue-200 dark:hover:bg-blue-800/40 transition-colors shadow-sm"
                            title="Edit"
                          >
                            <FiEdit3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteOne(product)}
                            className="p-2 rounded-xl bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 hover:bg-red-200 dark:hover:bg-red-800/40 transition-colors shadow-sm"
                            title="Delete"
                          >
                            <FiTrash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination - FIXED JSX ATTRIBUTE CLOSING BRACES */}
          {totalPages > 1 && (
            <div className="px-6 py-4 border-t border-gray-200 dark:border-gray-700 flex items-center justify-between">
              <button
                className="px-4 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-l hover:bg-gray-100 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-400 dark:hover:bg-gray-700"
                onClick={handlePreviousPage}
                disabled={currentPage === 1}
              >
                Previous
              </button>
              <button
                className="px-4 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-r hover:bg-gray-100 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-400 dark:hover:bg-gray-700"
                onClick={handleNextPage}
                disabled={currentPage === totalPages}
              >
                Next
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Modals - Components below are updated to match new style - FIXED JSX ATTRIBUTE CLOSING BRACES */}
      {showAddProduct && (
        <AddProductDrawer
          product={editingProduct}
          onClose={() => {
            setShowAddProduct(false);
            setEditingProduct(null);
          }}
          onSuccess={() => {
            setShowAddProduct(false);
            setEditingProduct(null);
            handleRefresh();
          }}
        />
      )}

      {showBulkUpload && (
        <BulkUploadModal
          onClose={() => setShowBulkUpload(false)}
          onSuccess={() => {
            setShowBulkUpload(false);
            handleRefresh();
          }}
        />
      )}

      {showExport && (
        <ExportModal
          onClose={() => setShowExport(false)}
          products={products}
        />
      )}

      {/* Stock Modal - FIXED JSX ATTRIBUTE CLOSING BRACES */}
      {showStockModal && (
        <StockModal
          product={selectedProduct}
          stockData={productStock}
          loading={loadingStock}
          onClose={() => setShowStockModal(false)}
          onRefresh={() => {
            if (selectedProduct) {
              fetchProductStock(selectedProduct.id);
              handleRefresh(); // Refresh main data as well
            }
          }}
        />
      )}
    </div>
  );
}


/* ---------- NEW Table Header Component (for minimalistic table) - FIXED CLOSING BRACE ---------- */
function StatCard({ icon, label, value, color }) {
  const colorClasses = {
    indigo: 'text-indigo-600 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-900/20',
    emerald: 'text-emerald-600 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-900/20',
    amber: 'text-amber-600 dark:text-amber-300 bg-amber-50 dark:bg-amber-900/20',
    purple: 'text-purple-600 dark:text-purple-300 bg-purple-50 dark:bg-purple-900/20',
  }[color] || {};

  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-md border border-gray-100 dark:border-gray-700 p-5 transition-transform hover:scale-[1.02]">
      <div className="flex items-center gap-4">
        <div className={`p-3 rounded-xl ${colorClasses}`}>
          {icon}
        </div>
        <div>
          <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{label}</p>
          <p className="text-3xl font-bold text-gray-900 dark:text-gray-100 mt-1">{value}</p>
        </div>
      </div>
    </div>
  );
}

function TableHeader({ label, icon: Icon }) {
  return (
    <th className="px-6 py-3 text-left text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider">
      {Icon && <Icon className="inline-block mr-1 w-4 h-4" />}
      {label}
    </th>
  );
}


/* ---------- Action Card Component - ENHANCED UI/UX - FIXED CLOSING BRACES ---------- */
function ActionCard({ icon, buttonText, color, onClick }) {
  const colorClasses = {
    blue: { bg: 'bg-blue-600', hover: 'hover:bg-blue-700', iconBg: 'bg-blue-100 dark:bg-blue-900/30', iconText: 'text-blue-600 dark:text-blue-300' },
    purple: { bg: 'bg-purple-600', hover: 'hover:bg-purple-700', iconBg: 'bg-purple-100 dark:bg-purple-900/30', iconText: 'text-purple-600 dark:text-purple-300' },
    emerald: { bg: 'bg-emerald-600', hover: 'hover:bg-emerald-700', iconBg: 'bg-emerald-100 dark:bg-emerald-900/30', iconText: 'text-emerald-600 dark:text-emerald-300' },
  }[color] || {};

  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-6 transition-all duration-300 hover:shadow-xl">
      <div className="flex flex-col items-start">


        <button
          onClick={onClick}
          className={`w-full px-4 py-3 rounded-xl text-white font-semibold ${colorClasses.bg} ${colorClasses.hover} transition-colors shadow-lg dark:shadow-none`}
        >
          {buttonText}
        </button>
      </div>
    </div>
  );
}


/* ---------- Add/Edit Product Drawer Component - WIDER & HORIZONTAL LAYOUT ---------- */





// Main Drawer Component
function AddProductDrawer({ product, onClose, onSuccess }) {
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const [categories, setCategories] = useState([]);
  const [loadingCategories, setLoadingCategories] = useState(false);
  const [plantOptions, setPlantOptions] = useState([]);
  const [loadingPlants, setLoadingPlants] = useState(false);
  const isEditing = !!product;

  // Load plants data
  useEffect(() => {
    let mounted = true;
    async function loadPlants() {
      try {
        setLoadingPlants(true);
        const data = await authFetch("/pallets/", { method: "GET" });
        if (!mounted) return;
        setPlantOptions(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error("Failed to load plants:", err);
        if (mounted) toast(err.message || "Failed to load plants", "error");
      } finally {
        if (mounted) setLoadingPlants(false);
      }
    }
    loadPlants();
    return () => { mounted = false; };
  }, []);

  // Form state
  const [form, setForm] = useState({
    product_code: product?.product_code || "",
    plant_name: product?.plant_name || "",
    pellet_size: product?.pellet_size ? String(product.pellet_size) : "",
    product_name: product?.product_name || "",
    mrp: product?.mrp ? String(product.mrp) : "",
    pcs_per_cb: product?.pcs_per_cb ? String(product.pcs_per_cb) : "",
    gst_rate: product?.gst_rate ? String(product.gst_rate) : "",
    weight: product?.weight || "",
    main_category: product?.main_category || "",
    life_of_product_in_months: product?.life_of_product_in_months ? String(product.life_of_product_in_months) : "",
    db_per_pcs_basic: product?.db_per_pcs_basic ? String(product.db_per_pcs_basic) : "",
    rss_per_pcs_basic: product?.rss_per_pcs_basic ? String(product.rss_per_pcs_basic) : "",
    cost_per_pcs_basic: product?.cost_per_pcs_basic ? String(product.cost_per_pcs_basic) : "",
  });

  useEffect(() => {
    setForm({
      product_code: product?.product_code || "",
      plant_name: product?.plant_name || "",
      pellet_size: product?.pellet_size ? String(product.pellet_size) : "",
      product_name: product?.product_name || "",
      mrp: product?.mrp ? String(product.mrp) : "",
      pcs_per_cb: product?.pcs_per_cb ? String(product.pcs_per_cb) : "",
      gst_rate: product?.gst_rate ? String(product.gst_rate) : "",
      weight: product?.weight || "",
      main_category: product?.main_category || "",
      life_of_product_in_months: product?.life_of_product_in_months ? String(product.life_of_product_in_months) : "",
      db_per_pcs_basic: product?.db_per_pcs_basic ? String(product.db_per_pcs_basic) : "",
      rss_per_pcs_basic: product?.rss_per_pcs_basic ? String(product.rss_per_pcs_basic) : "",
      cost_per_pcs_basic: product?.cost_per_pcs_basic ? String(product.cost_per_pcs_basic) : "",
    });
  }, [product]);

  // Load categories
  useEffect(() => {
    let mounted = true;
    async function loadCategories() {
      try {
        setLoadingCategories(true);
        const data = await apiRequest("/categories/", { method: "GET" });
        if (!mounted) return;
        setCategories(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error("Failed to load categories:", err);
        if (mounted) toast(err?.message || "Failed to load categories", "error");
      } finally {
        if (mounted) setLoadingCategories(false);
      }
    }
    loadCategories();
    return () => { mounted = false; };
  }, []);

  // Calculations
  const calculated = useMemo(() => {
    const P = parseFloat(form.db_per_pcs_basic) || 0;
    const W = parseFloat(form.rss_per_pcs_basic) || 0;
    const F = parseFloat(form.pcs_per_cb) || 0;
    const G = parseFloat(form.gst_rate) || 0;
    const M = parseFloat(form.cost_per_pcs_basic) || 0; // Use manually entered value

    const N = M * F;
    const costPerCBWithGST = N + (N * G / 100);

    const dbPerPcsWithGST = P + (P * G / 100);
    const U = P * F;
    const dbPerCBWithGST = U + (U * G / 100);

    const rssPerPcsWithGST = W + (W * G / 100);
    const Y = W * F;
    const rssPerCBWithGST = Y + (Y * G / 100);

    const marginDB = M !== 0 ? ((P - M) / M * 100) : 0;
    const marginRSS = M !== 0 ? ((W - M) / M * 100) : 0;
    const marginDiff = marginDB - marginRSS;

    return {
      costPerPcsBasic: M.toFixed(4),
      costPerCBBasic: N.toFixed(4),
      costPerCBWithGST: costPerCBWithGST.toFixed(4),
      dbPerPcsWithGST: dbPerPcsWithGST.toFixed(4),
      dbPerCBBasic: U.toFixed(4),
      dbPerCBWithGST: dbPerCBWithGST.toFixed(4),
      rssPerPcsWithGST: rssPerPcsWithGST.toFixed(4),
      rssPerCBBasic: Y.toFixed(4),
      rssPerCBWithGST: rssPerCBWithGST.toFixed(4),
      marginDB: marginDB.toFixed(2),
      marginRSS: marginRSS.toFixed(2),
      marginDiff: marginDiff.toFixed(2),
    };
  }, [form.db_per_pcs_basic, form.rss_per_pcs_basic, form.pcs_per_cb, form.gst_rate, form.cost_per_pcs_basic]);

  // Validation
  const validation = useMemo(() => {
    const errors = [];
    if (!form.product_code.trim()) errors.push("Product code required");
    if (!form.product_name.trim()) errors.push("Product name required");
    if (!form.mrp) errors.push("MRP required");
    if (!form.pcs_per_cb) errors.push("Pieces per CB required");
    if (!form.gst_rate) errors.push("GST rate required");
    return { isValid: errors.length === 0, errors };
  }, [form]);

  async function handleSubmit(e) {
    e?.preventDefault?.();
    if (!validation.isValid) {
      toast(validation.errors[0], "error");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        product_code: form.product_code,
        plant_name: form.plant_name || "",
        pellet_size: parseFloat(form.pellet_size) || 0,
        product_name: form.product_name,
        mrp: parseFloat(form.mrp) || 0,
        pcs_per_cb: parseFloat(form.pcs_per_cb) || 0,
        gst_rate: parseFloat(form.gst_rate) || 0,
        weight: form.weight || "",
        main_category: form.main_category || "",
        life_of_product_in_months: parseFloat(form.life_of_product_in_months) || 0,
        cost_per_pcs_basic: parseFloat(form.cost_per_pcs_basic) || 0,
        db_per_pcs_basic: parseFloat(form.db_per_pcs_basic) || 0,
        rss_per_pcs_basic: parseFloat(form.rss_per_pcs_basic) || 0,
      };

      if (isEditing) {
        await apiRequest(`/v2/products/${product.id}`, { method: "PUT", body: payload });
        toast("Product updated successfully", "success");
      } else {
        await apiRequest("/v2/products/", { method: "POST", body: payload });
        toast("Product created successfully", "success");
      }

      onSuccess?.();
    } catch (err) {
      console.error(err);
      toast(err?.message || `Failed to ${isEditing ? "update" : "create"} product`, "error");
    } finally {
      setSaving(false);
    }
  }

  const renderCategoryOption = (cat) => {
    if (!cat) return null;
    if (typeof cat === "string") return { key: cat, value: cat, label: cat };
    if (typeof cat === "object") {
      const key = cat.id ?? cat.name ?? JSON.stringify(cat);
      const label = cat.name ?? String(cat);
      return { key, value: cat.name ?? key, label };
    }
    return { key: String(cat), value: String(cat), label: String(cat) };
  };

  return (
    <main className="fixed inset-0 z-50 bg-gradient-to-br from-gray-50 via-blue-100/70 to-purple-100/70 dark:from-gray-900 dark:via-gray-900 dark:to-gray-800 overflow-hidden flex flex-col animate-fadeIn">

      {/* Sticky Header (Compact) */}
      <header className="sticky top-0 z-10 flex-shrink-0 bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl border-b border-gray-200 dark:border-gray-700 shadow-sm">
        <div className="px-3 sm:px-5 lg:px-6 py-3 sm:py-4"> {/* Reduced padding */}
          <div className="flex items-center justify-between gap-3"> {/* Reduced gap */}
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <button
                onClick={onClose}
                className="flex-shrink-0 p-2 rounded-lg bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-600 transition-all hover:scale-105 active:scale-95" // Reduced padding and changed rounded-xl to rounded-lg
                aria-label="Close"
              >
                <FiX className="w-4 h-4" /> {/* Reduced icon size */}
              </button>
              <div className="min-w-0 flex-1">
                <h2 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-gray-100 truncate"> {/* Reduced max font size */}
                  {isEditing ? "Edit Product" : "Add New Product"}
                </h2>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 hidden sm:block">
                  {isEditing ? "Update product information" : "Fill in the details to create a new product"}
                </p>
              </div>
            </div>
            <button
              onClick={handleSubmit}
              disabled={saving || !validation.isValid}
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg hover:shadow-xl hover:scale-105 active:scale-95" // Reduced padding and gap
            >
              {saving ? (
                <>
                  <FiLoader className="w-4 h-4 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <FiCheck className="w-4 h-4" />
                  <span>{isEditing ? "Update Product" : "Save Product"}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main scrollable content (Compact) */}
      <div className="flex-1 overflow-y-auto">
        <div className="px-3 sm:px-5 lg:px-6 py-4 sm:py-6 max-w-[1920px] mx-auto"> {/* Reduced padding */}
          <form onSubmit={handleSubmit} className="pb-16 sm:pb-6"> {/* Reduced mobile padding-bottom */}

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 sm:gap-6"> {/* Reduced gap */}

              {/* LEFT COLUMN - Product Details */}
              <div className="space-y-4 sm:space-y-5"> {/* Reduced space-y */}

                {/* Unified Product Details Container */}
                <section className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden transition-all hover:shadow-md">

                  {/* Main Header (Compact) */}
                  <div className="px-4 py-3 bg-gradient-to-r from-blue-50 via-green-50 to-purple-50 dark:from-gray-700 dark:to-gray-700 border-b border-gray-200 dark:border-gray-600"> {/* Reduced padding */}
                    <div className="flex items-center gap-2"> {/* Reduced gap */}
                      <div className="p-1.5 bg-gradient-to-r from-blue-500 to-purple-500 rounded-lg"> {/* Reduced padding */}
                        <FiPackage className="w-4 h-4 text-white" /> {/* Reduced icon size */}
                      </div>
                      <div>
                        <h3 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white">Product Details</h3>
                        <p className="text-xs text-gray-500 dark:text-gray-400 hidden sm:block">Complete product information and pricing</p>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 sm:p-5 space-y-4 sm:space-y-5"> {/* Reduced padding and space-y */}

                    {/* Basic Information Section */}
                    <div>
                      <div className="flex items-center gap-2 mb-3"> {/* Reduced mb-4 to mb-3 */}
                        <div className="p-1.5 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                          <FiPackage className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                        </div>
                        <h4 className="text-sm font-bold text-gray-900 dark:text-white uppercase tracking-wide">Basic Information</h4>
                        <div className="flex-1 h-px bg-gradient-to-r from-gray-300 to-transparent dark:from-gray-600"></div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4"> {/* Reduced gap */}
                        <FormField
                          label="Product Code"
                          required
                          value={form.product_code}
                          onChange={(e) => setForm({ ...form, product_code: e.target.value })}
                          placeholder="e.g., PRD-001"
                        />

                        <FormField
                          label="Product Name"
                          required
                          value={form.product_name}
                          onChange={(e) => setForm({ ...form, product_name: e.target.value })}
                          placeholder="Enter product name"
                        />

                        <div className="relative">
                          <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5"> {/* Reduced mb-2 to mb-1.5 */}
                            Plant Name *
                          </label>
                          <div className="relative">
                            <select
                              required
                              value={form.plant_name}
                              onChange={(e) => setForm({ ...form, plant_name: e.target.value })}
                              disabled={loadingPlants}
                              className="w-full px-3 py-2.5 border border-gray-300 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-900 text-gray-800 dark:text-gray-100 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all appearance-none disabled:opacity-50 disabled:cursor-not-allowed" // Reduced padding
                            >
                              <option value="">{loadingPlants ? "Loading..." : "Select Plant"}</option>
                              {plantOptions.map((plant) => (
                                <option key={plant.id} value={plant.pallet_name}>
                                  {plant.pallet_name}
                                </option>
                              ))}
                            </select>
                            <FiChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none w-4 h-4" /> {/* Added size */}
                          </div>
                        </div>

                        <FormField
                          label="Pellet Size (mm)"
                          type="number"
                          value={form.pellet_size}
                          onChange={(e) => setForm({ ...form, pellet_size: e.target.value })}
                          placeholder="0.00"
                          step="0.01"
                        />

                        <FormField
                          label="Weight"
                          value={form.weight}
                          onChange={(e) => setForm({ ...form, weight: e.target.value })}
                          placeholder="e.g., 500g"
                        />

                        <div className="relative">
                          <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5"> {/* Reduced mb-2 to mb-1.5 */}
                            Main Category
                          </label>
                          <div className="relative">
                            <select
                              value={form.main_category}
                              onChange={(e) => setForm({ ...form, main_category: e.target.value })}
                              disabled={loadingCategories}
                              className="w-full px-3 py-2.5 border border-gray-300 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-900 text-gray-800 dark:text-gray-100 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all appearance-none disabled:opacity-50 disabled:cursor-not-allowed" // Reduced padding
                            >
                              <option value="">{loadingCategories ? "Loading..." : "Select Category"}</option>
                              {categories.map((category) => {
                                const opt = renderCategoryOption(category);
                                return <option key={opt.key} value={opt.value}>{opt.label}</option>;
                              })}
                            </select>
                            <FiChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none w-4 h-4" /> {/* Added size */}
                          </div>
                        </div>

                        <FormField
                          label="Life of Product (Months)"
                          type="number"
                          value={form.life_of_product_in_months}
                          onChange={(e) => setForm({ ...form, life_of_product_in_months: e.target.value })}
                          placeholder="12"
                        />
                      </div>
                    </div>

                    {/* Pricing & Packaging */}
                    <div>
                      <div className="flex items-center gap-2 mb-3"> {/* Reduced mb-4 to mb-3 */}
                        <div className="p-1.5 bg-green-100 dark:bg-green-900/30 rounded-lg">
                          <FiDollarSign className="w-4 h-4 text-green-600 dark:text-green-400" />
                        </div>
                        <h4 className="text-sm font-bold text-gray-900 dark:text-white uppercase tracking-wide">Pricing & Packaging</h4>
                        <div className="flex-1 h-px bg-gradient-to-r from-gray-300 to-transparent dark:from-gray-600"></div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4"> {/* Reduced gap */}
                        <FormField
                          label="MRP"
                          required
                          type="number"
                          value={form.mrp}
                          onChange={(e) => setForm({ ...form, mrp: e.target.value })}
                          placeholder="0.00"
                          step="0.01"
                          icon={<span className="text-gray-500">₹</span>}
                        />

                        <FormField
                          label="Pieces per CB"
                          required
                          type="number"
                          value={form.pcs_per_cb}
                          onChange={(e) => setForm({ ...form, pcs_per_cb: e.target.value })}
                          placeholder="0"
                        />

                        <FormField
                          label="GST Rate"
                          required
                          type="number"
                          value={form.gst_rate}
                          onChange={(e) => setForm({ ...form, gst_rate: e.target.value })}
                          placeholder="0.00"
                          step="0.01"
                          icon={<span className="text-gray-500">%</span>}
                        />

                        <FormField
                          label="Cost per PC (Basic)"
                          type="number"
                          value={form.cost_per_pcs_basic}
                          onChange={(e) => setForm({ ...form, cost_per_pcs_basic: e.target.value })}
                          placeholder="0.00"
                          step="0.01"
                          icon={<span className="text-gray-500">₹</span>}
                        />
                      </div>
                    </div>

                    {/* Cost & Pricing Details */}
                    <div>
                      <div className="flex items-center gap-2 mb-3"> {/* Reduced mb-4 to mb-3 */}
                        <div className="p-1.5 bg-purple-100 dark:bg-purple-900/30 rounded-lg">
                          <FiTrendingUp className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                        </div>
                        <h4 className="text-sm font-bold text-gray-900 dark:text-white uppercase tracking-wide">Cost Details</h4>
                        <div className="flex-1 h-px bg-gradient-to-r from-gray-300 to-transparent dark:from-gray-600"></div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4"> {/* Reduced gap */}
                        <FormField
                          label="DB per PC (Basic)"
                          type="number"
                          value={form.db_per_pcs_basic}
                          onChange={(e) => setForm({ ...form, db_per_pcs_basic: e.target.value })}
                          placeholder="0.00"
                          step="0.01"
                          icon={<span className="text-gray-500">₹</span>}
                        />

                        <FormField
                          label="RSS per PC (Basic)"
                          type="number"
                          value={form.rss_per_pcs_basic}
                          onChange={(e) => setForm({ ...form, rss_per_pcs_basic: e.target.value })}
                          placeholder="0.00"
                          step="0.01"
                          icon={<span className="text-gray-500">₹</span>}
                        />
                      </div>
                    </div>

                  </div>
                </section>

              </div>

              {/* RIGHT COLUMN - Calculated Values */}
              <section className="bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 dark:from-gray-800 dark:via-gray-800 dark:to-gray-700 rounded-2xl shadow-lg border-2 border-blue-200 dark:border-gray-600 overflow-hidden sticky top-4">
                <div className="px-4 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 border-b border-blue-700">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 bg-white/20 backdrop-blur rounded-lg">
                      <FiActivity className="w-4 h-4 text-white" />
                    </div>
                    <div>
                      <h3 className="text-base sm:text-lg font-bold text-white">Calculated Values</h3>
                      <p className="text-xs text-blue-100 hidden sm:block">Auto-calculated fields based on your inputs</p>
                    </div>
                  </div>
                </div>

                <div className="p-4 sm:p-5 space-y-4 max-h-[calc(100vh-10rem)] overflow-y-auto">

                  {/* NEW 2-Column Grid for Cost and Margin */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">

                    {/* Cost Calculations (Column 1) */}
                    <div>
                      <h4 className="text-sm font-bold text-gray-700 dark:text-gray-300 mb-2 flex items-center gap-2">
                        <div className="w-1 h-4 bg-blue-500 rounded-full"></div>
                        Cost Calculations
                      </h4>
                      <div className="space-y-3">
                        <ReadOnlyField label="Cost per Pcs (Basic)" value={calculated.costPerPcsBasic} />
                        <ReadOnlyField label="Cost per CB (Basic)" value={calculated.costPerCBBasic} />
                        <ReadOnlyField label="Cost Per CB w/GST" value={calculated.costPerCBWithGST} highlight />
                      </div>
                    </div>

                    {/* Margin Analysis (Column 2) */}
                    <div>
                      <h4 className="text-sm font-bold text-gray-700 dark:text-gray-300 mb-2 flex items-center gap-2">
                        <div className="w-1 h-4 bg-amber-500 rounded-full"></div>
                        Margin Analysis
                      </h4>
                      <div className="space-y-3">
                        <MarginField label="Margin DB" value={calculated.marginDB} />
                        <MarginField label="Margin RSS" value={calculated.marginRSS} />
                        <MarginField label="Margin Diff" value={calculated.marginDiff} isDiff />
                      </div>
                    </div>

                  </div>

                  {/* Original DB & RSS Calculations - 2 Column Grid (Kept as is) */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">

                    {/* DB Calculations */}
                    <div>
                      <h4 className="text-sm font-bold text-gray-700 dark:text-gray-300 mb-2 flex items-center gap-2">
                        <div className="w-1 h-4 bg-green-500 rounded-full"></div>
                        DB Calculations
                      </h4>
                      <div className="space-y-3">
                        <ReadOnlyField label="DB Per Pcs w/GST" value={calculated.dbPerPcsWithGST} />
                        <ReadOnlyField label="DB per CB (Basic)" value={calculated.dbPerCBBasic} />
                        <ReadOnlyField label="DB Per CB w/GST" value={calculated.dbPerCBWithGST} highlight />
                      </div>
                    </div>

                    {/* RSS Calculations */}
                    <div>
                      <h4 className="text-sm font-bold text-gray-700 dark:text-gray-300 mb-2 flex items-center gap-2">
                        <div className="w-1 h-4 bg-purple-500 rounded-full"></div>
                        RSS Calculations
                      </h4>
                      <div className="space-y-3">
                        <ReadOnlyField label="RSS Per Pcs w/GST" value={calculated.rssPerPcsWithGST} />
                        <ReadOnlyField label="RSS per CB (Basic)" value={calculated.rssPerCBBasic} />
                        <ReadOnlyField label="RSS Per CB w/GST" value={calculated.rssPerCBWithGST} highlight />
                      </div>
                    </div>

                  </div>


                </div>
              </section>

            </div>

          </form>
        </div>
      </div>

      {/* Sticky Mobile Footer (Compact) */}
      <div className="sm:hidden sticky bottom-0 flex-shrink-0 bg-white/95 dark:bg-gray-800/95 backdrop-blur-xl border-t-2 border-gray-200 dark:border-gray-700 px-3 py-2 safe-bottom shadow-2xl"> {/* Reduced padding */}
        <div className="flex gap-2"> {/* Reduced gap */}
          <button
            type="button"
            onClick={onClose}
            className="flex-1 px-3 py-2.5 rounded-xl border-2 border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 font-semibold hover:bg-gray-50 dark:hover:bg-gray-700 transition-all active:scale-95" // Reduced padding
            disabled={saving}
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={saving || !validation.isValid}
            className="flex-1 px-3 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 shadow-lg active:scale-95 transition-all" // Reduced padding and gap
          >
            {saving ? (
              <>
                <FiLoader className="w-5 h-5 animate-spin" />
                <span>Saving...</span>
              </>
            ) : (
              <>
                <FiCheck className="w-5 h-5" />
                <span>Save</span>
              </>
            )}
          </button>
        </div>
      </div>
    </main>
  );
}

// Reusable Form Field Component (Compact)
function FormField({ label, required, value, onChange, type = "text", placeholder, icon, step, ...props }) {
  return (
    <div className="group">
      <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5"> {/* Reduced mb-2 to mb-1.5 */}
        {label}
        {required && <span className="text-red-500 ml-1">*</span>}
      </label>
      <div className="relative">
        {icon && (
          <div className="absolute left-2.5 top-1/2 -translate-y-1/2 text-sm font-medium"> {/* Adjusted left position */}
            {icon}
          </div>
        )}
        <input
          type={type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          step={step}
          // Adjusted padding for compactness
          className={`w-full ${icon ? 'pl-7' : 'pl-3'} pr-3 py-2.5 border border-gray-300 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-900 text-gray-800 dark:text-gray-100 text-sm placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all group-hover:border-gray-400 dark:group-hover:border-gray-500`}
          {...props}
        />
      </div>
    </div>
  );
}

// Read-Only Calculated Field Component (Compact)
function ReadOnlyField({ label, value, highlight }) {
  return (
    <div className={`group ${highlight ? 'col-span-1' : ''}`}>
      <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1 uppercase tracking-wide"> {/* Reduced mb-2 to mb-1 */}
        {label}
      </label>
      <div className={`px-3 py-2.5 rounded-xl font-mono text-sm font-bold transition-all ${ // Reduced padding
        highlight
          ? 'bg-gradient-to-r from-blue-100 to-indigo-100 dark:from-blue-900/30 dark:to-indigo-900/30 text-blue-900 dark:text-blue-100 border-2 border-blue-300 dark:border-blue-700 shadow-sm'
          : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-700'
        }`}>
        ₹ {value}
      </div>
    </div>
  );
}

// Margin Field Component with Color Coding (Compact)
function MarginField({ label, value, isDiff }) {
  const numValue = parseFloat(value);
  const isPositive = numValue >= 0;

  return (
    <div className="group">
      <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1 uppercase tracking-wide"> {/* Reduced mb-2 to mb-1 */}
        {label}
      </label>
      <div className={`px-3 py-2.5 rounded-xl font-mono text-sm font-bold border-2 transition-all ${ // Reduced padding
        isDiff
          ? isPositive
            ? 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300 border-green-300 dark:border-green-700'
            : 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 border-red-300 dark:border-red-700'
          : 'bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-700'
        }`}>
        <div className="flex items-center justify-between">
          <span>{value}%</span>
          {isDiff && (
            isPositive ? <FiTrendingUp className="w-3.5 h-3.5" /> : <FiTrendingDown className="w-3.5 h-3.5" /> // Reduced icon size
          )}
        </div>
      </div>
    </div>
  );
}



/* ---------- Bulk Upload Modal - WIDER ---------- */
function BulkUploadModal({ onClose, onSuccess }) {
  const toast = useToast();
  const fileInputRef = useRef(null);
  const [file, setFile] = useState(null);
  // State for bulk processing with loader details
  const [processingStatus, setProcessingStatus] = useState({
    isProcessing: false,
    total: 0,
    processed: 0,
    successes: 0,
    errors: 0,
    currentProductCode: null,
    errorDetails: [], // To store details of failed imports
  });

  // Helper to parse CSV text into an array of objects
  const parseCsv = (csvText) => {
    const [headerLine, ...dataLines] = csvText.trim().split('\n').filter(line => line.trim() !== '');
    if (!headerLine) return { products: [], headers: [] };

    const headers = headerLine.split(',').map(h => h.trim().toLowerCase()); // Lowercase headers for consistency

    const products = dataLines.map(line => {
      const values = line.split(',');
      if (values.length !== headers.length) {
        console.warn("Skipping line due to column count mismatch:", line);
        return null;
      }
      const product = {};
      headers.forEach((header, i) => {
        let value = values[i] ? values[i].trim() : "";
        // Simple value coercion for known number fields
        if (["mrp", "pcs_per_cb", "gst_rate", "life_of_product_in_months", "cost_per_pcs_basic", "db_per_pcs_basic", "rss_per_pcs_basic"].includes(header)) {
          // Attempt to convert to float, default to 0 if parsing fails
          value = parseFloat(value) || 0;
        }
        product[header] = value;
      });
      return product;
    }).filter(p => p !== null && p.product_code); // Filter out lines that failed parsing or have no product code

    return { products, headers };
  };

  async function handleUpload() {
    if (!file) {
      toast("Please select a file first", "error");
      return;
    }

    if (!file.name.toLowerCase().endsWith(".csv")) {
      toast("Only CSV files are supported for bulk import", "error");
      return;
    }

    setProcessingStatus(prev => ({ ...prev, isProcessing: true }));

    // Read and parse the file asynchronously
    const reader = new FileReader();
    reader.onload = async (e) => {
      const csvText = e.target.result;
      const { products: productList } = parseCsv(csvText);

      if (productList.length === 0) {
        toast("File is empty or could not be parsed", "error");
        setProcessingStatus(prev => ({ ...prev, isProcessing: false }));
        return;
      }

      // Initialize status for the processing loop
      setProcessingStatus(prev => ({ ...prev, total: productList.length, isProcessing: true, processed: 0, successes: 0, errors: 0, errorDetails: [] }));

      let successfulImports = 0;
      let errors = [];

      // Process 1 product by 1
      for (const product of productList) {
        setProcessingStatus(prev => ({
          ...prev,
          currentProductCode: product.product_code,
          processed: prev.processed + 1,
        }));

        try {
          // API call for single product creation (1 by 1)
          await apiRequest("/v2/products/", { method: "POST", body: product });
          successfulImports++;
          setProcessingStatus(prev => ({ ...prev, successes: prev.successes + 1 }));

        } catch (err) {
          errors.push({
            code: product.product_code,
            message: err.message || "Unknown API error",
          });
          setProcessingStatus(prev => ({ ...prev, errors: prev.errors + 1 }));
        }
      }

      // Finalize status
      setProcessingStatus(prev => ({
        ...prev,
        isProcessing: false,
        currentProductCode: null,
        errorDetails: errors,
      }));

      // Show final toast message
      if (successfulImports > 0) {
        if (errors.length === 0) {
          toast(`Successfully imported ${successfulImports} products!`, "success");
        } else {
          toast(`${successfulImports} products imported, but ${errors.length} failed. See summary for details.`, "warning");
        }
        onSuccess(); // Refresh the main table to show new products
      } else if (errors.length > 0) {
        toast(`Failed to import any products. ${errors.length} errors occurred.`, "error");
      }
    };

    reader.onerror = () => {
      toast("Error reading file", "error");
      setProcessingStatus(prev => ({ ...prev, isProcessing: false }));
    };

    reader.readAsText(file);
  }

  // Determine button state and text
  const isUploadDisabled = processingStatus.isProcessing || !file;
  const uploadButtonText = processingStatus.isProcessing
    ? `Processing ${processingStatus.processed}/${processingStatus.total}`
    : 'Start Import';

  const renderLoaderOrResults = () => {
    const { isProcessing, processed, total, successes, errors, currentProductCode, errorDetails } = processingStatus;

    if (isProcessing) {
      const progress = total > 0 ? Math.round((processed / total) * 100) : 0;
      return (
        <div className="p-5 bg-blue-50 dark:bg-gray-700/50 rounded-xl border border-blue-200 dark:border-blue-900/50 flex flex-col items-center">
          <FiLoader className="w-8 h-8 text-blue-600 dark:text-blue-400 animate-spin mb-3" />
          <p className="text-lg font-semibold text-gray-900 dark:text-gray-100">
            Bulk Import in Progress...
          </p>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            Product: <span className="font-mono font-bold">{currentProductCode || 'Starting...'}</span>
          </p>
          <div className="w-full mt-4">
            <div className="flex justify-between mb-1 text-sm font-medium">
              <span className="text-blue-700 dark:text-blue-300">Progress</span>
              <span className="text-blue-700 dark:text-blue-300">{processed} of {total} ({progress}%)</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2.5 dark:bg-gray-600">
              <div
                className="bg-blue-600 h-2.5 rounded-full transition-all duration-300"
                style={{ width: `${progress}%` }}
              ></div>
            </div>
          </div>
          <div className="flex justify-around w-full mt-4 text-xs font-medium">
            <span className="text-green-600 dark:text-green-400 flex items-center gap-1"><FiCheckCircle className="w-4 h-4" /> Successes: {successes}</span>
            <span className="text-red-600 dark:text-red-400 flex items-center gap-1"><FiAlertTriangle className="w-4 h-4" /> Errors: {errors}</span>
          </div>
        </div>
      );
    }

    if (processed > 0 && !isProcessing) {
      return (
        <div className="p-5 bg-gray-50 dark:bg-gray-700/50 rounded-xl border border-gray-200 dark:border-gray-700">
          <h4 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-3 flex items-center gap-2">
            <FiFileText className="w-5 h-5 text-indigo-600 dark:text-indigo-400" /> Import Summary
          </h4>
          <div className="grid grid-cols-2 gap-3 mb-4">
            <SummaryStat label="Total Records" value={total} color="indigo" />
            <SummaryStat label="Successfully Imported" value={successes} color="green" />
            <SummaryStat label="Failed Records" value={errors} color="red" />
            <SummaryStat label="Records Processed" value={processed} color="blue" />
          </div>

          {errorDetails.length > 0 && (
            <div className="mt-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-900 rounded-lg max-h-40 overflow-y-auto">
              <h5 className="text-sm font-bold text-red-800 dark:text-red-300 mb-2 flex items-center gap-1">
                <FiAlertTriangle className="w-4 h-4" /> Error Details ({errorDetails.length})
              </h5>
              <ul className="space-y-1 text-xs text-red-700 dark:text-red-400 list-disc pl-5">
                {errorDetails.slice(0, 10).map((err, index) => (
                  <li key={index}>
                    <span className="font-mono font-semibold">{err.code}:</span> {err.message}
                  </li>
                ))}
                {errorDetails.length > 10 && <li>... and {errorDetails.length - 10} more errors.</li>}
              </ul>
            </div>
          )}
          <button
            onClick={() => setProcessingStatus({ isProcessing: false, total: 0, processed: 0, successes: 0, errors: 0, currentProductCode: null, errorDetails: [] })}
            className="mt-4 w-full px-4 py-2 text-sm rounded-xl bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
          >
            Clear Summary
          </button>
        </div>
      );
    }

    return null;
  };


  const requiredColumns = [
    "product_code",
    "plant_name",
    "pellet_size",
    "product_name",
    "mrp",
    "pcs_per_cb",
    "gst_rate",
    "weight",
    "main_category",
    "life_of_product_in_months",
    "cost_per_pcs_basic",
    "db_per_pcs_basic",
    "rss_per_pcs_basic",
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-gradient-to-br from-black/60 via-black/50 to-black/60 backdrop-blur-md" onClick={onClose} />

      {/* Modal Container */}
      <div className="relative bg-white dark:bg-gray-800 rounded-3xl shadow-2xl w-full max-w-lg transform transition-all duration-300 scale-100 border border-gray-200 dark:border-gray-700">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
          <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
            <FiUpload className="w-5 h-5 text-purple-600 dark:text-purple-400" /> Bulk Product Upload
          </h2>
          <button
            onClick={onClose}
            className="p-2 rounded-lg bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-600 transition-all"
            aria-label="Close"
          >
            <FiX className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
            Upload Product CSV for Bulk Import
          </h3>

          <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
            Please ensure your CSV file contains the following **required columns** in any order (case-insensitive):
          </p>
          <ul className="grid grid-cols-2 text-sm text-gray-800 dark:text-gray-200 mb-6 bg-gray-50 dark:bg-gray-700 p-4 rounded-xl border border-gray-200 dark:border-gray-700 max-h-40 overflow-y-auto">
            {requiredColumns.map(column => (
              <li key={column} className="flex items-center gap-1">
                <FiCheck className="w-3 h-3 text-green-500" /> {column}
              </li>
            ))}
          </ul>

          <div className="flex items-center gap-4 mt-6">
            <div className="relative">
              <input type="file" ref={fileInputRef} onChange={(e) => {
                setFile(e.target.files[0]);
                // Clear status when a new file is selected
                setProcessingStatus({ isProcessing: false, total: 0, processed: 0, successes: 0, errors: 0, currentProductCode: null, errorDetails: [] });
              }} className="hidden" />
              <button onClick={() => fileInputRef.current.click()} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700 transition-colors shadow-lg dark:shadow-none" >
                <FiUpload className="w-4 h-4" /> Select File
              </button>
              {file && (
                <span className="ml-4 text-sm text-gray-700 dark:text-gray-300">
                  {file.name}
                </span>
              )}
            </div>

            {/* The new Start Import button with dynamic loader/progress text */}
            <button
              onClick={handleUpload}
              disabled={isUploadDisabled}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-green-600 text-white font-semibold hover:bg-green-700 disabled:opacity-50 transition-colors shadow-lg dark:shadow-none min-w-[150px] justify-center"
            >
              {processingStatus.isProcessing ? (
                <FiLoader className="w-4 h-4 animate-spin" />
              ) : (
                <FiCheck className="w-4 h-4" />
              )}
              {uploadButtonText}
            </button>
          </div>

          {/* NEW: Loader/Results Display */}
          <div className="mt-6">
            {renderLoaderOrResults()}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- Export Modal - WIDER ---------- */
function ExportModal({ onClose, products }) {
  const toast = useToast();
  const [exporting, setExporting] = useState(false);

  // 1. Define the single product data and headers to be exported
  const singleProductData = {
    product_code: 'PRD001',
    plant_name: 'Jamshedpur Plant',
    pellet_size: '4',
    product_name: 'Premium Organic Fertilizer 50000g',
    mrp: 1250,
    pcs_per_cb: 10,
    gst_rate: 12,
    weight: 50000,
    main_category: 'Fertilizer',
    life_of_product_in_months: 24,
    cost_per_pcs_basic: 95,
    db_per_pcs_basic: 105,
    rss_per_pcs_basic: 115,
  };

  // The order of the headers is important for CSV
  const headers = [
    'product_code',
    'plant_name',
    'pellet_size',
    'product_name',
    'mrp',
    'pcs_per_cb',
    'gst_rate',
    'weight',
    'main_category',
    'life_of_product_in_months',
    'cost_per_pcs_basic',
    'db_per_pcs_basic',
    'rss_per_pcs_basic',
  ];

  // 2. Function to convert a single object to a CSV string
  function convertToCSV(data, keys) {
    // Escape function for values to handle special characters within the data
    const escapeValue = (value) => {
      let str = String(value);
      // Replace double quotes with two double quotes, and wrap the whole string in double quotes if it contains commas, quotes, or newlines
      if (str.includes(',') || str.includes('"') || str.includes('\n')) {
        str = '"' + str.replace(/"/g, '""') + '"';
      }
      return str;
    };

    // Create the header row (keys separated by commas)
    const headerRow = keys.join(',');

    // Create the data row (escaped values separated by commas)
    const dataRow = keys.map((key) => escapeValue(data[key])).join(',');

    return `${headerRow}\n${dataRow}`;
  }

  async function handleExport() {
    setExporting(true);
    try {
      // 3. Generate the CSV content
      const csvContent = convertToCSV(singleProductData, headers);

      // 4. Client-side download logic
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8,' });
      const url = window.URL.createObjectURL(blob);
      
      const a = document.createElement('a');
      a.href = url;
      a.download = 'product_PRD001.csv'; // Specific file name
      
      // Initiate download
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url); // Clean up the object URL

      toast('Product exported successfully', 'success');
    } catch (err) {
      console.error(err);
      toast(err.message || 'Failed to export product', 'error');
    } finally {
      setExporting(false);
      // Optionally close the modal upon successful export
      // onClose(); 
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="fixed inset-0 bg-gray-900/50" onClick={onClose}></div> 
      
      {/* Modal Content */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg border border-gray-100 dark:border-gray-700 max-w-3xl w-full p-6 relative">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">
            Export Single Product
          </h2>
          <button
            onClick={onClose}
            className="p-2 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
          >
            <FiX className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-4">
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Export the specific product **PRD001** to a CSV file.
          </p>

          <button
            onClick={handleExport}
            disabled={exporting} // Only check exporting state, as the data is hardcoded
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-green-600 text-white font-semibold hover:bg-green-700 disabled:opacity-50 transition-colors shadow-lg dark:shadow-none"
          >
            {exporting ? (
              // Add a spinner/loading indicator here if desired
              'Exporting...' 
            ) : (
              <>
                <FiDownload className="w-4 h-4" />
                Export PRD001
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

  /* ---------- Stock Modal - WIDER ---------- */
  function StockModal({ product, stockData, loading, onClose, onRefresh }) {
    const toast = useToast();
    const [newStock, setNewStock] = useState({
      quantity: "",
      manufacturing_date: new Date().toISOString().split("T")[0],
      notes: ""
    });
    const [addingStock, setAddingStock] = useState(false);
    const [editingStockId, setEditingStockId] = useState(null);

    useEffect(() => {
      if (editingStockId) {
        const stockToEdit = stockData.find(stock => stock.id === editingStockId);
        if (stockToEdit) {
          setNewStock({
            quantity: stockToEdit.quantity,
            manufacturing_date: new Date(stockToEdit.manufacturing_date).toISOString().split("T")[0],
            notes: stockToEdit.notes || ""
          });
        }
      }
    }, [editingStockId, stockData]);

    async function handleAddStock(e) {
      e.preventDefault();
      if (!newStock.quantity || !newStock.manufacturing_date) {
        toast("Please fill all required fields", "error");
        return;
      }

      try {
        setAddingStock(true);

        if (editingStockId) {
          await apiRequest(`/v2/stock/${editingStockId}`, {
            method: "PUT",
            body: {
              quantity: parseInt(newStock.quantity),
              manufacturing_date: new Date(newStock.manufacturing_date).toISOString(),
              notes: newStock.notes
            }
          });
          toast("Stock updated successfully", "success");
        } else {
          await apiRequest("/v2/stock/", {
            method: "POST",
            body: {
              product_id: product.id,
              quantity: parseInt(newStock.quantity),
              manufacturing_date: new Date(newStock.manufacturing_date).toISOString(),
              notes: newStock.notes
            }
          });
          toast("Stock added successfully", "success");
        }

        onRefresh();
        setNewStock({
          quantity: "",
          manufacturing_date: new Date().toISOString().split("T")[0],
          notes: ""
        });
        setEditingStockId(null);
      } catch (err) {
        console.error(err);
        toast(err.message || `Failed to ${editingStockId ? 'update' : 'add'} stock`, "error");
      } finally {
        setAddingStock(false);
      }
    }

    function handleEditStock(stock) {
      setEditingStockId(stock.id);
    }

    function handleCancelEdit() {
      setEditingStockId(null);
      setNewStock({
        quantity: "",
        manufacturing_date: new Date().toISOString().split("T")[0],
        notes: ""
      });
    }

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 md:p-6">
        {/* Backdrop */}
        <div
          className="absolute inset-0 bg-gradient-to-br from-black/60 via-black/50 to-black/60 backdrop-blur-md"
          onClick={onClose}
        />

        {/* Modal Container - Optimized for single screen view */}
        <div className="relative bg-white dark:bg-gray-800 rounded-3xl shadow-2xl w-full max-w-7xl h-[95vh] flex flex-col transform transition-all duration-300 scale-100 border border-gray-200 dark:border-gray-700">

          {/* Header - Compact */}
          <div className="px-4 sm:px-6 py-3 sm:py-4 border-b border-gray-200 dark:border-gray-700 bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-gray-900 dark:to-indigo-900/20 rounded-t-3xl flex items-center justify-between flex-shrink-0">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <div className="p-2 bg-indigo-600 rounded-xl shadow-lg">
                <FiDatabase className="text-white w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-base sm:text-lg md:text-xl font-bold text-gray-900 dark:text-gray-100 truncate">
                  {product.product_name}
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400">Stock Management</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl hover:bg-white/50 dark:hover:bg-gray-700 transition-colors flex-shrink-0"
            >
              <FiX className="text-gray-700 dark:text-gray-200 w-5 h-5" />
            </button>
          </div>

          {/* Main Content - Flexible height */}
          <div className="flex-1 p-3 sm:p-4 md:p-6 grid grid-cols-1 lg:grid-cols-5 gap-4 md:gap-6 min-h-0">

            {/* Left: Add/Edit Stock Form - 2 columns on large screens */}
            <div className="lg:col-span-2 flex flex-col">
              <div className="flex-1 p-4 sm:p-5 bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 dark:from-indigo-900/20 dark:via-purple-900/10 dark:to-pink-900/10 rounded-2xl border-2 border-indigo-200 dark:border-indigo-700 shadow-xl">
                <div className="flex items-center gap-2 mb-4">
                  <div className="p-1.5 bg-indigo-600 rounded-lg">
                    {editingStockId ? (
                      <FiEdit3 className="w-4 h-4 text-white" />
                    ) : (
                      <FiPlus className="w-4 h-4 text-white" />
                    )}
                  </div>
                  <h4 className="text-lg sm:text-xl font-bold text-indigo-700 dark:text-indigo-300">
                    {editingStockId ? "Edit Entry" : "Add New Entry"}
                  </h4>
                </div>

                <form onSubmit={handleAddStock} className="space-y-3">
                  {/* Compact Form Layout */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                        Quantity <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="number"
                        value={newStock.quantity}
                        onChange={(e) => setNewStock({ ...newStock, quantity: e.target.value })}
                        className="w-full px-3 py-2 text-sm border-2 rounded-xl border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-800 dark:text-gray-100 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 dark:focus:ring-indigo-800 transition-all"
                        placeholder="0"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                        Mfg Date <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="date"
                        value={newStock.manufacturing_date}
                        onChange={(e) => setNewStock({ ...newStock, manufacturing_date: e.target.value })}
                        className="w-full px-3 py-2 text-sm border-2 rounded-xl border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-800 dark:text-gray-100 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 dark:focus:ring-indigo-800 transition-all"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                      Notes (Optional)
                    </label>
                    <textarea
                      value={newStock.notes}
                      onChange={(e) => setNewStock({ ...newStock, notes: e.target.value })}
                      className="w-full px-3 py-2 text-sm border-2 rounded-xl border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-800 dark:text-gray-100 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 dark:focus:ring-indigo-800 transition-all resize-none"
                      placeholder="Add notes..."
                      rows="2"
                    />
                  </div>

                  <div className="flex gap-2 pt-2">
                    {editingStockId && (
                      <button
                        type="button"
                        onClick={handleCancelEdit}
                        className="flex-1 px-4 py-2.5 bg-gray-200 dark:bg-gray-600 text-gray-800 dark:text-gray-200 rounded-xl font-bold hover:bg-gray-300 dark:hover:bg-gray-500 transition-all shadow-md text-sm"
                      >
                        Cancel
                      </button>
                    )}
                    <button
                      type="submit"
                      disabled={addingStock}
                      className="flex-1 px-4 py-2.5 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-xl font-bold hover:from-green-600 hover:to-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg shadow-emerald-500/30 text-sm flex items-center justify-center gap-2"
                    >
                      {addingStock ? (
                        <>
                          <FiRefreshCw className="w-4 h-4 animate-spin" />
                          {editingStockId ? "Updating..." : "Adding..."}
                        </>
                      ) : (
                        <>
                          {editingStockId ? <FiEdit3 className="w-4 h-4" /> : <FiPlus className="w-4 h-4" />}
                          {editingStockId ? "Update Stock" : "Add Stock"}
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </div>

            {/* Right: Stock List - 3 columns on large screens */}
            <div className="lg:col-span-3 flex flex-col min-h-0">
              <div className="flex-1 flex flex-col p-4 sm:p-5 bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-800 dark:to-gray-900 rounded-2xl border-2 border-gray-200 dark:border-gray-700 shadow-xl min-h-0">
                {/* Header with Refresh */}
                <div className="flex items-center justify-between mb-4 flex-shrink-0">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-lg">
                      <FiDatabase className="w-4 h-4 text-white" />
                    </div>
                    <h4 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-gray-100">
                      Stock Entries
                    </h4>
                    <span className="px-2 py-0.5 bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 rounded-full text-xs font-bold">
                      {stockData.length}
                    </span>
                  </div>
                  <button
                    onClick={onRefresh}
                    disabled={loading}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-100 dark:bg-blue-900/30 text-xs font-bold text-blue-700 dark:text-blue-300 hover:bg-blue-200 dark:hover:bg-blue-800/40 transition-all disabled:opacity-50 shadow-sm"
                    title="Refresh Stock"
                  >
                    <FiRefreshCw className={loading ? "animate-spin w-3.5 h-3.5" : "w-3.5 h-3.5"} />
                    Refresh
                  </button>
                </div>

                {/* Stock Grid - Responsive & Compact */}
                <div className="flex-1 min-h-0">
                  {loading ? (
                    <div className="h-full flex items-center justify-center text-gray-500 dark:text-gray-400">
                      <div className="text-center">
                        <FiRefreshCw className="inline animate-spin w-8 h-8 mb-2" />
                        <p className="text-sm">Loading stock data...</p>
                      </div>
                    </div>
                  ) : stockData.length === 0 ? (
                    <div className="h-full flex items-center justify-center text-gray-500 dark:text-gray-400">
                      <div className="text-center">
                        <FiDatabase className="mx-auto w-16 h-16 mb-3 text-gray-300 dark:text-gray-600" />
                        <p className="font-semibold">No stock entries found</p>
                        <p className="text-xs mt-1">Add your first entry using the form</p>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3 h-full content-start">
                      {stockData.map((stock) => (
                        <div
                          key={stock.id}
                          className={`p-3 border-2 rounded-xl bg-white dark:bg-gray-700 hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 ${editingStockId === stock.id
                            ? 'border-amber-400 dark:border-amber-500 shadow-lg shadow-amber-200 dark:shadow-amber-900/50'
                            : 'border-gray-200 dark:border-gray-600'
                            }`}
                        >
                          {/* Header */}
                          <div className="flex justify-between items-start mb-2">
                            <div className="flex items-center gap-2">
                              <div className="p-1.5 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg">
                                <FiDatabase className="w-3 h-3 text-white" />
                              </div>
                              <div className="font-black text-lg text-indigo-600 dark:text-indigo-400">
                                {stock.quantity}
                                <span className="text-xs font-normal text-gray-500 ml-1">CBs</span>
                              </div>
                            </div>
                            <button
                              onClick={() => handleEditStock(stock)}
                              className="p-1.5 rounded-lg bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 hover:bg-amber-200 dark:hover:bg-amber-800/40 transition-all shadow-sm"
                              title="Edit"
                            >
                              <FiEdit3 className="w-3 h-3" />
                            </button>
                          </div>

                          {/* Dates Grid */}
                          <div className="grid grid-cols-2 gap-2 text-xs">
                            <div className="p-2 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                              <div className="text-gray-500 dark:text-gray-400 font-medium mb-0.5">Mfg</div>
                              <div className="font-bold text-gray-800 dark:text-gray-200">
                                {new Date(stock.manufacturing_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' })}
                              </div>
                            </div>
                            <div className="p-2 bg-red-50 dark:bg-red-900/20 rounded-lg">
                              <div className="text-gray-500 dark:text-gray-400 font-medium mb-0.5">Exp</div>
                              <div className="font-bold text-red-600 dark:text-red-400">
                                {new Date(stock.expire_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' })}
                              </div>
                            </div>
                          </div>

                          {/* Entry Date */}
                          <div className="mt-2 text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1">
                            <div className="w-1 h-1 bg-gray-400 rounded-full"></div>
                            Entry: {new Date(stock.date_of_entry).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                          </div>

                          {/* Notes */}
                          {stock.notes && (
                            <div className="mt-2 text-xs p-2 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg text-gray-600 dark:text-gray-300 border border-yellow-200 dark:border-yellow-800">
                              <span className="font-bold text-yellow-700 dark:text-yellow-400">📝</span> {stock.notes}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Footer - Minimal */}
          <div className="px-4 sm:px-6 py-3 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 rounded-b-3xl flex justify-between items-center flex-shrink-0">
            <div className="text-xs text-gray-500 dark:text-gray-400">
              Total Stock: <span className="font-bold text-indigo-600 dark:text-indigo-400">
                {stockData.reduce((sum, s) => sum + s.quantity, 0)} CBs
              </span>
            </div>
            <button
              onClick={onClose}
              className="px-4 py-2 bg-gradient-to-r from-gray-200 to-gray-300 dark:from-gray-600 dark:to-gray-700 text-gray-800 dark:text-gray-200 rounded-xl hover:from-gray-300 hover:to-gray-400 dark:hover:from-gray-500 dark:hover:to-gray-600 font-bold text-sm transition-all shadow-md"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    );
  }
