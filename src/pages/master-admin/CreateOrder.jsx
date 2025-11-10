// src/pages/master-admin/CreateOrder.jsx
import React, { useEffect, useState, useMemo, useRef, useCallback } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import MasterAdminSidebar from "../../components/MasterAdminSidebar";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../components/Toast";
import { API_BASE, API_HOST } from "../../lib/config";
import { authFetch } from "../../lib/auth";
import {
    FiSearch,
    FiX,
    FiPlus,
    FiMinus,
    FiTrash2,
    FiUser,
    FiMail,
    FiPhone,
    FiEdit2,
    FiEye,
    FiRefreshCw,
    FiUsers,
    FiCheckCircle,
    FiXCircle,
    FiMoreVertical,
    FiFilter,
    FiDownload,
    FiArrowLeft,
    FiFileText,
    FiShoppingCart,
    FiLayout,
    FiTruck,
    FiPackage,
    FiDollarSign,
    FiInfo,
    FiCalendar,
    FiCheck,
    FiAlertCircle
} from "react-icons/fi";

/**
 * CreateOrder - Dedicated page for creating new orders with improved UI/UX
 *
 * Features:
 * - Modern two-column layout
 * - Product selection with search
 * - Shopping cart implementation
 * - Real-time order summary
 * - Vendor selection
 * - Vehicle assignment
 * - Enhanced form validation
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
    "from-blue-500 to-purple-600",
    "from-green-500 to-emerald-600",
    "from-orange-500 to-red-600",
    "from-pink-500 to-rose-600",
    "from-indigo-500 to-blue-600",
    "from-yellow-500 to-orange-600",
    "from-teal-500 to-cyan-600",
    "from-violet-500 to-purple-600"
];

function getAvatarColor(id) {
    return AVATAR_COLORS[id % AVATAR_COLORS.length];
}

// Status badge component
function StatusBadge({ status }) {
    const map = {
        placed: "bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-300",
        confirmed: "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300",
        processing: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300",
        shipped: "bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-300",
        received: "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300",
        payment_checked: "bg-green-200 text-green-800 dark:bg-green-800 dark:text-green-200",
        approved: "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300",
        cancelled: "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300",
        returned: "bg-red-200 text-red-800 dark:bg-red-800 dark:text-red-200",
        deleted: "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300",
    };

    return (
        <span className={`px-2 py-1 text-xs font-semibold rounded-full ${map[status] || "bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300"} capitalize`}>
            {String(status || "").replaceAll("_", " ")}
        </span>
    );
}

// Stock indicator component
function StockIndicator({ stock }) {
    let bgColor = "bg-gray-500";
    let textColor = "text-gray-700";
    
    if (stock <= 0) {
        bgColor = "bg-red-500";
        textColor = "text-red-700";
    } else if (stock <= 5) {
        bgColor = "bg-orange-500";
        textColor = "text-orange-700";
    } else if (stock <= 19) {
        bgColor = "bg-yellow-500";
        textColor = "text-yellow-700";
    } else if (stock <= 49) {
        bgColor = "bg-blue-500";
        textColor = "text-blue-700";
    } else if (stock <= 99) {
        bgColor = "bg-green-500";
        textColor = "text-green-700";
    } else {
        bgColor = "bg-emerald-500";
        textColor = "text-emerald-700";
    }

    return (
        <div className="flex items-center gap-2">
            <div className={`w-3 h-3 ${bgColor} rounded-full ring-2 ring-gray-200 dark:ring-gray-600`}></div>
            <span className={`text-xs font-medium ${textColor} dark:text-gray-300`}>{stock}</span>
        </div>
    );
}

// --- Main Component ---
export default function CreateOrder() {
    const { token } = useAuth();
    const toast = useToast();
    const navigate = useNavigate();
    const location = useLocation();
    const mountedRef = useRef(true);

    // State
    const [allUsers, setAllUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedCustomer, setSelectedCustomer] = useState(null);
    
    // Order creation states
    const [products, setProducts] = useState([]);
    const [vehicles, setVehicles] = useState([]);
    const [stockData, setStockData] = useState([]);
    const [loadingProducts, setLoadingProducts] = useState(false);
    const [loadingVehicles, setLoadingVehicles] = useState(false);
    const [creatingOrder, setCreatingOrder] = useState(false);
    
    // Cart state
    const [cart, setCart] = useState([]);
    
    // Order form state
    const [orderForm, setOrderForm] = useState({
        vendor_id: "",
        order_type: "admin_to_vendor",
        vehicle_id: "",
        shipping_address: "",
        notes: "Stock replenishment request",
    });

    // State for modal
    const [showCreateOrderModal, setShowCreateOrderModal] = useState(false);

    // Get vendor ID from URL parameters
    useEffect(() => {
        const urlParams = new URLSearchParams(location.search);
        const vendorId = urlParams.get('vendorId');
        
        if (vendorId) {
            // Set the vendor ID in the order form
            setOrderForm(prev => ({
                ...prev,
                vendor_id: vendorId
            }));
        }
    }, [location.search]);

    // --- API Helper Function ---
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

    // --- Data Fetching Functions ---

    // Fetch users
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

    // Fetch products for order creation
    async function fetchProducts() {
        try {
            setLoadingProducts(true);
            // Fetch both products and stock data
            const [productsData, stockData] = await Promise.all([
                authFetch("/v2/products/"),
                apiRequest("/v2/stock/")
            ]);
            
            console.log("Products data:", productsData);
            console.log("Stock data:", stockData);
            
            // Create a map of product_id to total stock quantity
            const stockMap = {};
            if (Array.isArray(stockData)) {
                stockData.forEach(stock => {
                    if (stock.product_id) {
                        if (!stockMap[stock.product_id]) {
                            stockMap[stock.product_id] = 0;
                        }
                        stockMap[stock.product_id] += Number(stock.quantity || 0);
                    }
                });
            }
            
            console.log("Stock map:", stockMap);
            
            // Add stock information to products
            let productsWithStock = [];
            if (Array.isArray(productsData)) {
                productsWithStock = productsData.map(product => ({
                    ...product,
                    totalStock: stockMap[product.id] || 0
                }));
            }
            
            console.log("Products with stock:", productsWithStock);
                
            setProducts(productsWithStock);
            setStockData(Array.isArray(stockData) ? stockData : []);
        } catch (err) {
            console.error("fetch products error", err);
            toast(err.message || "Failed to load products", "error");
            setProducts([]);
        } finally {
            setLoadingProducts(false);
        }
    }

    // Fetch vehicles for order creation with driver assignments
    async function fetchVehicles() {
        try {
            setLoadingVehicles(true);
            console.log('🚀 Fetching vehicles and drivers...');
            
            // Fetch both vehicles and drivers in parallel
            const [vehiclesResponse, driversResponse] = await Promise.all([
                authFetch("/vehicles/", { method: "GET" }),
                authFetch("/v2/drivers/", { method: "GET" })
            ]);

            console.log('📦 Vehicles Response:', vehiclesResponse);
            console.log('👥 Drivers Response:', driversResponse);

            // Process vehicles data
            let vehiclesList = [];
            if (vehiclesResponse?.success && Array.isArray(vehiclesResponse.data)) {
                vehiclesList = vehiclesResponse.data;
            } else if (Array.isArray(vehiclesResponse)) {
                vehiclesList = vehiclesResponse;
            }

            // Process drivers data
            let driversList = [];
            if (driversResponse?.success && driversResponse?.data?.drivers) {
                driversList = driversResponse.data.drivers;
            }

            // Merge vehicle and driver information
            const vehiclesWithDrivers = vehiclesList.map(vehicle => {
                const assignedDriver = driversList.find(d => 
                    d.assigned_vehicle_id === vehicle.id || 
                    d.id === vehicle.driver_id ||
                    d.id === vehicle.assigned_to
                );

                return {
                    ...vehicle,
                    driver: assignedDriver ? {
                        id: assignedDriver.id,
                        name: assignedDriver.name,
                        phone: assignedDriver.phone,
                        email: assignedDriver.email
                    } : null
                };
            });

            console.log('🔄 Vehicles with driver assignments:', vehiclesWithDrivers);
            setVehicles(vehiclesWithDrivers);

        } catch (err) {
            console.error("❌ fetch vehicles error", err);
            toast(err.message || "Failed to load vehicles", "error");
            setVehicles([]);
        } finally {
            setLoadingVehicles(false);
        }
    }

    // Create order function
    async function createOrder(orderData) {
        try {
            setCreatingOrder(true);
            const data = await apiRequest("/v2/orders/", {
                method: "POST",
                body: orderData
            });
            toast("Order created successfully", "success");
            // Navigate back to orders page after successful creation
            navigate("/master-admin/new-orders");
            return data;
        } catch (err) {
            console.error("create order error", err);
            toast(err.message || "Failed to create order", "error");
            throw err;
        } finally {
            setCreatingOrder(false);
        }
    }

    // Initial load
    useEffect(() => {
        mountedRef.current = true;
        fetchUsers();
        fetchProducts();
        fetchVehicles();
        return () => { mountedRef.current = false; };
    }, [token]);

    // Set selected customer when users are loaded and vendor_id is in orderForm
    useEffect(() => {
        if (orderForm.vendor_id && allUsers.length > 0) {
            const customer = allUsers.find(user => user.id == orderForm.vendor_id);
            if (customer) {
                setSelectedCustomer(customer);
                setOrderForm(prev => ({
                    ...prev,
                    shipping_address: customer.address || "Vendor Location, Mumbai"
                }));
            }
        }
    }, [orderForm.vendor_id, allUsers]);

    // Filter vendors (customers) only
    const customers = useMemo(() => {
        return allUsers.filter(user => user.role === "vendor");
    }, [allUsers]);

    // Apply search and filters
    const filteredCustomers = useMemo(() => {
        let result = [...customers];

        // Search filter
        if (searchTerm.trim()) {
            const search = searchTerm.toLowerCase();
            result = result.filter(c =>
                c.name?.toLowerCase().includes(search) ||
                c.email?.toLowerCase().includes(search) ||
                String(c.id).includes(search)
            );
        }

        return result;
    }, [customers, searchTerm]);

    // Filter products
    const filteredProducts = useMemo(() => {
        let result = [...products];

        // Search filter
        if (searchTerm.trim()) {
            const search = searchTerm.toLowerCase();
            result = result.filter(p =>
                p.product_name?.toLowerCase().includes(search) ||
                p.product_code?.toLowerCase().includes(search) ||
                String(p.id).includes(search)
            );
        }

        return result;
    }, [products, searchTerm]);

    // Stats
    const stats = useMemo(() => ({
        total: customers.length,
        active: customers.filter(c => c.active).length,
        inactive: customers.filter(c => !c.active).length
    }), [customers]);

    // Handle customer selection
    function selectCustomer(customer) {
        setSelectedCustomer(customer);
        setOrderForm({
            ...orderForm,
            vendor_id: customer.id,
            shipping_address: customer.address || "Vendor Location, Mumbai"
        });
    }

    // Calculate total quantity per product in cart
    const getProductQuantityInCart = useCallback((productId) => {
        return cart.reduce((total, item) => {
            if (item.product_id === productId) {
                return total + (parseInt(item.qty) || 0);
            }
            return total;
        }, 0);
    }, [cart]);

    // Add product to cart - update to use totalStock with stock validation
    function addToCart(product) {
        const existingItem = cart.find(item => item.product_id === product.id);
        const currentQtyInCart = getProductQuantityInCart(product.id);
        
        // Check if adding one more would exceed stock
        if (currentQtyInCart + 1 > (product.totalStock || 0)) {
            toast(`Cannot add more of ${product.product_name}. Only ${product.totalStock} available in stock.`, "error");
            return;
        }
        
        if (existingItem) {
            // Increase quantity if product already in cart
            setCart(cart.map(item => 
                item.product_id === product.id 
                    ? { ...item, qty: item.qty + 1 }
                    : item
            ));
        } else {
            // Add new product to cart
            setCart([...cart, {
                product_id: product.id,
                product_name: product.product_name,
                product_code: product.product_code,
                qty: 1,
                unit_price: product.mrp || 0,
                stock: product.totalStock || 0  // Use totalStock
            }]);
        }
    }

    // Remove item from cart
    function removeFromCart(productId) {
        setCart(cart.filter(item => item.product_id !== productId));
    }

    // Update item quantity in cart with stock validation
    function updateCartQuantity(productId, qty) {
        if (qty <= 0) {
            removeFromCart(productId);
            return;
        }
        
        // Find the product to get its stock info
        const cartItem = cart.find(item => item.product_id === productId);
        if (cartItem) {
            const product = products.find(p => p.id === productId);
            if (product && qty > (product.totalStock || 0)) {
                toast(`Cannot set quantity to ${qty} for ${product.product_name}. Only ${product.totalStock} available in stock.`, "error");
                return;
            }
        }
        
        setCart(cart.map(item => 
            item.product_id === productId 
                ? { ...item, qty: parseInt(qty) }
                : item
        ));
    }

    // Handle form submission
    async function handleSubmit(e) {
        e.preventDefault();
        
        // Validate form
        if (!orderForm.vendor_id) {
            toast("Please select a vendor", "error");
            return;
        }
        
        if (cart.length === 0) {
            toast("Please add products to the cart", "error");
            return;
        }
        
        // Check if vehicle is selected
        if (!orderForm.vehicle_id) {
            toast("Please select a vehicle", "error");
            return;
        }
        
        // Check vehicle capacity
        if (isOverCapacity) {
            toast("Order exceeds vehicle capacity. Please reduce quantity or select a larger vehicle.", "error");
            return;
        }
        
        // Show modal for confirmation and notes
        setShowCreateOrderModal(true);
    }

    // Actually create the order
    async function confirmCreateOrder() {
        // Prepare order data
        const orderData = {
            vendor_id: orderForm.vendor_id,
            order_type: "admin_to_vendor", // Fixed value
            vehicle_id: orderForm.vehicle_id ? parseInt(orderForm.vehicle_id) : null,
            shipping_address: orderForm.shipping_address,
            notes: orderForm.notes,
            items: cart.map(item => ({
                product_id: item.product_id,
                qty: item.qty,
                unit_price: parseFloat(item.unit_price) || 0,
                notes: ""
            }))
        };
        
        try {
            await createOrder(orderData);
            setShowCreateOrderModal(false);
        } catch (err) {
            // Error already handled in createOrder
        }
    }

    // Calculate order summary
    const orderSummary = useMemo(() => {
        const totalItems = cart.length;
        const totalQuantity = cart.reduce((sum, item) => sum + (parseInt(item.qty) || 0), 0);
        const totalAmount = cart.reduce((sum, item) => 
            sum + ((parseInt(item.qty) || 0) * (parseFloat(item.unit_price) || 0)), 0);
        
        return { totalItems, totalQuantity, totalAmount };
    }, [cart]);

    // Get selected vehicle
    const selectedVehicle = useMemo(() => {
        if (!orderForm.vehicle_id) return null;
        return vehicles.find(vehicle => vehicle.id == orderForm.vehicle_id) || null;
    }, [orderForm.vehicle_id, vehicles]);

    // Calculate vehicle capacity usage
    const vehicleCapacityInfo = useMemo(() => {
        if (!selectedVehicle || orderSummary.totalQuantity === 0) {
            return null;
        }

        const capacity = selectedVehicle.capacity_weight || 0;
        const used = orderSummary.totalQuantity;
        const percentage = capacity > 0 ? Math.min((used / capacity) * 100, 100) : 0;
        
        return {
            capacity,
            used,
            percentage,
            unit: selectedVehicle.capacity_unit || 'units',
            remaining: Math.max(capacity - used, 0)
        };
    }, [selectedVehicle, orderSummary.totalQuantity]);

    // Check if cart exceeds vehicle capacity
    const isOverCapacity = useMemo(() => {
        if (!vehicleCapacityInfo) return false;
        return vehicleCapacityInfo.used > vehicleCapacityInfo.capacity;
    }, [vehicleCapacityInfo]);

    if (loading) {
        return (
            <div className="min-h-screen flex bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-950">
                <MasterAdminSidebar />
                <main className="flex-1 p-8">
                    <div className="animate-pulse space-y-6">
                        <div className="bg-white rounded-2xl shadow-sm p-6 dark:bg-gray-800 dark:border dark:border-gray-700">
                            <div className="h-8 w-1/3 bg-gray-200 rounded-lg mb-4 dark:bg-gray-700" />
                            <div className="h-4 w-1/4 bg-gray-200 rounded mb-6 dark:bg-gray-700" />
                            <div className="grid grid-cols-2 gap-4">
                                <div className="h-64 bg-gray-200 rounded-xl dark:bg-gray-700" />
                                <div className="h-64 bg-gray-200 rounded-xl dark:bg-gray-700" />
                            </div>
                        </div>
                    </div>
                </main>
            </div>
        );
    }

    return (
        <div className="min-h-screen flex bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-950">
            <MasterAdminSidebar />
            <main className="flex-1 p-4 pb-20">
                {/* Header - Customer Information with Vehicle and Shipping Address */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 mb-4 dark:bg-gray-800 dark:border-gray-700">
                    <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                            <button
                                onClick={() => navigate(-1)}
                                className="flex items-center gap-1 px-3 py-1.5 bg-gray-50 hover:bg-gray-100 text-gray-700 rounded-lg border border-gray-200 transition-all duration-200 dark:bg-gray-800 dark:hover:bg-gray-700 dark:text-gray-200 dark:border-gray-700 text-sm"
                            >
                                <FiArrowLeft className="w-3 h-3" />
                                Back
                            </button>
                            <div>
                                <h1 className="text-xl font-bold text-gray-900 dark:text-white">
                                    Create New Order
                                </h1>
                                <p className="text-gray-500 dark:text-gray-400 text-sm">
                                    Select products and create a new order
                                </p>
                            </div>
                        </div>
                        <div className="flex flex-col md:flex-row gap-3 w-full lg:w-auto">
                            {selectedCustomer && (
                                <div className="bg-blue-50 rounded-lg p-3 border border-blue-200 dark:bg-blue-900/20 dark:border-blue-800 relative group">
                                    <div className="flex items-center gap-2">
                                        <div className={`w-10 h-10 rounded-full bg-gradient-to-br ${getAvatarColor(selectedCustomer.id)} flex items-center justify-center text-white font-bold text-sm`}>
                                            {getInitials(selectedCustomer.name)}
                                        </div>
                                        <div>
                                            <h3 className="font-medium text-gray-900 dark:text-white text-sm">
                                                {selectedCustomer.name}
                                            </h3>
                                            <p className="text-xs text-gray-600 dark:text-gray-300">
                                                {selectedCustomer.distance_2_side} Km
                                            </p>
                                            {selectedCustomer.address && (
                                                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                                    {selectedCustomer.address}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                    {/* Tooltip for customer details */}
                                    <div className="absolute left-0 top-full mt-1 w-56 p-2 bg-white rounded-lg shadow-lg border border-gray-200 z-10 hidden group-hover:block dark:bg-gray-800 dark:border-gray-700 text-xs">
                                        <div className="space-y-1">
                                            <h4 className="font-bold text-gray-900 dark:text-white">{selectedCustomer.db_name}</h4>
                                            <div className="space-y-0.5">
                                                <p className="text-gray-600 dark:text-gray-300"><span className="font-medium">Category:</span> {selectedCustomer.db_category}</p>
                                                <p className="text-gray-600 dark:text-gray-300"><span className="font-medium">Area:</span> {selectedCustomer.area}</p>
                                                <p className="text-gray-600 dark:text-gray-300"><span className="font-medium">Distance:</span> {selectedCustomer.distance_2_side} km</p>
                                                <p className="text-gray-600 dark:text-gray-300"><span className="font-medium">State:</span> {selectedCustomer.state}</p>
                                                <p className="text-gray-600 dark:text-gray-300"><span className="font-medium">Owner:</span> {selectedCustomer.owner_name}</p>
                                                <p className="text-gray-600 dark:text-gray-300"><span className="font-medium">Contact:</span> {selectedCustomer.owner_contact}</p>
                                                <p className="text-gray-600 dark:text-gray-300"><span className="font-medium">Phone:</span> {selectedCustomer.phone_no}</p>
                                                <p className="text-gray-600 dark:text-gray-300"><span className="font-medium">Address:</span> {selectedCustomer.address}</p>
                                                <p className="text-gray-600 dark:text-gray-300"><span className="font-medium">Pin:</span> {selectedCustomer.pin}</p>
                                                <p className="text-gray-600 dark:text-gray-300"><span className="font-medium">Vehicle Type:</span> {selectedCustomer.vehicle}</p>
                                                <p className="text-gray-600 dark:text-gray-300"><span className="font-medium">Payment Terms:</span> {selectedCustomer.payment_terms}</p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}
                            {/* Vehicle Selection */}
                            <div className="bg-gray-50 rounded-lg p-3 border border-gray-200 dark:bg-gray-900 dark:border-gray-700">
                                <label className="block text-xs font-medium text-gray-700 mb-1 dark:text-gray-300">
                                    Vehicle {loadingVehicles && "(Loading...)"}
                                </label>
                                <select
                                    value={orderForm.vehicle_id}
                                    onChange={(e) => setOrderForm({ ...orderForm, vehicle_id: e.target.value })}
                                    disabled={loadingVehicles}
                                    className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                >
                                    <option value="">Select Vehicle</option>
                                    {vehicles.map(vehicle => (
                                        <option 
                                            key={vehicle.id} 
                                            value={vehicle.id} 
                                            className="text-sm"
                                        >
                                            {vehicle.vehicle_number} 
                                            {vehicle.driver ? ` - ${vehicle.driver.name}` : ' (No Driver)'}
                                        </option>
                                    ))}
                                </select>
                                {orderForm.vehicle_id && vehicles.find(v => v.id == orderForm.vehicle_id)?.driver && (
                                    <div className="mt-1 px-2 py-1 bg-blue-50 dark:bg-blue-900/20 rounded text-xs">
                                        <div className="flex items-center gap-1 text-blue-700 dark:text-blue-300">
                                            <FiUser className="w-3 h-3" />
                                            Driver: {vehicles.find(v => v.id == orderForm.vehicle_id)?.driver?.name}
                                        </div>
                                        <div className="text-blue-600 dark:text-blue-400">
                                            {vehicles.find(v => v.id == orderForm.vehicle_id)?.driver?.phone}
                                        </div>
                                    </div>
                                )}
                            </div>
                            {/* Shipping Address */}
                            <div className="bg-gray-50 rounded-lg p-3 border border-gray-200 dark:bg-gray-900 dark:border-gray-700">
                                <label className="block text-xs font-medium text-gray-700 mb-1 dark:text-gray-300">
                                    Shipping Address
                                </label>
                                <input
                                    type="text"
                                    value={orderForm.shipping_address}
                                    onChange={(e) => setOrderForm({ ...orderForm, shipping_address: e.target.value })}
                                    className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                    placeholder="Enter shipping address"
                                />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Main Content - Two Column Layout */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* LEFT: Product Selection Panel */}
                    <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-gray-100 p-4 overflow-hidden flex flex-col dark:bg-gray-800 dark:border-gray-700">
                        <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center gap-2">
                                <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
                                    <FiPackage className="w-4 h-4 text-white" />
                                </div>
                                <div>
                                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                                        Select Products
                                    </h3>
                                    <p className="text-xs text-gray-500 dark:text-gray-400">
                                        {products.length} products available
                                    </p>
                                </div>
                            </div>
                            <button
                                onClick={() => fetchProducts()}
                                disabled={loadingProducts}
                                className="p-1.5 rounded-md bg-gray-100 hover:bg-gray-200 text-gray-600 transition-colors duration-200 dark:bg-gray-700 dark:hover:bg-gray-600 dark:text-gray-300"
                            >
                                <FiRefreshCw className={`w-3 h-3 ${loadingProducts ? 'animate-spin' : ''}`} />
                            </button>
                        </div>

                        {/* Search */}
                        <div className="mb-4">
                            <div className="relative">
                                <FiSearch className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3 h-3 text-gray-400 dark:text-gray-300" />
                                <input
                                    type="text"
                                    placeholder="Search products..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="w-full pl-8 pr-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white"
                                />
                            </div>
                        </div>

                        {/* Product List - Table Structure */}
                        <div className="flex-1 overflow-y-auto pr-1" style={{ maxHeight: '400px' }}>
                            {loadingProducts ? (
                                <div className="text-center py-6 text-gray-500 dark:text-gray-400">
                                    <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
                                    Loading products...
                                </div>
                            ) : filteredProducts.length === 0 ? (
                                <div className="bg-gray-50 rounded-lg p-4 text-center dark:bg-gray-900">
                                    <FiPackage className="w-10 h-10 mx-auto text-gray-400 dark:text-gray-500 mb-2" />
                                    <h3 className="text-base font-medium text-gray-900 mb-1 dark:text-white">
                                        No Products Found
                                    </h3>
                                    <p className="text-gray-500 text-xs dark:text-gray-400">
                                        {searchTerm ? "Try adjusting your search" : "No products in the system yet"}
                                    </p>
                                    <button
                                        onClick={() => fetchProducts()}
                                        className="mt-3 px-3 py-1.5 bg-blue-500 text-white rounded-md hover:bg-blue-600 transition-colors text-sm"
                                    >
                                        Refresh Products
                                    </button>
                                </div>
                            ) : (
                                <div className="border border-gray-200 rounded-md overflow-hidden dark:border-gray-700">
                                    <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                                        <thead className="bg-gray-50 dark:bg-gray-800 sticky top-0 z-10">
                                            <tr>
                                                <th scope="col" className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">
                                                    Product
                                                </th>
                                                <th scope="col" className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">
                                                    Code
                                                </th>
                                                <th scope="col" className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">
                                                    Price
                                                </th>
                                                <th scope="col" className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">
                                                    Stock
                                                </th>
                                                <th scope="col" className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">
                                                    In Cart
                                                </th>
                                                <th scope="col" className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">
                                                    Action
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="bg-white divide-y divide-gray-200 dark:bg-gray-800 dark:divide-gray-700">
                                            {filteredProducts.map((product) => {
                                                const stock = product.totalStock || 0;
                                                const inCart = cart.some(item => item.product_id === product.id);
                                                const quantityInCart = getProductQuantityInCart(product.id);
                                                const canAddMore = quantityInCart < stock;
                                                
                                                return (
                                                    <tr key={product.id} className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors duration-150">
                                                        <td className="px-4 py-2 whitespace-nowrap">
                                                            <div className="text-sm font-medium text-gray-900 dark:text-white">
                                                                {product.product_name}
                                                            </div>
                                                        </td>
                                                        <td className="px-4 py-2 whitespace-nowrap">
                                                            <div className="text-xs text-gray-500 dark:text-gray-400">
                                                                {product.product_code}
                                                            </div>
                                                        </td>
                                                        <td className="px-4 py-2 whitespace-nowrap">
                                                            <div className="text-sm font-bold text-green-600 dark:text-green-400">
                                                                ₹{product.mrp || 0}
                                                            </div>
                                                        </td>
                                                        <td className="px-4 py-2 whitespace-nowrap">
                                                            <StockIndicator stock={stock} />
                                                        </td>
                                                        <td className="px-4 py-2 whitespace-nowrap">
                                                            <div className="text-xs text-gray-500 dark:text-gray-400">
                                                                {inCart ? quantityInCart : 0}
                                                            </div>
                                                        </td>
                                                        <td className="px-4 py-2 whitespace-nowrap text-right text-xs font-medium">
                                                            <button
                                                                onClick={() => addToCart(product)}
                                                                disabled={stock <= 0 || !canAddMore}
                                                                className={`px-2 py-1 text-xs rounded-md font-medium transition-colors transition-transform duration-150 active:scale-95 ${
                                                                    inCart
                                                                        ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300"
                                                                        : stock <= 0
                                                                            ? "bg-gray-100 text-gray-400 cursor-not-allowed dark:bg-gray-700 dark:text-gray-500"
                                                                            : !canAddMore
                                                                                ? "bg-gray-100 text-gray-400 cursor-not-allowed dark:bg-gray-700 dark:text-gray-500"
                                                                                : "bg-blue-500 text-white hover:bg-blue-600"
                                                                }`}
                                                            >
                                                                {inCart 
                                                                    ? `In Cart: ${quantityInCart}` 
                                                                    : stock <= 0 
                                                                        ? "Out of Stock" 
                                                                        : !canAddMore
                                                                            ? "Max Added"
                                                                            : "Add to Cart"}
                                                            </button>
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* RIGHT: Cart */}
                    <div className="lg:col-span-1 bg-white rounded-xl shadow-sm border border-gray-100 p-4 overflow-hidden flex flex-col dark:bg-gray-800 dark:border-gray-700">
                        <div className="flex-1 flex flex-col">
                            <div className="flex-1 overflow-y-auto pr-1">
                                {/* Cart Items - Show First */}
                                <div className="mb-4">
                                    <div className="flex items-center justify-between mb-3">
                                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                                            Order Cart
                                        </h3>
                                        <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-xs font-medium dark:bg-blue-900 dark:text-blue-200">
                                            {cart.length} items
                                        </span>
                                    </div>
                                    
                                    {cart.length === 0 ? (
                                        <div className="text-center py-6 text-gray-500 dark:text-gray-400">
                                            <FiShoppingCart className="w-10 h-10 mx-auto mb-2 text-gray-300 dark:text-gray-600" />
                                            <p>Your cart is empty</p>
                                            <p className="text-xs mt-1">Add products from the left panel</p>
                                        </div>
                                    ) : (
                                        <div className="space-y-2">
                                            {cart.map((item) => {
                                                const product = products.find(p => p.id === item.product_id);
                                                const stock = product ? product.totalStock : item.stock;
                                                const isAtOrOverStock = item.qty >= stock;
                                                
                                                return (
                                                    <div key={item.product_id} className="p-2 bg-gray-50 rounded-md border border-gray-200 dark:bg-gray-900 dark:border-gray-700">
                                                        <div className="flex items-start gap-2">
                                                            <div className="flex-1 min-w-0">
                                                                <h4 className="font-medium text-gray-900 text-xs truncate dark:text-white">
                                                                    {item.product_name}
                                                                </h4>
                                                                <p className="text-xs text-gray-500 dark:text-gray-400">
                                                                    Code: {item.product_code}
                                                                </p>
                                                                <div className="flex items-center gap-1 mt-1">
                                                                    <span className="text-xs font-bold text-green-600 dark:text-green-400">
                                                                        ₹{item.unit_price} × {item.qty}
                                                                    </span>
                                                                    <StockIndicator stock={stock} />
                                                                </div>
                                                                {isAtOrOverStock && stock > 0 && (
                                                                    <div className="mt-1 text-xs text-orange-600 dark:text-orange-400 flex items-center gap-1">
                                                                        <FiAlertCircle className="w-2.5 h-2.5" />
                                                                        Max stock reached
                                                                    </div>
                                                                )}
                                                                {stock <= 0 && (
                                                                    <div className="mt-1 text-xs text-red-600 dark:text-red-400 flex items-center gap-1">
                                                                        <FiAlertCircle className="w-2.5 h-2.5" />
                                                                        Out of stock
                                                                    </div>
                                                                )}
                                                            </div>
                                                            <div className="flex items-center gap-1">
                                                                <button
                                                                    onClick={() => updateCartQuantity(item.product_id, item.qty - 1)}
                                                                    className="w-5 h-5 flex items-center justify-center rounded-full bg-gray-200 text-gray-600 hover:bg-gray-300 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600"
                                                                    disabled={item.qty <= 1}
                                                                >
                                                                    <FiMinus className="w-2 h-2" />
                                                                </button>
                                                                <input
                                                                    type="number"
                                                                    min="1"
                                                                    max={stock}
                                                                    value={item.qty}
                                                                    onChange={(e) => {
                                                                        const value = parseInt(e.target.value) || 0;
                                                                        // Only update if value is within stock limits
                                                                        if (value >= 1 && value <= stock) {
                                                                            updateCartQuantity(item.product_id, value);
                                                                        } else if (value > stock) {
                                                                            // If user enters a value higher than stock, set to max stock
                                                                            updateCartQuantity(item.product_id, stock);
                                                                            toast(`Cannot set quantity to ${value}. Only ${stock} available in stock.`, "error");
                                                                        } else if (value < 1) {
                                                                            // If user enters 0 or negative, remove item
                                                                            removeFromCart(item.product_id);
                                                                        }
                                                                    }}
                                                                    className="w-10 text-center text-xs font-medium border border-gray-300 rounded-md dark:bg-gray-800 dark:border-gray-600 dark:text-white"
                                                                />
                                                                <button
                                                                    onClick={() => updateCartQuantity(item.product_id, item.qty + 1)}
                                                                    className="w-5 h-5 flex items-center justify-center rounded-full bg-gray-200 text-gray-600 hover:bg-gray-300 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600"
                                                                    disabled={isAtOrOverStock}
                                                                >
                                                                    <FiPlus className="w-2 h-2" />
                                                                </button>
                                                                <button
                                                                    onClick={() => removeFromCart(item.product_id)}
                                                                    className="ml-1 p-0.5 text-red-500 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
                                                                >
                                                                    <FiTrash2 className="w-3 h-3" />
                                                                </button>
                                                            </div>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                {/* Fixed Bottom Bar - Order Summary and Actions */}
            <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 shadow-lg p-3 dark:bg-gray-800 dark:border-gray-700">
                <div className="ml-60 pl-6 pr-6 max-w-7xl mx-auto"> {/* Adjusted margin to align with sidebar */}
                    <div className="flex flex-col md:flex-row items-center justify-between gap-3">
                        <div className="flex-1 bg-gray-50 rounded-lg p-2 dark:bg-gray-900 w-full">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <div className="flex items-center gap-3">
                                    <span className="text-gray-600 dark:text-gray-400 text-sm">
                                        Items: <span className="font-medium text-gray-900 dark:text-white">{orderSummary.totalItems}</span>
                                    </span>
                                    <span className="text-gray-600 dark:text-gray-400 text-sm">
                                        Qty: <span className="font-medium text-gray-900 dark:text-white">{orderSummary.totalQuantity}</span>
                                    </span>
                                </div>
                                <div className="flex items-center gap-1">
                                    <span className="text-gray-600 dark:text-gray-400 text-sm">
                                        Total:
                                    </span>
                                    <span className="text-lg font-bold text-green-600 dark:text-green-400">
                                        ₹{orderSummary.totalAmount.toFixed(2)}
                                    </span>
                                </div>
                            </div>
                            
                            {/* Vehicle Capacity Progress Bar */}
                            {vehicleCapacityInfo && (
                                <div className="mt-2 pt-2 border-t border-gray-200 dark:border-gray-700">
                                    <div className="flex flex-wrap items-center justify-between mb-1 gap-2">
                                        <span className="text-xs text-gray-600 dark:text-gray-400">
                                            Vehicle Capacity: {vehicleCapacityInfo.used} / {vehicleCapacityInfo.capacity} {vehicleCapacityInfo.unit}
                                        </span>
                                        <span className={`text-xs font-medium ${isOverCapacity ? 'text-red-600 dark:text-red-400' : 'text-gray-600 dark:text-gray-400'}`}>
                                            {vehicleCapacityInfo.percentage.toFixed(1)}%
                                        </span>
                                    </div>
                                    <div className="w-full bg-gray-200 rounded-full h-1.5 dark:bg-gray-700">
                                        <div 
                                            className={`h-1.5 rounded-full ${
                                                vehicleCapacityInfo.percentage < 70 ? 'bg-green-500' : 
                                                vehicleCapacityInfo.percentage < 90 ? 'bg-yellow-500' : 
                                                isOverCapacity ? 'bg-red-500' : 'bg-orange-500'
                                            }`}
                                            style={{ width: `${Math.min(vehicleCapacityInfo.percentage, 100)}%` }}
                                        ></div>
                                    </div>
                                    {isOverCapacity && (
                                        <div className="mt-1 text-xs text-red-600 dark:text-red-400 flex items-center gap-1">
                                            <FiAlertCircle className="w-3 h-3" />
                                            Order exceeds vehicle capacity by {vehicleCapacityInfo.used - vehicleCapacityInfo.capacity} {vehicleCapacityInfo.unit}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={() => navigate(-1)}
                                className="px-3 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors duration-200 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700 text-sm"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleSubmit}
                                className={`px-4 py-2 bg-gradient-to-r from-blue-500 to-indigo-600 text-white rounded-lg hover:from-blue-600 hover:to-indigo-700 transition-all duration-200 flex items-center justify-center gap-1 font-medium shadow-md text-sm ${
                                    isOverCapacity ? 'opacity-50 cursor-not-allowed' : ''
                                }`}
                                disabled={creatingOrder || !selectedCustomer || cart.length === 0 || isOverCapacity || !orderForm.vehicle_id} // Added vehicle_id check
                            >
                                {creatingOrder ? (
                                    <>
                                        <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                        Creating...
                                    </>
                                ) : (
                                    "Create Order"
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
            </main>

            

            {/* Create Order Confirmation Modal */}
            {showCreateOrderModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                    <div className="bg-white rounded-xl shadow-xl w-full max-w-sm dark:bg-gray-800">
                        <div className="p-4">
                            <div className="flex items-center justify-between mb-3">
                                <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                                    Confirm Order
                                </h3>
                                <button
                                    onClick={() => setShowCreateOrderModal(false)}
                                    className="text-gray-400 hover:text-gray-500 dark:text-gray-300 dark:hover:text-gray-200"
                                >
                                    <FiX className="w-5 h-5" />
                                </button>
                            </div>
                            
                            <div className="mb-4">
                                <div className="bg-blue-50 rounded-lg p-3 mb-3 dark:bg-blue-900/20">
                                    <div className="flex items-center gap-2">
                                        <div className={`w-8 h-8 rounded-full bg-gradient-to-br ${getAvatarColor(selectedCustomer.id)} flex items-center justify-center text-white font-bold text-sm`}>
                                            {getInitials(selectedCustomer.name)}
                                        </div>
                                        <div>
                                            <h4 className="font-semibold text-gray-900 dark:text-white text-sm">
                                                {selectedCustomer.name}
                                            </h4>
                                            <p className="text-xs text-gray-600 dark:text-gray-300">
                                                {selectedCustomer.email}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                                
                                <div className="space-y-2">
                                    <div className="flex justify-between">
                                        <span className="text-gray-600 dark:text-gray-400 text-sm">
                                            Items:
                                        </span>
                                        <span className="font-medium text-gray-900 dark:text-white text-sm">
                                            {orderSummary.totalItems}
                                        </span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-600 dark:text-gray-400 text-sm">
                                            Quantity:
                                        </span>
                                        <span className="font-medium text-gray-900 dark:text-white text-sm">
                                            {orderSummary.totalQuantity}
                                        </span>
                                    </div>
                                    <div className="flex justify-between text-base font-bold pt-1 border-t border-gray-200 dark:border-gray-700">
                                        <span className="text-gray-900 dark:text-white">Total Amount:</span>
                                        <span className="text-green-600 dark:text-green-400">₹{orderSummary.totalAmount.toFixed(2)}</span>
                                    </div>
                                </div>
                                
                                <div className="mt-4">
                                    <label className="block text-xs font-medium text-gray-700 mb-1 dark:text-gray-300">
                                        Order Notes
                                    </label>
                                    <textarea
                                        value={orderForm.notes}
                                        onChange={(e) => setOrderForm({ ...orderForm, notes: e.target.value })}
                                        className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                        placeholder="Enter any special instructions for this order"
                                        rows="2"
                                    />
                                </div>
                            </div>
                            
                            <div className="flex items-center justify-end gap-2">
                                <button
                                    type="button"
                                    onClick={() => setShowCreateOrderModal(false)}
                                    className="px-3 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 transition-colors duration-200 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700 text-sm"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={confirmCreateOrder}
                                    disabled={creatingOrder}
                                    className="flex items-center gap-1 px-3 py-2 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-md hover:from-green-600 hover:to-emerald-700 transition-all duration-200 font-medium shadow-md text-sm"
                                >
                                    {creatingOrder ? (
                                        <>
                                            <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                            Creating...
                                        </>
                                    ) : (
                                        <>
                                            <FiCheck className="w-3 h-3" />
                                            Confirm Order
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}