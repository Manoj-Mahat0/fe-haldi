// src/pages/master-admin/CustomerList.jsx
import React, { useEffect, useState, useMemo, useRef } from "react";
import { useNavigate } from "react-router-dom";

import MasterAdminSidebar from "../../components/MasterAdminSidebar";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../components/Toast";
import { API_BASE, API_HOST } from "../../lib/config";
import { authFetch, getToken } from "../../lib/auth"; // Added getToken import
import {
    FiSearch,
    FiX,
    FiPlus,
    FiTrash2,
    FiMail,
    FiRefreshCw,
    FiUsers,
    FiCheckCircle,
    FiXCircle,
    FiDownload,
    FiFileText,
    FiShoppingCart,
    FiPackage,
    FiCalendar,
    FiMapPin,
    FiChevronRight,
    FiTrendingUp,
    FiDollarSign,
    FiBox,
    FiClock,
    FiAlertCircle,
    FiFilter,
    FiMoreVertical,
    FiSend
} from "react-icons/fi";

/**
 * CustomerList - Dashboard Layout
 * Complete redesign with compact list and dashboard view
 */

// --- Utility Functions ---
function getInitials(name) {
    if (!name) return "?";
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
        return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
}

const AVATAR_COLORS = [
    "bg-blue-500",
    "bg-green-500",
    "bg-orange-500",
    "bg-pink-500",
    "bg-indigo-500",
    "bg-yellow-500",
    "bg-teal-500",
    "bg-violet-500"
];

function getAvatarColor(id) {
    return AVATAR_COLORS[id % AVATAR_COLORS.length];
}

// Status badge component
function StatusBadge({ status }) {
    const statusConfig = {
        placed: { bg: "bg-indigo-100 dark:bg-indigo-900/30", text: "text-indigo-700 dark:text-indigo-300", label: "Placed" },
        confirmed: { bg: "bg-blue-100 dark:bg-blue-900/30", text: "text-blue-700 dark:text-blue-300", label: "Confirmed" },
        processing: { bg: "bg-yellow-100 dark:bg-yellow-900/30", text: "text-yellow-700 dark:text-yellow-300", label: "Processing" },
        shipped: { bg: "bg-orange-100 dark:bg-orange-900/30", text: "text-orange-700 dark:text-orange-300", label: "Shipped" },
        received: { bg: "bg-green-100 dark:bg-green-900/30", text: "text-green-700 dark:text-green-300", label: "Received" },
        payment_checked: { bg: "bg-emerald-100 dark:bg-emerald-900/30", text: "text-emerald-700 dark:text-emerald-300", label: "Payment Checked" },
        approved: { bg: "bg-green-100 dark:bg-green-900/30", text: "text-green-700 dark:text-green-300", label: "Approved" },
        cancelled: { bg: "bg-red-100 dark:bg-red-900/30", text: "text-red-700 dark:text-red-300", label: "Cancelled" },
        returned: { bg: "bg-red-100 dark:bg-red-900/30", text: "text-red-700 dark:text-red-300", label: "Returned" },
        deleted: { bg: "bg-gray-100 dark:bg-gray-700/30", text: "text-gray-700 dark:text-gray-300", label: "Deleted" },
    };

    const config = statusConfig[status] || { bg: "bg-gray-100 dark:bg-gray-700/30", text: "text-gray-700 dark:text-gray-300", label: status };

    return (
        <span className={`inline-flex items-center px-2 py-0.5 text-xs font-medium rounded ${config.bg} ${config.text}`}>
            {config.label}
        </span>
    );
}

// --- Main Component ---
export default function NewOrders() {
    const { token } = useAuth();
    const toast = useToast();
    const navigate = useNavigate();
    const mountedRef = useRef(true);

    // State
    const [allUsers, setAllUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const [filterStatus, setFilterStatus] = useState("all");
    const [selectedCustomer, setSelectedCustomer] = useState(null);
    const [showOrderForm, setShowOrderForm] = useState(false);
    
    // Vendor data
    const [vendorLimits, setVendorLimits] = useState([]);
    const [vendorOrders, setVendorOrders] = useState([]);
    const [loadingVendorData, setLoadingVendorData] = useState(false);
    
    // Order creation
    const [products, setProducts] = useState([]);
    const [vehicles, setVehicles] = useState([]);
    const [loadingProducts, setLoadingProducts] = useState(false);
    const [loadingVehicles, setLoadingVehicles] = useState(false);
    const [creatingOrder, setCreatingOrder] = useState(false);

    // --- API Helper ---
    async function apiRequest(path, opts = {}) {
        if ((!opts.method || opts.method === "GET") && token) {
            return await authFetch(path, opts);
        }

        const headers = { Accept: "application/json" };
        if (token) headers["Authorization"] = `Bearer ${token}`;
        const fetchOpts = { method: opts.method || "GET", headers };
        
        if (opts.body != null) {
            if (!(opts.body instanceof FormData)) {
                headers["Content-Type"] = "application/json";
                fetchOpts.body = JSON.stringify(opts.body);
            } else {
                fetchOpts.body = opts.body;
            }
        }

        const base = `${API_HOST ?? ""}${API_BASE ?? ""}`.replace(/\/$/, "");
        const suffix = String(path ?? "").replace(/^\//, "");
        const url = `${base}/${suffix}`;

        const res = await fetch(url, fetchOpts);
        const text = await res.text();
        let data = null;
        try { data = text ? JSON.parse(text) : null; } catch { data = text; }

        if (!res.ok) {
            const msg = (data && (data.detail || data.message || data.error)) || 
                       (typeof data === "string" ? data : `Request failed: ${res.status}`);
            const err = new Error(msg);
            err.status = res.status;
            err.raw = data;
            throw err;
        }
        return data;
    }

    // --- Data Fetching ---
    async function fetchUsers(showRefreshToast = false) {
        try {
            if (showRefreshToast) setRefreshing(true);
            else setLoading(true);

            // For external API, we need to make a direct fetch call
            const response = await fetch(`${API_HOST}/api/customers/`, {
                method: 'GET',
                headers: {
                    'accept': 'application/json',
                    'Authorization': `Bearer ${token}` // Using token from useAuth hook
                }
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();
            
            if (!mountedRef.current) return;
            
            // Transform the customer data to match the expected format
            const transformedData = Array.isArray(data) ? data.map(customer => ({
                id: customer.id,
                name: customer.db_name,
                email: customer.g_mail,
                role: "vendor",
                active: true,
                ...customer
            })) : [];
            
            setAllUsers(transformedData);
            
            if (showRefreshToast) {
                toast("Customer list refreshed", "success");
            }
        } catch (err) {
            console.error("fetch users error", err);
            toast(err.message || "Failed to load customers", "error");
            setAllUsers([]);
        } finally {
            if (mountedRef.current) {
                setLoading(false);
                setRefreshing(false);
            }
        }
    }

    async function fetchVendorData(vendorId) {
        if (!vendorId) return;
        
        try {
            setLoadingVendorData(true);
            
            const [limitsData, ordersData] = await Promise.all([
                apiRequest(`/vendor-limits/?vendor_id=${vendorId}`),
                apiRequest(`/v2/orders/`)
            ]);
            
            setVendorLimits(Array.isArray(limitsData) ? limitsData : []);
            const vendorOrdersData = Array.isArray(ordersData) 
                ? ordersData.filter(order => order.vendor_id === vendorId)
                : [];
            setVendorOrders(vendorOrdersData);
        } catch (err) {
            console.error("fetch vendor data error", err);
            toast(err.message || "Failed to load vendor data", "error");
            setVendorLimits([]);
            setVendorOrders([]);
        } finally {
            setLoadingVendorData(false);
        }
    }

    async function fetchProducts() {
        try {
            setLoadingProducts(true);
            const data = await apiRequest("/v2/products/");
            setProducts(Array.isArray(data) ? data : []);
        } catch (err) {
            console.error("fetch products error", err);
            setProducts([]);
        } finally {
            setLoadingProducts(false);
        }
    }

    async function fetchVehicles() {
        try {
            setLoadingVehicles(true);
            const data = await apiRequest("/vehicles/?me_only=true");
            setVehicles(Array.isArray(data) ? data : []);
        } catch (err) {
            console.error("fetch vehicles error", err);
            setVehicles([]);
        } finally {
            setLoadingVehicles(false);
        }
    }

    async function createOrder(orderData) {
        try {
            setCreatingOrder(true);
            const data = await apiRequest("/v2/orders/", {
                method: "POST",
                body: orderData
            });
            toast("Order created successfully", "success");
            if (selectedCustomer) {
                fetchVendorData(selectedCustomer.id);
            }
            return data;
        } catch (err) {
            console.error("create order error", err);
            toast(err.message || "Failed to create order", "error");
            throw err;
        } finally {
            setCreatingOrder(false);
        }
    }

    function selectCustomer(customer) {
        setSelectedCustomer(customer);
        setShowOrderForm(false);
        fetchVendorData(customer.id);
        fetchProducts();
        fetchVehicles();
    }

    // Initial load
    useEffect(() => {
        mountedRef.current = true;
        fetchUsers();
        return () => { mountedRef.current = false; };
    }, [token]);

    // Filter vendors
    const customers = useMemo(() => {
        return allUsers.filter(user => user.role === "vendor");
    }, [allUsers]);

    // Apply filters
    const filteredCustomers = useMemo(() => {
        let result = [...customers];

        if (searchTerm.trim()) {
            const search = searchTerm.toLowerCase();
            result = result.filter(c =>
                c.name?.toLowerCase().includes(search) ||
                c.email?.toLowerCase().includes(search) ||
                String(c.id).includes(search)
            );
        }

        if (filterStatus === "active") {
            result = result.filter(c => c.active === true);
        } else if (filterStatus === "inactive") {
            result = result.filter(c => c.active === false);
        }

        return result;
    }, [customers, searchTerm, filterStatus]);

    // Stats
    const stats = useMemo(() => ({
        total: customers.length,
        active: customers.filter(c => c.active).length,
        inactive: customers.filter(c => !c.active).length
    }), [customers]);

    // Customer stats
    const customerStats = useMemo(() => {
        if (!selectedCustomer) return null;
        
        const totalOrders = vendorOrders.length;
        const totalAmount = vendorOrders.reduce((sum, order) => sum + (order.total_amount || 0), 0);
        const recentOrders = vendorOrders.filter(order => {
            const orderDate = new Date(order.created_at);
            const thirtyDaysAgo = new Date();
            thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
            return orderDate >= thirtyDaysAgo;
        }).length;
        
        return { totalOrders, totalAmount, recentOrders };
    }, [selectedCustomer, vendorOrders]);

    // Export
    function exportToCSV() {
        if (filteredCustomers.length === 0) {
            toast("No customers to export", "warning");
            return;
        }

        const headers = ["ID", "Name", "Email", "Status"];
        const rows = filteredCustomers.map(c => [c.id, c.name, c.email, c.active ? "Active" : "Inactive"]);

        const csv = [
            headers.join(","),
            ...rows.map(row => row.map(cell => `"${cell}"`).join(","))
        ].join("\n");

        const blob = new Blob([csv], { type: "text/csv" });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `customers-${new Date().toISOString().split("T")[0]}.csv`;
        a.click();
        window.URL.revokeObjectURL(url);
        toast("Customer list exported", "success");
    }

    // Loading state
    if (loading) {
        return (
            <div className="min-h-screen flex bg-gray-50 dark:bg-gray-900">
                <MasterAdminSidebar />
                <main className="flex-1 flex items-center justify-center">
                    <div className="text-center">
                        <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                        <p className="text-gray-600 dark:text-gray-400">Loading customers...</p>
                    </div>
                </main>
            </div>
        );
    }

    return (
        <div className="min-h-screen flex bg-gray-50 dark:bg-gray-900">
            <MasterAdminSidebar />
            
            <main className="flex-1 flex flex-col overflow-hidden">
                {/* Top Bar */}
                <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-6 py-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Customer Dashboard</h1>
                            <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                                Manage vendor accounts and orders
                            </p>
                        </div>
                        <div className="flex items-center gap-3">
                            <button
                                onClick={() => fetchUsers(true)}
                                disabled={refreshing}
                                className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
                            >
                                <FiRefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
                                Refresh
                            </button>
                            <button
                                onClick={exportToCSV}
                                className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors"
                            >
                                <FiDownload className="w-4 h-4" />
                                Export
                            </button>
                        </div>
                    </div>
                </div>

                {/* Stats Bar */}
                <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-6 py-3">
                    <div className="grid grid-cols-3 gap-4">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center">
                                <FiUsers className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                            </div>
                            <div>
                                <p className="text-xs text-gray-500 dark:text-gray-400">Total Customers</p>
                                <p className="text-xl font-bold text-gray-900 dark:text-white">{stats.total}</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-green-100 dark:bg-green-900/30 rounded-lg flex items-center justify-center">
                                <FiCheckCircle className="w-5 h-5 text-green-600 dark:text-green-400" />
                            </div>
                            <div>
                                <p className="text-xs text-gray-500 dark:text-gray-400">Active</p>
                                <p className="text-xl font-bold text-green-600 dark:text-green-400">{stats.active}</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-red-100 dark:bg-red-900/30 rounded-lg flex items-center justify-center">
                                <FiXCircle className="w-5 h-5 text-red-600 dark:text-red-400" />
                            </div>
                            <div>
                                <p className="text-xs text-gray-500 dark:text-gray-400">Inactive</p>
                                <p className="text-xl font-bold text-red-600 dark:text-red-400">{stats.inactive}</p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Main Content */}
                <div className="flex-1 flex overflow-hidden">
                    {/* Left Sidebar - Customer List */}
                    <div className="w-80 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col">
                        {/* Search and Filters */}
                        <div className="p-4 border-b border-gray-200 dark:border-gray-700 space-y-3">
                            <div className="relative">
                                <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                                <input
                                    type="text"
                                    placeholder="Search customers..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="w-full pl-10 pr-3 py-2 text-sm bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:text-white"
                                />
                            </div>
                            
                            <div className="flex gap-2">
                                <button
                                    onClick={() => setFilterStatus("all")}
                                    className={`flex-1 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                                        filterStatus === "all"
                                            ? "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300"
                                            : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700"
                                    }`}
                                >
                                    All
                                </button>
                                <button
                                    onClick={() => setFilterStatus("active")}
                                    className={`flex-1 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                                        filterStatus === "active"
                                            ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300"
                                            : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700"
                                    }`}
                                >
                                    Active
                                </button>
                                <button
                                    onClick={() => setFilterStatus("inactive")}
                                    className={`flex-1 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                                        filterStatus === "inactive"
                                            ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300"
                                            : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700"
                                    }`}
                                >
                                    Inactive
                                </button>
                            </div>
                        </div>

                        {/* Customer List */}
                        <div className="flex-1 overflow-y-auto">
                            {filteredCustomers.length === 0 ? (
                                <div className="p-8 text-center">
                                    <FiUsers className="w-12 h-12 mx-auto text-gray-300 dark:text-gray-600 mb-3" />
                                    <p className="text-sm text-gray-500 dark:text-gray-400">No customers found</p>
                                </div>
                            ) : (
                                <div className="divide-y divide-gray-200 dark:divide-gray-700">
                                    {filteredCustomers.map((customer) => (
                                        <button
                                            key={customer.id}
                                            onClick={() => selectCustomer(customer)}
                                            className={`w-full px-4 py-3 flex items-center gap-3 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors relative group ${
                                                selectedCustomer?.id === customer.id
                                                    ? "bg-blue-50 dark:bg-blue-900/20 border-l-4 border-blue-600"
                                                    : "border-l-4 border-transparent"
                                            }`}
                                        >
                                            <div className={`w-10 h-10 ${getAvatarColor(customer.id)} rounded-full flex items-center justify-center text-white font-semibold text-sm flex-shrink-0`}>
                                                {getInitials(customer.name)}
                                            </div>
                                            <div className="flex-1 text-left min-w-0">
                                                <p className="font-medium text-sm text-gray-900 dark:text-white truncate">
                                                    {customer.name}
                                                </p>
                                                <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                                                    {customer.email}
                                                </p>
                                            </div>
                                            <div className="flex-shrink-0">
                                                {customer.active ? (
                                                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                                                ) : (
                                                    <div className="w-2 h-2 bg-gray-300 dark:bg-gray-600 rounded-full"></div>
                                                )}
                                            </div>
                                            
                                            {/* Tooltip for customer details */}
                                            <div className="absolute left-0 top-full mt-2 w-64 p-3 bg-white rounded-lg shadow-lg border border-gray-200 z-10 hidden group-hover:block dark:bg-gray-800 dark:border-gray-700">
                                                <div className="space-y-2">
                                                    <h4 className="font-bold text-gray-900 dark:text-white">{customer.db_name}</h4>
                                                    <div className="text-sm space-y-1">
                                                        <p className="text-gray-600 dark:text-gray-300"><span className="font-medium">Category:</span> {customer.db_category}</p>
                                                        <p className="text-gray-600 dark:text-gray-300"><span className="font-medium">Area:</span> {customer.area}</p>
                                                        <p className="text-gray-600 dark:text-gray-300"><span className="font-medium">State:</span> {customer.state}</p>
                                                        <p className="text-gray-600 dark:text-gray-300"><span className="font-medium">Owner:</span> {customer.owner_name}</p>
                                                        <p className="text-gray-600 dark:text-gray-300"><span className="font-medium">Contact:</span> {customer.owner_contact}</p>
                                                        <p className="text-gray-600 dark:text-gray-300"><span className="font-medium">Phone:</span> {customer.phone_no}</p>
                                                        <p className="text-gray-600 dark:text-gray-300"><span className="font-medium">Address:</span> {customer.address}</p>
                                                        <p className="text-gray-600 dark:text-gray-300"><span className="font-medium">Pin:</span> {customer.pin}</p>
                                                        <p className="text-gray-600 dark:text-gray-300"><span className="font-medium">Vehicle Type:</span> {customer.vehicle}</p>
                                                        <p className="text-gray-600 dark:text-gray-300"><span className="font-medium">Payment Terms:</span> {customer.payment_terms}</p>
                                                    </div>
                                                </div>
                                            </div>
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Right Content - Dashboard */}
                    <div className="flex-1 overflow-y-auto bg-gray-50 dark:bg-gray-900">
                        {selectedCustomer ? (
                            <div className="p-6 space-y-6">
                                {/* Customer Header */}
                                <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
                                    <div className="flex items-start justify-between">
                                        <div className="flex items-center gap-4">
                                            <div className={`w-16 h-16 ${getAvatarColor(selectedCustomer.id)} rounded-full flex items-center justify-center text-white font-bold text-xl`}>
                                                {getInitials(selectedCustomer.name)}
                                            </div>
                                            <div>
                                                <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-1">
                                                    {selectedCustomer.name}
                                                </h2>
                                                <div className="flex items-center gap-3 text-sm text-gray-500 dark:text-gray-400">
                                                    <span className="flex items-center gap-1">
                                                        <FiMail className="w-4 h-4" />
                                                        {selectedCustomer.email}
                                                    </span>
                                                    <span>•</span>
                                                    <span>ID: #{selectedCustomer.id}</span>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            {selectedCustomer.active ? (
                                                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 rounded-lg text-sm font-medium">
                                                    <FiCheckCircle className="w-4 h-4" />
                                                    Active
                                                </span>
                                            ) : (
                                                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 rounded-lg text-sm font-medium">
                                                    <FiXCircle className="w-4 h-4" />
                                                    Inactive
                                                </span>
                                            )}
                                            <button
                                                onClick={() => navigate(`/master-admin/create-order?vendorId=${selectedCustomer.id}`)}
                                                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
                                            >
                                                <FiPlus className="w-4 h-4" />
                                                New Order
                                            </button>
                                        </div>
                                    </div>
                                </div>

                                {/* Quick Stats */}
                                {customerStats && (
                                    <div className="grid grid-cols-3 gap-4">
                                        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4">
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 bg-purple-100 dark:bg-purple-900/30 rounded-lg flex items-center justify-center">
                                                    <FiShoppingCart className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                                                </div>
                                                <div>
                                                    <p className="text-xs text-gray-500 dark:text-gray-400">Total Orders</p>
                                                    <p className="text-xl font-bold text-gray-900 dark:text-white">{customerStats.totalOrders}</p>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4">
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 bg-green-100 dark:bg-green-900/30 rounded-lg flex items-center justify-center">
                                                    <FiDollarSign className="w-5 h-5 text-green-600 dark:text-green-400" />
                                                </div>
                                                <div>
                                                    <p className="text-xs text-gray-500 dark:text-gray-400">Total Amount</p>
                                                    <p className="text-xl font-bold text-gray-900 dark:text-white">₹{customerStats.totalAmount.toLocaleString()}</p>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4">
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center">
                                                    <FiClock className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                                                </div>
                                                <div>
                                                    <p className="text-xs text-gray-500 dark:text-gray-400">Last 30 Days</p>
                                                    <p className="text-xl font-bold text-gray-900 dark:text-white">{customerStats.recentOrders}</p>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Vendor Limits */}
                                <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
                                    <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
                                        <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                                            <FiBox className="w-5 h-5" />
                                            Vendor Limits
                                        </h3>
                                    </div>
                                    <div className="p-6">
                                        {loadingVendorData ? (
                                            <div className="flex justify-center py-8">
                                                <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                                            </div>
                                        ) : vendorLimits.length === 0 ? (
                                            <div className="text-center py-8">
                                                <FiAlertCircle className="w-12 h-12 mx-auto text-gray-300 dark:text-gray-600 mb-3" />
                                                <p className="text-sm text-gray-500 dark:text-gray-400">No limits configured</p>
                                            </div>
                                        ) : (
                                            <div className="space-y-3">
                                                {vendorLimits.map((limit) => (
                                                    <div key={limit.id} className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                                                        <div className="flex items-center gap-3">
                                                            <FiCalendar className="w-5 h-5 text-gray-400" />
                                                            <div>
                                                                <p className="font-medium text-gray-900 dark:text-white">
                                                                    {limit.month || "All Months"}
                                                                </p>
                                                            </div>
                                                        </div>
                                                        <div className="flex items-center gap-6">
                                                            <div className="text-right">
                                                                <p className="text-xs text-gray-500 dark:text-gray-400">Amount Limit</p>
                                                                <p className="font-semibold text-gray-900 dark:text-white">
                                                                    {limit.limit_amount > 0 ? `₹${limit.limit_amount.toLocaleString()}` : "-"}
                                                                </p>
                                                            </div>
                                                            <div className="text-right">
                                                                <p className="text-xs text-gray-500 dark:text-gray-400">Box Limit</p>
                                                                <p className="font-semibold text-gray-900 dark:text-white">
                                                                    {limit.limit_boxes > 0 ? limit.limit_boxes : "-"}
                                                                </p>
                                                            </div>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Order History */}
                                <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
                                    <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
                                        <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                                            <FiShoppingCart className="w-5 h-5" />
                                            Order History
                                            <span className="ml-2 px-2 py-0.5 text-xs bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 rounded-full">
                                                {vendorOrders.length}
                                            </span>
                                        </h3>
                                    </div>
                                    <div className="p-6">
                                        {loadingVendorData ? (
                                            <div className="flex justify-center py-8">
                                                <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                                            </div>
                                        ) : vendorOrders.length === 0 ? (
                                            <div className="text-center py-8">
                                                <FiShoppingCart className="w-12 h-12 mx-auto text-gray-300 dark:text-gray-600 mb-3" />
                                                <p className="text-sm text-gray-500 dark:text-gray-400">No orders yet</p>
                                            </div>
                                        ) : (
                                            <div className="space-y-3">
                                                {vendorOrders.slice(0, 10).map((order) => (
                                                    <div key={order.id} className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
                                                        <div className="flex-1">
                                                            <div className="flex items-center gap-3 mb-2">
                                                                <p className="font-semibold text-gray-900 dark:text-white">
                                                                    Order #{order.id}
                                                                </p>
                                                                <StatusBadge status={order.status} />
                                                            </div>
                                                            <div className="flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400">
                                                                <span className="flex items-center gap-1">
                                                                    <FiPackage className="w-3 h-3" />
                                                                    {order.items?.length || 0} items
                                                                </span>
                                                                <span className="flex items-center gap-1">
                                                                    <FiCalendar className="w-3 h-3" />
                                                                    {new Date(order.created_at).toLocaleDateString()}
                                                                </span>
                                                            </div>
                                                        </div>
                                                        <div className="text-right">
                                                            <p className="text-lg font-bold text-gray-900 dark:text-white">
                                                                ₹{order.total_amount?.toLocaleString() || 0}
                                                            </p>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="h-full flex items-center justify-center">
                                <div className="text-center">
                                    <FiUsers className="w-20 h-20 mx-auto text-gray-300 dark:text-gray-600 mb-4" />
                                    <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                                        Select a Customer
                                    </h3>
                                    <p className="text-gray-500 dark:text-gray-400">
                                        Choose a customer from the list to view their dashboard
                                    </p>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </main>
        </div>
    );
}
