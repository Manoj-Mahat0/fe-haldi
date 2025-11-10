// src/components/MasterAdminSidebar.jsx
import React, { useEffect, useState, useMemo, useRef, useCallback } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import Logo from "../assets/logo.png";
import { useAuth } from "../context/AuthContext";
import { authFetch } from "../lib/auth";
import {
  FiGrid,
  FiBox,
  FiList,
  FiTag,
  FiUsers,
  FiBarChart2,
  FiSettings,
  FiLogOut,
  FiChevronLeft,
  FiShoppingBag,
  FiTruck,
  FiChevronRight,
  FiTrash2,
  FiPackage,
  FiX,
  FiSearch,
  FiBell,
  FiStar,
  FiClock,
  FiMenu,
  FiFilter,
  FiDownload,
  FiRefreshCw,
  FiUser,
  FiActivity,
  FiZap,
  FiChevronDown,
  FiHome,
  FiTrendingUp,
} from "react-icons/fi";


/**
 * Enhanced MasterAdminSidebar with:
 * - Modern glassmorphism design
 * - Advanced animations with Framer Motion
 * - Search functionality
 * - Notification center
 * - User activity tracking
 * - Favorites system
 * - Better mobile experience
 * - Enhanced accessibility
 */

export default function MasterAdminSidebar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState(() => 
    localStorage.getItem("admin_sidebar_collapsed") === "1"
  );
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [favorites, setFavorites] = useState(() => {
    const saved = localStorage.getItem("admin_favorites");
    return saved ? JSON.parse(saved) : [];
  });
  const [recentActivities, setRecentActivities] = useState([]);
  const [showUserMenu, setShowUserMenu] = useState(false);

  // Close mobile menu on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  // Fetch notifications
  useEffect(() => {
    // Removed call to non-existent endpoint
    // fetchNotifications();
    // const interval = setInterval(fetchNotifications, 60000); // Poll every minute
    // return () => clearInterval(interval);
  }, []);

  async function fetchNotifications() {
    try {
      // Removed call to non-existent endpoint
      // const res = await authFetch("/api/v2/notifications/unread");
      // if (Array.isArray(res)) setNotifications(res);
    } catch (err) {
      console.error("Failed to fetch notifications:", err);
    }
  }

  function toggleCollapse() {
    setCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem("admin_sidebar_collapsed", next ? "1" : "0");
      return next;
    });
  }

  async function handleLogout() {
    try {
      setMobileOpen(false);
      await logout?.();
      navigate("/");
    } catch (err) {
      console.error("Logout failed:", err);
      localStorage.removeItem("token");
      navigate("/");
    }
  }

  function toggleFavorite(path) {
    setFavorites((prev) => {
      const next = prev.includes(path) 
        ? prev.filter((p) => p !== path)
        : [...prev, path];
      localStorage.setItem("admin_favorites", JSON.stringify(next));
      return next;
    });
  }

  // Enhanced navigation structure
  const nav = useMemo(
    () => [
      { 
        to: "/dashboard", 
        label: "Dashboard", 
        icon: FiHome,
        badge: "New",
        description: "Overview and analytics"
      },
      { 
        to: "/master-admin/products", 
        label: "Products", 
        icon: FiBox,
        description: "Manage product catalog"
      },
      { 
        to: "/master-admin/categories", 
        label: "Categories", 
        icon: FiList,
        description: "Product categories"
      },
      { 
        to: "/master-admin/tags", 
        label: "Tags", 
        icon: FiTag,
        description: "Product tags and labels"
      },
      { 
        to: "/master-admin/stock", 
        label: "Inventory", 
        icon: FiPackage,
        description: "Stock management",
        quickActions: [
          { label: "Add Stock", action: "/master-admin/stock/add" },
          { label: "Stock Report", action: "/master-admin/stock/report" }
        ]
      },
      {
        to: "/master-admin/orders",
        label: "Orders",
        icon: FiShoppingBag,
        badge: 12,
        description: "Order management",
        children: [
          { 
            to: "/master-admin/orders", 
            label: "All Orders", 
            icon: FiList,
            badge: 8
          },
          { 
            to: "/master-admin/new-orders", 
            label: "New Orders", 
            icon: FiZap,
            badge: 4
          },
          { 
            to: "/master-admin/orders/deleted", 
            label: "Deleted", 
            icon: FiTrash2 
          },
        ],
      },
      {
        to: "/master-admin/vehicles",
        label: "Fleet",
        icon: FiTruck,
        description: "Vehicle management",
        children: [
          { to: "/master-admin/vehicles", label: "All Vehicles", icon: FiTruck },
          { to: "/master-admin/vehicles/add", label: "Add Vehicle", icon: FiTruck },
        ],
      },
      {
        to: "/master-admin/customers",
        label: "Users",
        icon: FiUsers,
        description: "User management",
        children: [
          { to: "/master-admin/customers", label: "All Users", icon: FiUsers },
          { to: "/master-admin/customers/add-limits", label: "Set Limits", icon: FiSettings },
          { to: "/master-admin/customer-management", label: "Customers", icon: FiUser },
          { to: "/master-admin/plant-management", label: "Plants", icon: FiBox },
          { to: "/master-admin/attandance", label: "Attendance", icon: FiClock },
        ],
      },
      { 
        to: "/master-admin/profile", 
        label: "Profile", 
        icon: FiUser,
        description: "Your profile settings"
      },
    ],
    []
  );

  const quickLinks = useMemo(
    () => [
      { 
        to: "/master-admin/reports", 
        label: "Reports", 
        icon: FiBarChart2,
        color: "from-purple-500 to-pink-500"
      },
      { 
        to: "/master-admin/analytics", 
        label: "Analytics", 
        icon: FiTrendingUp,
        color: "from-blue-500 to-cyan-500"
      },
      { 
        to: "/master-admin/settings", 
        label: "Settings", 
        icon: FiSettings,
        color: "from-orange-500 to-red-500"
      },
    ],
    []
  );

  // Filter navigation based on search
  const filteredNav = useMemo(() => {
    if (!searchQuery.trim()) return nav;
    
    const query = searchQuery.toLowerCase();
    return nav.filter((item) => {
      const matchesItem = item.label.toLowerCase().includes(query) || 
                         item.description?.toLowerCase().includes(query);
      if (matchesItem) return true;
      
      if (item.children) {
        return item.children.some((child) => 
          child.label.toLowerCase().includes(query)
        );
      }
      return false;
    });
  }, [nav, searchQuery]);

  return (
    <>
      {/* Mobile Overlay */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 md:hidden"
          >
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black"
              onClick={() => setMobileOpen(false)} 
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="absolute left-0 top-0 bottom-0 w-80 bg-white dark:bg-gray-900 shadow-2xl"
            >
              <EnhancedSidebarContent
                collapsed={false}
                onToggleCollapse={toggleCollapse}
                user={user}
                onLogout={handleLogout}
                locationPath={location.pathname}
                onCloseMobile={() => setMobileOpen(false)}
                nav={filteredNav}
                quickLinks={quickLinks}
                searchQuery={searchQuery}
                setSearchQuery={setSearchQuery}
                favorites={favorites}
                toggleFavorite={toggleFavorite}
                notifications={notifications}
                showNotifications={showNotifications}
                setShowNotifications={setShowNotifications}
                showUserMenu={showUserMenu}
                setShowUserMenu={setShowUserMenu}
              />
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Desktop Sidebar */}
      <aside
        className={`hidden md:flex flex-col bg-white/95 dark:bg-gray-900/95 backdrop-blur-lg border-r border-gray-200/50 dark:border-gray-800/50 transition-all duration-300 shadow-xl
        ${collapsed ? "w-20" : "w-80"} h-screen sticky top-0`}
      >
        <EnhancedSidebarContent
          collapsed={collapsed}
          onToggleCollapse={toggleCollapse}
          user={user}
          onLogout={handleLogout}
          locationPath={location.pathname}
          nav={filteredNav}
          quickLinks={quickLinks}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          favorites={favorites}
          toggleFavorite={toggleFavorite}
          notifications={notifications}
          showNotifications={showNotifications}
          setShowNotifications={setShowNotifications}
          showUserMenu={showUserMenu}
          setShowUserMenu={setShowUserMenu}
        />
      </aside>

      {/* Mobile Menu Toggle */}
      <motion.button
        whileTap={{ scale: 0.95 }}
        onClick={() => setMobileOpen(true)}
        className="md:hidden fixed top-4 left-4 z-30 p-3 rounded-xl bg-white/90 dark:bg-gray-800/90 backdrop-blur-lg shadow-lg text-gray-700 dark:text-gray-200"
      >
        <FiMenu className="w-5 h-5" />
      </motion.button>

      {/* Notification Center */}
      <AnimatePresence>
        {showNotifications && (
          <NotificationCenter 
            notifications={notifications}
            onClose={() => setShowNotifications(false)}
          />
        )}
      </AnimatePresence>
    </>
  );
}

// Enhanced Sidebar Content Component
function EnhancedSidebarContent({
  collapsed,
  onToggleCollapse,
  user,
  onLogout,
  locationPath,
  onCloseMobile,
  nav,
  quickLinks,
  searchQuery,
  setSearchQuery,
  favorites,
  toggleFavorite,
  notifications,
  showNotifications,
  setShowNotifications,
  showUserMenu,
  setShowUserMenu,
}) {
  const [expanded, setExpanded] = useState({});
  const [badges, setBadges] = useState({});
  const [stockDrawerOpen, setStockDrawerOpen] = useState(false);
  const [stockData, setStockData] = useState([]);
  const [loadingStock, setLoadingStock] = useState(false);
  const [hoveredItem, setHoveredItem] = useState(null);

  // Fetch badge counts
  useEffect(() => {
    // Removed call to non-existent endpoint
    // fetchBadges();
  }, []);

  async function fetchBadges() {
    try {
      // Removed call to non-existent endpoint
      // const res = await authFetch("/api/v2/admin/sidebar/counts");
      // if (res && typeof res === "object") setBadges(res);
    } catch (err) {
      console.error("Failed to fetch badges:", err);
    }
  }

  function toggleMenu(key) {
    setExpanded((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  return (
    <div className="h-full flex flex-col">
      {/* Enhanced Header */}
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className={`px-4 py-4 border-b border-gray-200/50 dark:border-gray-800/50 ${collapsed ? "items-center" : ""}`}
      >
        <div className="flex items-center justify-between">
          <div className={`flex items-center gap-3 ${collapsed ? "justify-center" : ""}`}>
            <motion.div 
              whileHover={{ scale: 1.05 }}
              className="relative"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-purple-500 rounded-xl opacity-20 blur-xl" />
              <div className="relative rounded-xl p-2.5 bg-gradient-to-r from-blue-500 to-purple-500 shadow-lg">
                <img src={Logo} alt="Logo" className="h-6 w-auto brightness-0 invert" />
              </div>
            </motion.div>
            
            {!collapsed && (
              <motion.div
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.1 }}
              >
                <h2 className="text-lg font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                  Master Admin
                </h2>
                <p className="text-xs text-gray-500 dark:text-gray-400">Sri Gopal Traders</p>
              </motion.div>
            )}
          </div>

          <div className="flex items-center gap-2">
            {/* Notification Bell */}
            {!collapsed && (
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setShowNotifications(!showNotifications)}
                className="relative p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                <FiBell className="w-5 h-5 text-gray-600 dark:text-gray-300" />
                {notifications.length > 0 && (
                  <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                )}
              </motion.button>
            )}

            {/* Toggle Collapse Button */}
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={onToggleCollapse}
              className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"
            >
              <motion.div
                animate={{ rotate: collapsed ? 180 : 0 }}
                transition={{ duration: 0.2 }}
              >
                <FiChevronLeft className="w-5 h-5 text-gray-600 dark:text-gray-300" />
              </motion.div>
            </motion.button>

            {/* Mobile Close */}
            {onCloseMobile && (
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={onCloseMobile}
                className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 md:hidden"
              >
                <FiX className="w-5 h-5 text-gray-600 dark:text-gray-300" />
              </motion.button>
            )}
          </div>
        </div>
      </motion.div>

      {/* Search Bar */}
      {!collapsed && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="px-4 py-3 border-b border-gray-200/50 dark:border-gray-800/50"
        >
          <div className="relative">
            <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search menu..."
              className="w-full pl-10 pr-4 py-2 text-sm bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2"
              >
                <FiX className="w-4 h-4 text-gray-400 hover:text-gray-600" />
              </button>
            )}
          </div>
        </motion.div>
      )}

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        <AnimatePresence>
          {/* Favorites Section */}
          {!collapsed && favorites.length > 0 && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="mb-4"
            >
              <h3 className="px-2 mb-2 text-xs font-semibold text-gray-400 uppercase">
                Favorites
              </h3>
              <div className="space-y-1">
                {favorites.map((favPath) => {
                  const item = nav.find(n => n.to === favPath);
                  if (!item) return null;
                  return (
                    <EnhancedNavItem
                      key={`fav-${favPath}`}
                      item={item}
                      active={locationPath === favPath}
                      collapsed={collapsed}
                      onCloseMobile={onCloseMobile}
                      isFavorite
                      toggleFavorite={toggleFavorite}
                      badge={badges[item.to] || item.badge}
                      onHover={setHoveredItem}
                    />
                  );
                }).filter(Boolean)}
              </div>
            </motion.div>
          )}

          {/* Main Navigation */}
          {!collapsed && (
            <h3 className="px-2 mb-2 text-xs font-semibold text-gray-400 uppercase">
              Main Menu
            </h3>
          )}
          
          {nav.map((item, index) => {
            const isExpanded = expanded[item.to];
            const hasChildren = item.children?.length > 0;
            
            return (
              <motion.div
                key={item.to}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <div className="relative">
                  <EnhancedNavItem
                    item={item}
                    active={locationPath === item.to || 
                            (hasChildren && item.children.some(c => locationPath === c.to))}
                    collapsed={collapsed}
                    onCloseMobile={onCloseMobile}
                    isFavorite={favorites.includes(item.to)}
                    toggleFavorite={toggleFavorite}
                    badge={item.badge || badges[item.to]}
                    onHover={setHoveredItem}
                    hasChildren={hasChildren}
                    isExpanded={isExpanded}
                    onToggleExpand={() => toggleMenu(item.to)}
                  />
                  
                  {/* Submenu */}
                  <AnimatePresence>
                    {hasChildren && isExpanded && !collapsed && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2 }}
                        className="ml-4 mt-1 space-y-1"
                      >
                        {item.children.map((child) => (
                          <EnhancedSubNavItem
                            key={child.to}
                            item={child}
                            active={locationPath === child.to}
                            onCloseMobile={onCloseMobile}
                            badge={child.badge || badges[child.to]}
                          />
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </motion.div>
            );
          })}

         
        </AnimatePresence>

        
      </nav>

      {/* User Profile Footer */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="px-4 py-4 border-t border-gray-200/50 dark:border-gray-800/50"
      >
        {user ? (
          <div className={`relative ${collapsed ? "flex justify-center" : ""}`}>
            <motion.button
              whileHover={{ scale: 1.02 }}
              onClick={() => setShowUserMenu(!showUserMenu)}
              className={`w-full flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition ${
                collapsed ? "justify-center" : ""
              }`}
            >
              <div className="relative">
                <div className="w-10 h-10 rounded-full bg-gradient-to-r from-blue-500 to-purple-500 flex items-center justify-center text-white font-semibold">
                  {user.name?.charAt(0).toUpperCase()}
                </div>
                <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white rounded-full" />
              </div>
              
              {!collapsed && (
                <>
                  <div className="flex-1 text-left">
                    <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                      {user.name}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {user.role || "Admin"}
                    </p>
                  </div>
                  <FiChevronDown className={`w-4 h-4 text-gray-400 transition-transform ${
                    showUserMenu ? "rotate-180" : ""
                  }`} />
                </>
              )}
            </motion.button>

            {/* User Menu Dropdown */}
            <AnimatePresence>
              {showUserMenu && !collapsed && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="absolute bottom-full left-0 right-0 mb-2 bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 overflow-hidden"
                >
                  <Link
                    to="/master-admin/profile"
                    className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-700"
                    onClick={() => {
                      setShowUserMenu(false);
                      onCloseMobile?.();
                    }}
                  >
                    <FiUser className="w-4 h-4" />
                    <span className="text-sm">View Profile</span>
                  </Link>
                  <Link
                    to="/master-admin/settings"
                    className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-700"
                    onClick={() => {
                      setShowUserMenu(false);
                      onCloseMobile?.();
                    }}
                  >
                    <FiSettings className="w-4 h-4" />
                    <span className="text-sm">Settings</span>
                  </Link>
                  <Link
                    to="/master-admin/activity"
                    className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-700"
                    onClick={() => {
                      setShowUserMenu(false);
                      onCloseMobile?.();
                    }}
                  >
                    <FiActivity className="w-4 h-4" />
                    <span className="text-sm">Activity Log</span>
                  </Link>
                  <Link
                    to="/master-admin/vehicles"
                    className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-700"
                    onClick={() => {
                      setShowUserMenu(false);
                      onCloseMobile?.();
                    }}
                  >
                    <FiTruck className="w-4 h-4" />
                    <span className="text-sm">Vehicle Management</span>
                  </Link>
                  <div className="border-t border-gray-200 dark:border-gray-700">
                    <button
                      onClick={() => {
                        setShowUserMenu(false);
                        onLogout();
                      }}
                      className="w-full flex items-center gap-3 px-4 py-3 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
                    >
                      <FiLogOut className="w-4 h-4" />
                      <span className="text-sm">Sign Out</span>
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ) : (
          <Link
            to="/login"
            className="block w-full px-4 py-2 bg-gradient-to-r from-blue-500 to-purple-500 text-white text-center rounded-lg font-medium hover:shadow-lg transition"
          >
            Sign In
          </Link>
        )}
      </motion.div>

      {/* Enhanced Stock Drawer */}
      <AnimatePresence>
        {stockDrawerOpen && (
          <EnhancedStockDrawer
            isOpen={stockDrawerOpen}
            onClose={() => setStockDrawerOpen(false)}
            fetchData={async () => {
              setLoadingStock(true);
              try {
                const products = await authFetch("/api/v2/products/");
                const stock = await authFetch("/api/v2/stock/");
                // Process and combine data
                const stockMap = {};
                stock.forEach(s => {
                  stockMap[s.product_id] = (stockMap[s.product_id] || 0) + s.quantity;
                });
                const combined = products
                  .map(p => ({
                    ...p,
                    stock_quantity: stockMap[p.id] || 0
                  }))
                  .filter(p => p.stock_quantity > 0)
                  .sort((a, b) => b.stock_quantity - a.stock_quantity);
                setStockData(combined);
              } catch (err) {
                console.error("Failed to fetch stock:", err);
              } finally {
                setLoadingStock(false);
              }
            }}
            stockData={stockData}
            loading={loadingStock}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

// Enhanced Navigation Item Component
function EnhancedNavItem({ 
  item, 
  active, 
  collapsed, 
  onCloseMobile, 
  isFavorite, 
  toggleFavorite,
  badge,
  onHover,
  hasChildren,
  isExpanded,
  onToggleExpand
}) {
  const [showTooltip, setShowTooltip] = useState(false);

  return (
    <div
      className="relative"
      onMouseEnter={() => {
        setShowTooltip(true);
        onHover?.(item.to);
      }}
      onMouseLeave={() => {
        setShowTooltip(false);
        onHover?.(null);
      }}
    >
      <Link
        to={item.to}
        onClick={(e) => {
          if (hasChildren) {
            e.preventDefault();
            onToggleExpand?.();
          } else {
            onCloseMobile?.();
          }
        }}
        className={`group flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 relative overflow-hidden ${
          active
            ? "bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 text-blue-700 dark:text-blue-300 shadow-sm"
            : "hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300"
        }`}
      >
        {/* Animated Background */}
        {active && (
          <motion.div
            layoutId="active-nav"
            className="absolute inset-0 bg-gradient-to-r from-blue-500/10 to-indigo-500/10"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />
        )}

        {/* Icon with gradient background */}
        <div className={`relative flex items-center justify-center h-10 w-10 rounded-lg transition-all ${
          active 
            ? "bg-gradient-to-r from-blue-500 to-indigo-500 text-white shadow-md" 
            : "bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 group-hover:bg-gray-200 dark:group-hover:bg-gray-700"
        }`}>
          <item.icon className="w-5 h-5" />
        </div>

        {!collapsed && (
          <>
            <div className="flex-1">
              <p className="text-sm font-medium">{item.label}</p>
              {item.description && (
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  {item.description}
                </p>
              )}
            </div>

            {/* Badge */}
            {badge && (
              <span className="inline-flex items-center justify-center min-w-[24px] h-6 px-2 text-xs font-semibold rounded-full bg-red-500 text-white">
                {badge}
              </span>
            )}

            {/* Favorite Star */}
            <button
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                toggleFavorite(item.to);
              }}
              className="opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <FiStar
                className={`w-4 h-4 ${
                  isFavorite 
                    ? "fill-yellow-500 text-yellow-500" 
                    : "text-gray-400 hover:text-yellow-500"
                }`}
              />
            </button>

            {/* Expand/Collapse Arrow */}
            {hasChildren && (
              <motion.div
                animate={{ rotate: isExpanded ? 90 : 0 }}
                transition={{ duration: 0.2 }}
              >
                <FiChevronRight className="w-4 h-4 text-gray-400" />
              </motion.div>
            )}
          </>
        )}
      </Link>

      {/* Tooltip for collapsed state */}
      {collapsed && showTooltip && (
        <motion.div
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          className="absolute left-full ml-2 top-1/2 -translate-y-1/2 z-50"
        >
          <div className="bg-gray-900 text-white text-sm px-3 py-2 rounded-lg shadow-xl whitespace-nowrap">
            {item.label}
            {badge && (
              <span className="ml-2 inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 text-xs font-semibold rounded-full bg-red-500 text-white">
                {badge}
              </span>
            )}
            <div className="absolute top-1/2 -left-1 -translate-y-1/2 w-2 h-2 bg-gray-900 rotate-45" />
          </div>
        </motion.div>
      )}
    </div>
  );
}

// Enhanced Sub Navigation Item
function EnhancedSubNavItem({ item, active, onCloseMobile, badge }) {
  return (
    <Link
      to={item.to}
      onClick={onCloseMobile}
      className={`group flex items-center gap-3 px-3 py-2 rounded-lg transition-all ${
        active
          ? "bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300"
          : "hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-600 dark:text-gray-400"
      }`}
    >
      <div className="flex items-center justify-center h-8 w-8 rounded-md bg-gray-100 dark:bg-gray-800">
        <item.icon className="w-4 h-4" />
      </div>
      <span className="text-sm">{item.label}</span>
      {badge && (
        <span className="ml-auto inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 text-xs font-semibold rounded-full bg-red-500 text-white">
          {badge}
        </span>
      )}
    </Link>
  );
}



// Notification Center Component
function NotificationCenter({ notifications, onClose }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50"
    >
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <motion.div
        initial={{ x: "100%" }}
        animate={{ x: 0 }}
        exit={{ x: "100%" }}
        transition={{ type: "spring", damping: 25 }}
        className="absolute right-0 top-0 bottom-0 w-96 bg-white dark:bg-gray-900 shadow-2xl"
      >
        <div className="p-6 border-b border-gray-200 dark:border-gray-800">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold">Notifications</h2>
            <button
              onClick={onClose}
              className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"
            >
              <FiX className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-4 overflow-y-auto h-full pb-20">
          {notifications.length === 0 ? (
            <div className="text-center py-12">
              <FiBell className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500">No new notifications</p>
            </div>
          ) : (
            notifications.map((notif) => (
              <motion.div
                key={notif.id}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg"
              >
                <div className="flex items-start gap-3">
                  <div className="w-2 h-2 bg-blue-500 rounded-full mt-2" />
                  <div className="flex-1">
                    <h3 className="font-medium text-sm">{notif.title}</h3>
                    <p className="text-xs text-gray-500 mt-1">{notif.message}</p>
                    <p className="text-xs text-gray-400 mt-2">{notif.time}</p>
                  </div>
                </div>
              </motion.div>
            ))
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}



