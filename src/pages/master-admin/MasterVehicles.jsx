// src/pages/master-admin/Vehicles.jsx
import React, { useState, useEffect, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import MasterAdminSidebar from "../../components/MasterAdminSidebar";
import { authFetch } from "../../lib/auth";
import { useToast } from "../../components/Toast";
import { 
  FiPlus, FiEdit3, FiTrash2, FiTruck, FiUser, FiUsers, FiSearch,
  FiFilter, FiMapPin, FiPackage, FiActivity, FiCalendar, FiClock,
  FiPhone, FiMail, FiAlertCircle, FiCheckCircle, FiXCircle,
  FiMoreVertical, FiEye, FiDownload, FiRefreshCw, FiKey,
  FiBattery, FiWifi, FiTool, FiStar, FiCopy, FiNavigation,
  FiToggleLeft, FiToggleRight, FiList, FiX, FiGrid, FiLink,
  FiSliders, FiChevronDown, FiChevronUp, FiZap
} from "react-icons/fi";

/**
 * Enhanced Vehicle Management System with Improved UI/UX
 * Compact, information-dense, modern design
 */

export default function MasterAdminVehicles() {
  const toast = useToast();
  
  // State Management
  const [vehicles, setVehicles] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [loadingVehicles, setLoadingVehicles] = useState(false);
  const [loadingDrivers, setLoadingDrivers] = useState(false);
  
  // View States
  const [activeTab, setActiveTab] = useState("all"); // all, vehicles, drivers
  const [viewMode, setViewMode] = useState("grid");
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [showFilters, setShowFilters] = useState(false);
  const [selectedItems, setSelectedItems] = useState([]);
  
  // Advanced Filters
  const [filters, setFilters] = useState({
    vehicleType: "all",
    assignmentStatus: "all",
    dateRange: "all"
  });
  
  // Modal States
  const [showAddVehicleModal, setShowAddVehicleModal] = useState(false);
  const [showAddDriverModal, setShowAddDriverModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showDriverDetailsModal, setShowDriverDetailsModal] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState(null);
  const [selectedDriver, setSelectedDriver] = useState(null);
  
  // Form States
  const [vehicleForm, setVehicleForm] = useState({
    registration: "",
    type: "Heavy Truck",
    brand: "",
    model: "",
    year: new Date().getFullYear(),
    capacity_weight: "",
    capacity_unit: "kg",
    capacity_volume: "",
    fuel_type: "Diesel",
    vehicle_number: "",
    driver_mobile: "",
    lat: "",
    lng: "",
    details: "",
    active: true
  });

  const [driverForm, setDriverForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    address: "",
    aadhaar_number: "",
    license_number: "",
    license_expiry: "",
    experience_years: ""
  });

  const [assignmentForm, setAssignmentForm] = useState({
    vehicle_id: null,
    driver_id: null
  });

  // Fetch Data Functions
  const fetchVehicles = useCallback(async () => {
    setLoadingVehicles(true);
    try {
      console.log('🚀 Fetching vehicles...');
      // First try to fetch all vehicles
      const response = await authFetch("/vehicles/", { method: "GET" });
      console.log('📦 All Vehicles API Response:', response);
      
      // If we get a successful response with vehicles
      if (response?.success && Array.isArray(response?.data)) {
        setVehicles(response.data);
      } else if (Array.isArray(response)) {
        // Handle case where response is direct array
        setVehicles(response);
      } else {
        console.log('⚠️ No vehicles found in response:', response);
        setVehicles([]);
      }
    } catch (error) {
      console.error("❌ Failed to fetch vehicles:", error);
      toast("Failed to load vehicles", "error");
    } finally {
      setLoadingVehicles(false);
    }
  }, [toast]);

  const fetchDrivers = useCallback(async () => {
    setLoadingDrivers(true);
    try {
      console.log('👥 Fetching drivers...');
      const response = await authFetch("/v2/drivers/", { method: "GET" });
      console.log('🚗 Drivers API Response:', response);
      
      if (response?.success && response?.data?.drivers) {
        // Ensure we have the latest assigned_vehicle_id for each driver
        const driversWithAssignments = response.data.drivers.map(driver => ({
          ...driver,
          assigned_vehicle_id: driver.assigned_vehicle_id || null // Ensure the field exists
        }));
        console.log('🔄 Processed drivers with assignments:', driversWithAssignments);
        setDrivers(driversWithAssignments);
      } else {
        console.log('⚠️ No drivers data in response, setting empty array');
        setDrivers([]);
      }
    } catch (error) {
      console.error("❌ Failed to fetch drivers:", error);
      toast("Failed to load drivers", "error");
    } finally {
      setLoadingDrivers(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchVehicles();
    fetchDrivers();
  }, [fetchVehicles, fetchDrivers]);

  // API Operations
  const handleAddVehicle = async () => {
    try {
      const payload = {
        driver_mobile: vehicleForm.driver_mobile || "",
        vehicle_number: vehicleForm.vehicle_number || vehicleForm.registration,
        lat: vehicleForm.lat ? parseFloat(vehicleForm.lat) : null,
        lng: vehicleForm.lng ? parseFloat(vehicleForm.lng) : null,
        capacity_weight: vehicleForm.capacity_weight ? parseFloat(vehicleForm.capacity_weight) : null,
        capacity_unit: vehicleForm.capacity_unit,
        details: `${vehicleForm.brand} ${vehicleForm.model} ${vehicleForm.year} - ${vehicleForm.type}`,
        active: vehicleForm.active
      };

      await authFetch("/vehicles/", {
        method: "POST",
        body: JSON.stringify(payload)
      });

      toast("Vehicle added successfully", "success");
      fetchVehicles();
      setShowAddVehicleModal(false);
      resetVehicleForm();
    } catch (error) {
      console.error("Failed to add vehicle:", error);
      toast(error?.message || "Failed to add vehicle", "error");
    }
  };

  const handleAddDriver = async () => {
    try {
      const payload = {
        name: driverForm.name,
        email: driverForm.email,
        phone: driverForm.phone,
        password: driverForm.password,
        address: driverForm.address,
        aadhaar_number: driverForm.aadhaar_number,
        license_number: driverForm.license_number,
        license_expiry: driverForm.license_expiry ? `${driverForm.license_expiry}T00:00:00` : null,
        experience_years: parseInt(driverForm.experience_years) || 0
      };

      await authFetch("/v2/drivers/", {
        method: "POST",
        body: JSON.stringify(payload)
      });

      toast("Driver added successfully", "success");
      fetchDrivers();
      setShowAddDriverModal(false);
      resetDriverForm();
    } catch (error) {
      console.error("Failed to add driver:", error);
      toast(error?.message || "Failed to add driver", "error");
    }
  };

  const handleUpdateVehicle = async (vehicleId, updates) => {
    try {
      console.log('🔄 Updating vehicle:', { vehicleId, updates });
      
      const response = await authFetch(`/vehicles/${vehicleId}`, {
        method: "PATCH",
        body: JSON.stringify(updates)
      });
      
      console.log('✅ Vehicle update response:', response);
      toast("Vehicle updated successfully", "success");
      fetchVehicles();
    } catch (error) {
      console.error("❌ Failed to update vehicle:", error);
      toast(error?.message || "Failed to update vehicle", "error");
    }
  };

  const handleUpdateDriver = async (driverId, updates) => {
    try {
      await authFetch(`/v2/drivers/${driverId}`, {
        method: "PATCH",
        body: JSON.stringify(updates)
      });
      
      toast("Driver updated successfully", "success");
      fetchDrivers();
    } catch (error) {
      console.error("Failed to update driver:", error);
      toast(error?.message || "Failed to update driver", "error");
    }
  };

  const handleAssignVehicleToDriver = async () => {
    try {
      if (!assignmentForm.driver_id || !assignmentForm.vehicle_id) {
        toast("Please select both driver and vehicle", "error");
        return;
      }

      console.log('🔗 Assigning vehicle to driver:', {
        driverId: assignmentForm.driver_id,
        vehicleId: assignmentForm.vehicle_id
      });

      // Get selected driver and vehicle details
      const selectedVehicle = vehicles.find(v => v.id === assignmentForm.vehicle_id);
      const selectedDriver = drivers.find(d => d.id === assignmentForm.driver_id);
      
      if (!selectedVehicle || !selectedDriver) {
        toast("Vehicle or driver not found", "error");
        return;
      }

      console.log('📝 Selected Details:', { 
        vehicle: selectedVehicle,
        driver: selectedDriver
      });

      // Step 1: Update vehicle with driver information
      const vehicleUpdateResponse = await authFetch(`/vehicles/${assignmentForm.vehicle_id}`, {
        method: "PATCH",
        body: JSON.stringify({
          driver_id: selectedDriver.id,
          driver_mobile: selectedDriver.phone,
          assigned_to: selectedDriver.id, // Additional field to track assignment
          active: true // Ensure vehicle remains active
        })
      });

      console.log('✅ Vehicle Update Response:', vehicleUpdateResponse);

      if (!vehicleUpdateResponse?.success && !vehicleUpdateResponse?.id) {
        throw new Error('Failed to update vehicle');
      }

      // Step 2: Assign vehicle to driver
      const response = await authFetch(`/v2/drivers/${assignmentForm.driver_id}/assign-vehicle`, {
        method: "POST",
        body: JSON.stringify({
          vehicle_id: selectedVehicle.id,
          vehicle_number: selectedVehicle.vehicle_number,
          details: selectedVehicle.details
        })
      });

      console.log('✅ Assignment API Response:', response);

      if (response?.success) {
        // Update local state without modifying vehicle data
        const updatedDrivers = drivers.map(d => {
          if (d.id === assignmentForm.driver_id) {
            // Assign vehicle to the selected driver
            return { 
              ...d, 
              assigned_vehicle_id: assignmentForm.vehicle_id,
              vehicle_details: selectedVehicle
            };
          } else if (d.assigned_vehicle_id === assignmentForm.vehicle_id) {
            // Remove assignment from any other driver that might have had this vehicle
            return { 
              ...d, 
              assigned_vehicle_id: null,
              vehicle_details: null
            };
          }
          return d;
        });

        setDrivers(updatedDrivers);

        // Keep the vehicles state intact but update driver assignment
        const updatedVehicles = vehicles.map(v => {
          if (v.id === assignmentForm.vehicle_id) {
            return {
              ...v,
              driver_id: assignmentForm.driver_id
            };
          }
          return v;
        });
        setVehicles(updatedVehicles);

        console.log('🔄 Updated states:', {
          drivers: updatedDrivers,
          vehicles: updatedVehicles
        });

        toast("Vehicle assigned to driver successfully", "success");
        setShowAssignModal(false);
        resetAssignmentForm();

        // Refresh data after a short delay to ensure server state is updated
        setTimeout(async () => {
          console.log('🔄 Refreshing data from server...');
          await Promise.all([fetchVehicles(), fetchDrivers()]);
          console.log('✅ Data refresh complete');
        }, 1000);
      } else {
        console.log('⚠️ Assignment response was not successful:', response);
        toast("Failed to assign vehicle", "error");
      }
    } catch (error) {
      console.error("❌ Failed to assign vehicle:", error);
      toast(error?.message || "Failed to assign vehicle", "error");
    }
  };

  const handleDeleteVehicle = async (vehicleId) => {
    if (!window.confirm("Are you sure you want to delete this vehicle?")) return;
    
    try {
      await authFetch(`/vehicles/${vehicleId}`, {
        method: "DELETE"
      });
      
      toast("Vehicle deleted successfully", "success");
      fetchVehicles();
    } catch (error) {
      console.error("Failed to delete vehicle:", error);
      toast(error?.message || "Failed to delete vehicle", "error");
    }
  };

  const handleDeleteDriver = async (driverId) => {
    if (!window.confirm("Are you sure you want to delete this driver?")) return;
    
    try {
      await authFetch(`/v2/drivers/${driverId}`, {
        method: "DELETE"
      });
      
      toast("Driver deleted successfully", "success");
      fetchDrivers();
    } catch (error) {
      console.error("Failed to delete driver:", error);
      toast(error?.message || "Failed to delete driver", "error");
    }
  };

  const handleToggleVehicleActive = async (vehicle) => {
    await handleUpdateVehicle(vehicle.id, { active: !vehicle.active });
  };

  const handleToggleDriverActive = async (driver) => {
    await handleUpdateDriver(driver.id, { active: !driver.active });
  };

  // Filter logic
  const filteredVehicles = useMemo(() => {
    let result = [...vehicles];
    
    if (searchQuery) {
      result = result.filter(v => 
        v.vehicle_number?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        v.details?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        v.driver_mobile?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }
    
    if (filterStatus !== "all") {
      result = result.filter(v => {
        if (filterStatus === "active") return v.active;
        if (filterStatus === "inactive") return !v.active;
        return true;
      });
    }

    if (filters.assignmentStatus !== "all") {
      const assignedVehicleIds = drivers.filter(d => d.assigned_vehicle_id).map(d => d.assigned_vehicle_id);
      if (filters.assignmentStatus === "assigned") {
        result = result.filter(v => assignedVehicleIds.includes(v.id));
      } else if (filters.assignmentStatus === "unassigned") {
        result = result.filter(v => !assignedVehicleIds.includes(v.id));
      }
    }
    
    return result;
  }, [vehicles, drivers, searchQuery, filterStatus, filters]);

  const filteredDrivers = useMemo(() => {
    let result = [...drivers];
    
    if (searchQuery) {
      result = result.filter(d => 
        d.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        d.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        d.phone?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        d.license_number?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }
    
    if (filterStatus !== "all") {
      result = result.filter(d => {
        if (filterStatus === "active") return d.active;
        if (filterStatus === "inactive") return !d.active;
        return true;
      });
    }

    if (filters.assignmentStatus !== "all") {
      if (filters.assignmentStatus === "assigned") {
        result = result.filter(d => d.assigned_vehicle_id);
      } else if (filters.assignmentStatus === "unassigned") {
        result = result.filter(d => !d.assigned_vehicle_id);
      }
    }
    
    return result;
  }, [drivers, searchQuery, filterStatus, filters]);

  // Statistics
  const stats = useMemo(() => ({
    totalVehicles: vehicles.length,
    activeVehicles: vehicles.filter(v => v.active).length,
    inactiveVehicles: vehicles.filter(v => !v.active).length,
    assignedVehicles: vehicles.filter(v => drivers.some(d => d.assigned_vehicle_id === v.id)).length,
    totalDrivers: drivers.length,
    activeDrivers: drivers.filter(d => d.active).length,
    assignedDrivers: drivers.filter(d => d.assigned_vehicle_id).length,
    availableDrivers: drivers.filter(d => d.active && !d.assigned_vehicle_id).length
  }), [vehicles, drivers]);

  // Reset form functions
  const resetVehicleForm = () => {
    setVehicleForm({
      registration: "",
      type: "Heavy Truck",
      brand: "",
      model: "",
      year: new Date().getFullYear(),
      capacity_weight: "",
      capacity_unit: "kg",
      capacity_volume: "",
      fuel_type: "Diesel",
      vehicle_number: "",
      driver_mobile: "",
      lat: "",
      lng: "",
      details: "",
      active: true
    });
  };

  const resetDriverForm = () => {
    setDriverForm({
      name: "",
      email: "",
      phone: "",
      password: "",
      address: "",
      aadhaar_number: "",
      license_number: "",
      license_expiry: "",
      experience_years: ""
    });
  };

  const resetAssignmentForm = () => {
    setAssignmentForm({
      vehicle_id: null,
      driver_id: null
    });
  };

  return (
    <div className="min-h-screen flex bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800">
      <MasterAdminSidebar />

      <main className="flex-1 overflow-hidden">
        {/* Compact Header */}
        <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 sticky top-0 z-20 shadow-sm">
          <div className="px-4 py-3">
            {/* Title and Actions */}
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg">
                  <FiTruck className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100">
                    Fleet Management
                  </h1>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {stats.totalVehicles} vehicles • {stats.totalDrivers} drivers
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    fetchVehicles();
                    fetchDrivers();
                  }}
                  className="px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-1.5 transition-colors"
                >
                  <FiRefreshCw className="w-3.5 h-3.5" />
                  Refresh
                </button>
                <button
                  onClick={() => setShowAssignModal(true)}
                  className="px-3 py-1.5 text-sm bg-purple-600 text-white rounded-lg hover:bg-purple-700 flex items-center gap-1.5 transition-colors"
                >
                  <FiLink className="w-3.5 h-3.5" />
                  Assign
                </button>
                <button
                  onClick={() => setShowAddDriverModal(true)}
                  className="px-3 py-1.5 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center gap-1.5 transition-colors"
                >
                  <FiUser className="w-3.5 h-3.5" />
                  Driver
                </button>
                <button
                  onClick={() => setShowAddVehicleModal(true)}
                  className="px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-1.5 transition-colors"
                >
                  <FiPlus className="w-3.5 h-3.5" />
                  Vehicle
                </button>
              </div>
            </div>

            {/* Compact Statistics */}
            <div className="grid grid-cols-8 gap-2 mb-3">
              <CompactStatCard
                label="Vehicles"
                value={stats.totalVehicles}
                color="blue"
                icon={FiTruck}
              />
              <CompactStatCard
                label="Active"
                value={stats.activeVehicles}
                color="green"
                icon={FiCheckCircle}
              />
              <CompactStatCard
                label="Assigned"
                value={stats.assignedVehicles}
                color="purple"
                icon={FiLink}
              />
              <CompactStatCard
                label="Inactive"
                value={stats.inactiveVehicles}
                color="red"
                icon={FiXCircle}
              />
              <CompactStatCard
                label="Drivers"
                value={stats.totalDrivers}
                color="indigo"
                icon={FiUsers}
              />
              <CompactStatCard
                label="Active"
                value={stats.activeDrivers}
                color="teal"
                icon={FiActivity}
              />
              <CompactStatCard
                label="Working"
                value={stats.assignedDrivers}
                color="orange"
                icon={FiZap}
              />
              <CompactStatCard
                label="Available"
                value={stats.availableDrivers}
                color="cyan"
                icon={FiUser}
              />
            </div>

            {/* Tab Navigation and Search */}
            <div className="flex items-center justify-between gap-3">
              {/* Tabs */}
              <div className="flex items-center gap-1 bg-gray-100 dark:bg-gray-900 p-1 rounded-lg">
                <TabButton
                  active={activeTab === "all"}
                  onClick={() => setActiveTab("all")}
                  icon={FiGrid}
                  label="All"
                  count={stats.totalVehicles + stats.totalDrivers}
                />
                <TabButton
                  active={activeTab === "vehicles"}
                  onClick={() => setActiveTab("vehicles")}
                  icon={FiTruck}
                  label="Vehicles"
                  count={stats.totalVehicles}
                />
                <TabButton
                  active={activeTab === "drivers"}
                  onClick={() => setActiveTab("drivers")}
                  icon={FiUsers}
                  label="Drivers"
                  count={stats.totalDrivers}
                />
              </div>

              {/* Search and Filters */}
              <div className="flex items-center gap-2 flex-1 max-w-2xl">
                <div className="relative flex-1">
                  <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search by number, name, phone, license..."
                    className="pl-9 pr-3 py-1.5 w-full text-sm bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="px-3 py-1.5 text-sm bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="all">All Status</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>

                <button
                  onClick={() => setShowFilters(!showFilters)}
                  className={`px-3 py-1.5 text-sm border rounded-lg flex items-center gap-1.5 transition-colors ${
                    showFilters 
                      ? 'bg-blue-50 border-blue-300 text-blue-700 dark:bg-blue-900/20 dark:border-blue-700' 
                      : 'border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700'
                  }`}
                >
                  <FiSliders className="w-3.5 h-3.5" />
                  Filters
                  {showFilters ? <FiChevronUp className="w-3 h-3" /> : <FiChevronDown className="w-3 h-3" />}
                </button>

                <div className="flex items-center gap-1 border border-gray-200 dark:border-gray-700 rounded-lg p-0.5">
                  <button
                    onClick={() => setViewMode("grid")}
                    className={`p-1.5 rounded transition-colors ${
                      viewMode === "grid" 
                        ? "bg-blue-100 text-blue-600 dark:bg-blue-900/20" 
                        : "text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700"
                    }`}
                  >
                    <FiGrid className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => setViewMode("list")}
                    className={`p-1.5 rounded transition-colors ${
                      viewMode === "list" 
                        ? "bg-blue-100 text-blue-600 dark:bg-blue-900/20" 
                        : "text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700"
                    }`}
                  >
                    <FiList className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Advanced Filters */}
            <AnimatePresence>
              {showFilters && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden"
                >
                  <div className="flex items-center gap-2 pt-3 border-t border-gray-200 dark:border-gray-700 mt-3">
                    <select
                      value={filters.assignmentStatus}
                      onChange={(e) => setFilters({ ...filters, assignmentStatus: e.target.value })}
                      className="px-3 py-1.5 text-sm bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg"
                    >
                      <option value="all">All Assignments</option>
                      <option value="assigned">Assigned</option>
                      <option value="unassigned">Unassigned</option>
                    </select>

                    <select
                      value={filters.vehicleType}
                      onChange={(e) => setFilters({ ...filters, vehicleType: e.target.value })}
                      className="px-3 py-1.5 text-sm bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg"
                    >
                      <option value="all">All Types</option>
                      <option value="Heavy Truck">Heavy Truck</option>
                      <option value="Medium Truck">Medium Truck</option>
                      <option value="Light Commercial">Light Commercial</option>
                    </select>

                    <button
                      onClick={() => setFilters({
                        vehicleType: "all",
                        assignmentStatus: "all",
                        dateRange: "all"
                      })}
                      className="px-3 py-1.5 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                    >
                      Clear Filters
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Content Area - Reduced padding */}
        <div className="p-3 overflow-y-auto h-[calc(100vh-280px)]">
          {/* All Tab - Mixed View */}
          {activeTab === "all" && (
            <div className="space-y-3">
              {/* Vehicles Section */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 flex items-center gap-2">
                    <FiTruck className="w-4 h-4" />
                    Vehicles ({filteredVehicles.length})
                  </h3>
                </div>
                
                {loadingVehicles ? (
                  <LoadingGrid count={6} />
                ) : viewMode === "grid" ? (
                  <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-2">
                    {filteredVehicles.slice(0, 8).map((vehicle) => (
                      <CompactVehicleCard
                        key={vehicle.id}
                        vehicle={vehicle}
                        onEdit={() => {
                          setSelectedVehicle(vehicle);
                          setShowDetailsModal(true);
                        }}
                        onDelete={() => handleDeleteVehicle(vehicle.id)}
                        onToggleActive={() => handleToggleVehicleActive(vehicle)}
                        drivers={drivers}
                      />
                    ))}
                  </div>
                ) : (
                  <CompactVehicleTable
                    vehicles={filteredVehicles.slice(0, 8)}
                    drivers={drivers}
                    onEdit={(vehicle) => {
                      setSelectedVehicle(vehicle);
                      setShowDetailsModal(true);
                    }}
                    onDelete={handleDeleteVehicle}
                    onToggleActive={handleToggleVehicleActive}
                  />
                )}
              </div>

              {/* Drivers Section */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 flex items-center gap-2">
                    <FiUsers className="w-4 h-4" />
                    Drivers ({filteredDrivers.length})
                  </h3>
                </div>
                
                {loadingDrivers ? (
                  <LoadingGrid count={4} />
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-6 gap-2">
                    {filteredDrivers.slice(0, 12).map((driver) => (
                      <CompactDriverCard
                        key={driver.id}
                        driver={driver}
                        onEdit={() => {
                          setSelectedDriver(driver);
                          setShowDriverDetailsModal(true);
                        }}
                        onDelete={() => handleDeleteDriver(driver.id)}
                        onToggleActive={() => handleToggleDriverActive(driver)}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Vehicles Tab */}
          {activeTab === "vehicles" && (
            loadingVehicles ? (
              <LoadingGrid count={12} />
            ) : viewMode === "grid" ? (
              <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-2">
                {filteredVehicles.map((vehicle) => (
                  <CompactVehicleCard
                    key={vehicle.id}
                    vehicle={vehicle}
                    onEdit={() => {
                      setSelectedVehicle(vehicle);
                      setShowDetailsModal(true);
                    }}
                    onDelete={() => handleDeleteVehicle(vehicle.id)}
                    onToggleActive={() => handleToggleVehicleActive(vehicle)}
                    drivers={drivers}
                  />
                ))}
              </div>
            ) : (
              <CompactVehicleTable
                vehicles={filteredVehicles}
                drivers={drivers}
                onEdit={(vehicle) => {
                  setSelectedVehicle(vehicle);
                  setShowDetailsModal(true);
                }}
                onDelete={handleDeleteVehicle}
                onToggleActive={handleToggleVehicleActive}
              />
            )
          )}

          {/* Drivers Tab */}
          {activeTab === "drivers" && (
            loadingDrivers ? (
              <LoadingGrid count={12} />
            ) : viewMode === "grid" ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-6 gap-2">
                {filteredDrivers.map((driver) => (
                  <CompactDriverCard
                    key={driver.id}
                    driver={driver}
                    onEdit={() => {
                      setSelectedDriver(driver);
                      setShowDriverDetailsModal(true);
                    }}
                    onDelete={() => handleDeleteDriver(driver.id)}
                    onToggleActive={() => handleToggleDriverActive(driver)}
                  />
                ))}
              </div>
            ) : (
              <CompactDriverTable
                drivers={filteredDrivers}
                onEdit={(driver) => {
                  setSelectedDriver(driver);
                  setShowDriverDetailsModal(true);
                }}
                onDelete={handleDeleteDriver}
                onToggleActive={handleToggleDriverActive}
              />
            )
          )}

          {/* Empty State */}
          {((activeTab === "all" && filteredVehicles.length === 0 && filteredDrivers.length === 0) ||
            (activeTab === "vehicles" && filteredVehicles.length === 0) ||
            (activeTab === "drivers" && filteredDrivers.length === 0)) && (
            <div className="flex flex-col items-center justify-center py-16 text-gray-400">
              <FiAlertCircle className="w-16 h-16 mb-4" />
              <p className="text-lg font-medium">No results found</p>
              <p className="text-sm">Try adjusting your search or filters</p>
            </div>
          )}
        </div>
      </main>

      {/* Modals */}
      <AnimatePresence>
        {showAddVehicleModal && (
          <Modal onClose={() => setShowAddVehicleModal(false)}>
            <AddVehicleForm
              form={vehicleForm}
              setForm={setVehicleForm}
              onSubmit={handleAddVehicle}
              onCancel={() => setShowAddVehicleModal(false)}
            />
          </Modal>
        )}

        {showAddDriverModal && (
          <Modal onClose={() => setShowAddDriverModal(false)}>
            <AddDriverForm
              form={driverForm}
              setForm={setDriverForm}
              onSubmit={handleAddDriver}
              onCancel={() => setShowAddDriverModal(false)}
            />
          </Modal>
        )}

        {showAssignModal && (
          <Modal onClose={() => setShowAssignModal(false)}>
            <AssignVehicleForm
              vehicles={vehicles}
              drivers={drivers}
              form={assignmentForm}
              setForm={setAssignmentForm}
              onSubmit={handleAssignVehicleToDriver}
              onCancel={() => setShowAssignModal(false)}
            />
          </Modal>
        )}

        {showDetailsModal && selectedVehicle && (
          <Modal onClose={() => setShowDetailsModal(false)} size="large">
            <VehicleDetails
              vehicle={selectedVehicle}
              drivers={drivers}
              onClose={() => setShowDetailsModal(false)}
              onUpdate={(updates) => handleUpdateVehicle(selectedVehicle.id, updates)}
            />
          </Modal>
        )}

        {showDriverDetailsModal && selectedDriver && (
          <Modal onClose={() => setShowDriverDetailsModal(false)}>
            <DriverDetails
              driver={selectedDriver}
              onClose={() => setShowDriverDetailsModal(false)}
              onUpdate={(updates) => handleUpdateDriver(selectedDriver.id, updates)}
            />
          </Modal>
        )}
      </AnimatePresence>
    </div>
  );
}

// Component: Compact Stat Card
function CompactStatCard({ label, value, color, icon: Icon }) {
  const colorClasses = {
    blue: "from-blue-500 to-blue-600",
    green: "from-green-500 to-green-600",
    red: "from-red-500 to-red-600",
    purple: "from-purple-500 to-purple-600",
    indigo: "from-indigo-500 to-indigo-600",
    teal: "from-teal-500 to-teal-600",
    orange: "from-orange-500 to-orange-600",
    cyan: "from-cyan-500 to-cyan-600",
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg p-2 border border-gray-200 dark:border-gray-700 hover:shadow-md transition-shadow">
      <div className="flex items-center gap-2">
        <div className={`p-1.5 rounded-lg bg-gradient-to-br ${colorClasses[color]}`}>
          <Icon className="w-3.5 h-3.5 text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{label}</p>
          <p className="text-lg font-bold text-gray-900 dark:text-gray-100">{value}</p>
        </div>
      </div>
    </div>
  );
}

// Component: Tab Button
function TabButton({ active, onClick, icon: Icon, label, count }) {
  return (
    <button
      onClick={onClick}
      className={`px-3 py-1.5 rounded-md text-sm font-medium transition-all flex items-center gap-1.5 ${
        active
          ? "bg-white dark:bg-gray-800 text-blue-600 dark:text-blue-400 shadow-sm"
          : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200"
      }`}
    >
      <Icon className="w-3.5 h-3.5" />
      {label}
      <span className={`px-1.5 py-0.5 text-xs rounded-full ${
        active 
          ? "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400" 
          : "bg-gray-200 text-gray-600 dark:bg-gray-700 dark:text-gray-400"
      }`}>
        {count}
      </span>
    </button>
  );
}

// Component: Compact Vehicle Card
function CompactVehicleCard({ vehicle, onEdit, onDelete, onToggleActive, drivers }) {
  const assignedDriver = drivers.find(d => d.assigned_vehicle_id === vehicle.id);
  const [showMenu, setShowMenu] = useState(false);
  
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-2.5 hover:shadow-lg hover:border-blue-300 dark:hover:border-blue-700 transition-all group"
    >
      <div className="flex items-start justify-between mb-2">
        <div className="flex items-start gap-2 flex-1 min-w-0">
          <div className={`p-1.5 rounded-lg flex-shrink-0 ${
            vehicle.active 
              ? 'bg-gradient-to-br from-green-500 to-green-600' 
              : 'bg-gradient-to-br from-gray-400 to-gray-500'
          }`}>
            <FiTruck className="w-4 h-4 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-sm text-gray-900 dark:text-gray-100 truncate">
              {vehicle.vehicle_number}
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              ID: {vehicle.id}
            </p>
          </div>
        </div>
        
        <div className="relative">
          <button
            onClick={() => setShowMenu(!showMenu)}
            className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700 opacity-0 group-hover:opacity-100 transition-opacity"
          >
            <FiMoreVertical className="w-4 h-4 text-gray-500" />
          </button>
          {showMenu && (
            <div className="absolute right-0 mt-1 w-36 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 z-10">
              <button
                onClick={() => { onEdit(); setShowMenu(false); }}
                className="w-full px-3 py-1.5 text-left text-xs hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-2 rounded-t-lg"
              >
                <FiEye className="w-3 h-3" /> Details
              </button>
              <button
                onClick={() => { onToggleActive(); setShowMenu(false); }}
                className="w-full px-3 py-1.5 text-left text-xs hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-2"
              >
                {vehicle.active ? <FiToggleRight className="w-3 h-3" /> : <FiToggleLeft className="w-3 h-3" />}
                {vehicle.active ? 'Deactivate' : 'Activate'}
              </button>
              <button
                onClick={() => { onDelete(); setShowMenu(false); }}
                className="w-full px-3 py-1.5 text-left text-xs hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-2 text-red-600 rounded-b-lg"
              >
                <FiTrash2 className="w-3 h-3" /> Delete
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="space-y-1 mb-2">
        {vehicle.details && (
          <p className="text-xs text-gray-600 dark:text-gray-400 line-clamp-1">
            {vehicle.details}
          </p>
        )}
        
        <div className="flex items-center gap-3 text-xs">
          {vehicle.capacity_weight && (
            <div className="flex items-center gap-1 text-gray-600 dark:text-gray-400">
              <FiPackage className="w-3 h-3" />
              <span>{vehicle.capacity_weight}{vehicle.capacity_unit}</span>
            </div>
          )}
          
          {vehicle.driver_mobile && (
            <div className="flex items-center gap-1 text-gray-600 dark:text-gray-400">
              <FiPhone className="w-3 h-3" />
              <span className="truncate">{vehicle.driver_mobile}</span>
            </div>
          )}
        </div>
        
        {assignedDriver && (
          <div className="flex items-center gap-1.5 px-2 py-1 bg-blue-50 dark:bg-blue-900/20 rounded text-xs">
            <div className="w-5 h-5 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white text-xs font-semibold">
              {assignedDriver.name.charAt(0)}
            </div>
            <span className="text-blue-700 dark:text-blue-300 font-medium truncate">
              {assignedDriver.name}
            </span>
          </div>
        )}

        {(vehicle.lat && vehicle.lng) && (
          <div className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
            <FiMapPin className="w-3 h-3" />
            <span className="truncate">{vehicle.lat.toFixed(2)}, {vehicle.lng.toFixed(2)}</span>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between pt-2 border-t border-gray-100 dark:border-gray-700">
        <span className="text-xs text-gray-400">
          {new Date(vehicle.created_at).toLocaleDateString()}
        </span>
        <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${
          vehicle.active 
            ? 'bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-400' 
            : 'bg-red-100 text-red-700 dark:bg-red-900/20 dark:text-red-400'
        }`}>
          {vehicle.active ? 'Active' : 'Inactive'}
        </span>
      </div>
    </motion.div>
  );
}

// Component: Compact Driver Card
function CompactDriverCard({ driver, onEdit, onDelete, onToggleActive }) {
  const [showMenu, setShowMenu] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-2.5 hover:shadow-lg hover:border-purple-300 dark:hover:border-purple-700 transition-all group"
    >
      <div className="flex items-center gap-2 mb-2">
        <div className={`w-9 h-9 rounded-full flex items-center justify-center text-white font-semibold text-sm ${
          driver.active 
            ? 'bg-gradient-to-br from-blue-500 to-purple-600' 
            : 'bg-gradient-to-br from-gray-400 to-gray-500'
        }`}>
          {driver.name?.charAt(0).toUpperCase()}
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-sm text-gray-900 dark:text-gray-100 truncate">
            {driver.name}
          </h3>
          <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
            {driver.phone}
          </p>
        </div>
        <button
          onClick={onToggleActive}
          className="flex-shrink-0"
        >
          {driver.active ? (
            <FiToggleRight className="w-5 h-5 text-green-600 dark:text-green-400" />
          ) : (
            <FiToggleLeft className="w-5 h-5 text-gray-400" />
          )}
        </button>
      </div>

      <div className="space-y-1 mb-2">
        <div className="flex items-center gap-1 text-xs text-gray-600 dark:text-gray-400 truncate">
          <FiMail className="w-3 h-3 flex-shrink-0" />
          <span className="truncate">{driver.email}</span>
        </div>
        {driver.license_number && (
          <div className="flex items-center gap-1 text-xs text-gray-600 dark:text-gray-400">
            <FiKey className="w-3 h-3 flex-shrink-0" />
            <span className="truncate">{driver.license_number}</span>
          </div>
        )}
        {driver.assigned_vehicle_id && (
          <div className="px-2 py-1 bg-green-50 dark:bg-green-900/20 rounded text-xs text-green-700 dark:text-green-400 font-medium flex items-center gap-1">
            <FiLink className="w-3 h-3" />
            Vehicle Assigned
          </div>
        )}
      </div>

      <div className="flex gap-1 pt-2 border-t border-gray-100 dark:border-gray-700">
        <button
          onClick={onEdit}
          className="flex-1 px-2 py-1 text-xs text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded transition-colors"
        >
          Details
        </button>
        <button
          onClick={onDelete}
          className="flex-1 px-2 py-1 text-xs text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded transition-colors"
        >
          Delete
        </button>
      </div>
    </motion.div>
  );
}

// Component: Compact Vehicle Table
function CompactVehicleTable({ vehicles, drivers, onEdit, onDelete, onToggleActive }) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
          <thead className="bg-gray-50 dark:bg-gray-900">
            <tr>
              <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">
                Vehicle
              </th>
              <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">
                Details
              </th>
              <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">
                Capacity
              </th>
              <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">
                Driver/Contact
              </th>
              <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">
                Location
              </th>
              <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">
                Status
              </th>
              <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
            {vehicles.map((vehicle) => {
              const assignedDriver = drivers.find(d => d.assigned_vehicle_id === vehicle.id);
              return (
                <tr key={vehicle.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                  <td className="px-3 py-2 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <div className={`p-1 rounded ${vehicle.active ? 'bg-green-100 dark:bg-green-900/20' : 'bg-gray-100 dark:bg-gray-700'}`}>
                        <FiTruck className={`w-3.5 h-3.5 ${vehicle.active ? 'text-green-600 dark:text-green-400' : 'text-gray-400'}`} />
                      </div>
                      <div>
                        <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                          {vehicle.vehicle_number}
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          ID: {vehicle.id}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-2">
                    <div className="text-xs text-gray-700 dark:text-gray-300 max-w-xs truncate">
                      {vehicle.details || '-'}
                    </div>
                  </td>
                  <td className="px-3 py-2 whitespace-nowrap">
                    {vehicle.capacity_weight ? (
                      <div className="text-xs text-gray-700 dark:text-gray-300">
                        {vehicle.capacity_weight} {vehicle.capacity_unit}
                      </div>
                    ) : (
                      <span className="text-xs text-gray-400">-</span>
                    )}
                  </td>
                  <td className="px-3 py-2">
                    {assignedDriver ? (
                      <div className="flex items-center gap-1.5">
                        <div className="w-6 h-6 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white text-xs font-semibold">
                          {assignedDriver.name.charAt(0)}
                        </div>
                        <div className="text-xs text-gray-700 dark:text-gray-300">
                          {assignedDriver.name}
                        </div>
                      </div>
                    ) : vehicle.driver_mobile ? (
                      <div className="text-xs text-gray-600 dark:text-gray-400">
                        {vehicle.driver_mobile}
                      </div>
                    ) : (
                      <span className="text-xs text-gray-400">Not assigned</span>
                    )}
                  </td>
                  <td className="px-3 py-2 whitespace-nowrap">
                    {(vehicle.lat && vehicle.lng) ? (
                      <div className="flex items-center gap-1 text-xs text-gray-600 dark:text-gray-400">
                        <FiMapPin className="w-3 h-3" />
                        <span>{vehicle.lat.toFixed(2)}, {vehicle.lng.toFixed(2)}</span>
                      </div>
                    ) : (
                      <span className="text-xs text-gray-400">-</span>
                    )}
                  </td>
                  <td className="px-3 py-2 whitespace-nowrap">
                    <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${
                      vehicle.active 
                        ? 'bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-400' 
                        : 'bg-red-100 text-red-700 dark:bg-red-900/20 dark:text-red-400'
                    }`}>
                      {vehicle.active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-3 py-2 whitespace-nowrap">
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => onEdit(vehicle)}
                        className="p-1 rounded hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors"
                        title="View Details"
                      >
                        <FiEye className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                      </button>
                      <button
                        onClick={() => onToggleActive(vehicle)}
                        className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                        title={vehicle.active ? 'Deactivate' : 'Activate'}
                      >
                        {vehicle.active ? (
                          <FiToggleRight className="w-3.5 h-3.5 text-green-600 dark:text-green-400" />
                        ) : (
                          <FiToggleLeft className="w-3.5 h-3.5 text-gray-400" />
                        )}
                      </button>
                      <button
                        onClick={() => onDelete(vehicle.id)}
                        className="p-1 rounded hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                        title="Delete"
                      >
                        <FiTrash2 className="w-3.5 h-3.5 text-red-600 dark:text-red-400" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// Component: Compact Driver Table
function CompactDriverTable({ drivers, onEdit, onDelete, onToggleActive }) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
          <thead className="bg-gray-50 dark:bg-gray-900">
            <tr>
              <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">
                Driver
              </th>
              <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">
                Contact
              </th>
              <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">
                License
              </th>
              <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">
                Experience
              </th>
              <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">
                Assignment
              </th>
              <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">
                Status
              </th>
              <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
            {drivers.map((driver) => (
              <tr key={driver.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                <td className="px-3 py-2 whitespace-nowrap">
                  <div className="flex items-center gap-2">
                    <div className={`w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-semibold ${
                      driver.active 
                        ? 'bg-gradient-to-br from-blue-500 to-purple-600' 
                        : 'bg-gray-400'
                    }`}>
                      {driver.name?.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                        {driver.name}
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        ID: {driver.id}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="px-3 py-2">
                  <div className="text-xs text-gray-700 dark:text-gray-300">
                    {driver.phone}
                  </div>
                  <div className="text-xs text-gray-500 dark:text-gray-400 truncate max-w-xs">
                    {driver.email}
                  </div>
                </td>
                <td className="px-3 py-2 whitespace-nowrap">
                  <div className="text-xs text-gray-700 dark:text-gray-300">
                    {driver.license_number || '-'}
                  </div>
                  {driver.license_expiry && (
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      Exp: {new Date(driver.license_expiry).toLocaleDateString()}
                    </div>
                  )}
                </td>
                <td className="px-3 py-2 whitespace-nowrap">
                  <div className="text-xs text-gray-700 dark:text-gray-300">
                    {driver.experience_years ? `${driver.experience_years} years` : '-'}
                  </div>
                </td>
                <td className="px-3 py-2 whitespace-nowrap">
                  {driver.assigned_vehicle_id ? (
                    <span className="px-2 py-0.5 text-xs font-medium bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-400 rounded-full">
                      Assigned
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 text-xs font-medium bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400 rounded-full">
                      Available
                    </span>
                  )}
                </td>
                <td className="px-3 py-2 whitespace-nowrap">
                  <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${
                    driver.active 
                      ? 'bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-400' 
                      : 'bg-red-100 text-red-700 dark:bg-red-900/20 dark:text-red-400'
                  }`}>
                    {driver.active ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td className="px-3 py-2 whitespace-nowrap">
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => onEdit(driver)}
                      className="p-1 rounded hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors"
                      title="View Details"
                    >
                      <FiEye className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    </button>
                    <button
                      onClick={() => onToggleActive(driver)}
                      className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                      title={driver.active ? 'Deactivate' : 'Activate'}
                    >
                      {driver.active ? (
                        <FiToggleRight className="w-3.5 h-3.5 text-green-600 dark:text-green-400" />
                      ) : (
                        <FiToggleLeft className="w-3.5 h-3.5 text-gray-400" />
                      )}
                    </button>
                    <button
                      onClick={() => onDelete(driver.id)}
                      className="p-1 rounded hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                      title="Delete"
                    >
                      <FiTrash2 className="w-3.5 h-3.5 text-red-600 dark:text-red-400" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// Component: Loading Grid
function LoadingGrid({ count }) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-2">
      {[...Array(count)].map((_, i) => (
        <div key={i} className="h-32 bg-gray-100 dark:bg-gray-800 rounded-lg animate-pulse" />
      ))}
    </div>
  );
}

// Form Components (Compact versions)
function AddVehicleForm({ form, setForm, onSubmit, onCancel }) {
  return (
    <div className="p-4">
      <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-4">
        Add New Vehicle
      </h2>
      
      <div className="grid grid-cols-2 gap-3 max-h-[70vh] overflow-y-auto pr-2">
        <div>
          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
            Vehicle Number *
          </label>
          <input
            type="text"
            value={form.vehicle_number}
            onChange={(e) => setForm({ ...form, vehicle_number: e.target.value })}
            className="w-full px-2 py-1.5 text-sm bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500"
            placeholder="KA-01-XX-1234"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
            Driver Mobile
          </label>
          <input
            type="text"
            value={form.driver_mobile}
            onChange={(e) => setForm({ ...form, driver_mobile: e.target.value })}
            className="w-full px-2 py-1.5 text-sm bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500"
            placeholder="+919876543210"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
            Brand
          </label>
          <input
            type="text"
            value={form.brand}
            onChange={(e) => setForm({ ...form, brand: e.target.value })}
            className="w-full px-2 py-1.5 text-sm bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500"
            placeholder="Tata"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
            Model
          </label>
          <input
            type="text"
            value={form.model}
            onChange={(e) => setForm({ ...form, model: e.target.value })}
            className="w-full px-2 py-1.5 text-sm bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500"
            placeholder="Prima LX"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
            Capacity
          </label>
          <div className="flex gap-1">
            <input
              type="number"
              value={form.capacity_weight}
              onChange={(e) => setForm({ ...form, capacity_weight: e.target.value })}
              className="flex-1 px-2 py-1.5 text-sm bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500"
              placeholder="25000"
            />
            <select
              value={form.capacity_unit}
              onChange={(e) => setForm({ ...form, capacity_unit: e.target.value })}
              className="px-2 py-1.5 text-sm bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="kg">kg</option>
              <option value="ton">ton</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
            Type
          </label>
          <select
            value={form.type}
            onChange={(e) => setForm({ ...form, type: e.target.value })}
            className="w-full px-2 py-1.5 text-sm bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500"
          >
            <option value="Heavy Truck">Heavy Truck</option>
            <option value="Medium Truck">Medium Truck</option>
            <option value="Light Commercial">Light Commercial</option>
            <option value="Mini Truck">Mini Truck</option>
            <option value="Pickup">Pickup</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
            Latitude
          </label>
          <input
            type="number"
            step="0.000001"
            value={form.lat}
            onChange={(e) => setForm({ ...form, lat: e.target.value })}
            className="w-full px-2 py-1.5 text-sm bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500"
            placeholder="12.9716"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
            Longitude
          </label>
          <input
            type="number"
            step="0.000001"
            value={form.lng}
            onChange={(e) => setForm({ ...form, lng: e.target.value })}
            className="w-full px-2 py-1.5 text-sm bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500"
            placeholder="77.5946"
          />
        </div>

        <div className="col-span-2">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={form.active}
              onChange={(e) => setForm({ ...form, active: e.target.checked })}
              className="rounded border-gray-300 dark:border-gray-600"
            />
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Active Vehicle
            </span>
          </label>
        </div>
      </div>

      <div className="flex justify-end gap-2 mt-4 pt-3 border-t border-gray-200 dark:border-gray-700">
        <button
          onClick={onCancel}
          className="px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700"
        >
          Cancel
        </button>
        <button
          onClick={onSubmit}
          className="px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          Add Vehicle
        </button>
      </div>
    </div>
  );
}

function AddDriverForm({ form, setForm, onSubmit, onCancel }) {
  return (
    <div className="p-4">
      <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-4">
        Add New Driver
      </h2>
      
      <div className="grid grid-cols-2 gap-3 max-h-[70vh] overflow-y-auto pr-2">
        <div>
          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
            Name *
          </label>
          <input
            type="text"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="w-full px-2 py-1.5 text-sm bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500"
            placeholder="John Doe"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
            Email *
          </label>
          <input
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="w-full px-2 py-1.5 text-sm bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500"
            placeholder="driver@example.com"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
            Phone *
          </label>
          <input
            type="text"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className="w-full px-2 py-1.5 text-sm bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500"
            placeholder="+919876543210"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
            Password *
          </label>
          <input
            type="password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            className="w-full px-2 py-1.5 text-sm bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500"
            placeholder="••••••"
          />
        </div>

        <div className="col-span-2">
          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
            Address
          </label>
          <input
            type="text"
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            className="w-full px-2 py-1.5 text-sm bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500"
            placeholder="123 Main Street, City"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
            Aadhaar Number
          </label>
          <input
            type="text"
            value={form.aadhaar_number}
            onChange={(e) => setForm({ ...form, aadhaar_number: e.target.value })}
            className="w-full px-2 py-1.5 text-sm bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500"
            placeholder="1234-5678-9012"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
            License Number
          </label>
          <input
            type="text"
            value={form.license_number}
            onChange={(e) => setForm({ ...form, license_number: e.target.value })}
            className="w-full px-2 py-1.5 text-sm bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500"
            placeholder="KA1234567890"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
            License Expiry
          </label>
          <input
            type="date"
            value={form.license_expiry}
            onChange={(e) => setForm({ ...form, license_expiry: e.target.value })}
            className="w-full px-2 py-1.5 text-sm bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
            Experience (Years)
          </label>
          <input
            type="number"
            value={form.experience_years}
            onChange={(e) => setForm({ ...form, experience_years: e.target.value })}
            className="w-full px-2 py-1.5 text-sm bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500"
            placeholder="5"
          />
        </div>
      </div>

      <div className="flex justify-end gap-2 mt-4 pt-3 border-t border-gray-200 dark:border-gray-700">
        <button
          onClick={onCancel}
          className="px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700"
        >
          Cancel
        </button>
        <button
          onClick={onSubmit}
          className="px-3 py-1.5 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700"
        >
          Add Driver
        </button>
      </div>
    </div>
  );
}

function AssignVehicleForm({ vehicles, drivers, form, setForm, onSubmit, onCancel }) {
  const availableDrivers = drivers.filter(d => d.active && !d.assigned_vehicle_id);
  const availableVehicles = vehicles.filter(v => v.active);

  return (
    <div className="p-4">
      <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-4">
        Assign Vehicle to Driver
      </h2>
      
      <div className="space-y-3">
        <div>
          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
            Select Driver
          </label>
          <select
            value={form.driver_id || ""}
            onChange={(e) => setForm({ ...form, driver_id: parseInt(e.target.value) })}
            className="w-full px-2 py-1.5 text-sm bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500"
          >
            <option value="">Choose a driver...</option>
            {availableDrivers.map(driver => (
              <option key={driver.id} value={driver.id}>
                {driver.name} - {driver.phone} 
                {driver.license_number && ` - ${driver.license_number}`}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
            Select Vehicle
          </label>
          <select
            value={form.vehicle_id || ""}
            onChange={(e) => setForm({ ...form, vehicle_id: parseInt(e.target.value) })}
            className="w-full px-2 py-1.5 text-sm bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500"
          >
            <option value="">Choose a vehicle...</option>
            {availableVehicles.map(vehicle => (
              <option key={vehicle.id} value={vehicle.id}>
                {vehicle.vehicle_number} 
                {vehicle.details && ` - ${vehicle.details}`}
              </option>
            ))}
          </select>
        </div>

        {form.driver_id && form.vehicle_id && (
          <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
            <p className="text-sm text-blue-800 dark:text-blue-300 flex items-center gap-2">
              <FiAlertCircle className="w-4 h-4" />
              Ready to assign vehicle to driver
            </p>
          </div>
        )}
      </div>

      <div className="flex justify-end gap-2 mt-4 pt-3 border-t border-gray-200 dark:border-gray-700">
        <button
          onClick={onCancel}
          className="px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700"
        >
          Cancel
        </button>
        <button
          onClick={onSubmit}
          disabled={!form.driver_id || !form.vehicle_id}
          className="px-3 py-1.5 text-sm bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Assign Vehicle
        </button>
      </div>
    </div>
  );
}

// Detail Components (Compact versions)
function VehicleDetails({ vehicle, drivers, onClose, onUpdate }) {
  // Check multiple ways a driver might be assigned to a vehicle
  const assignedDriver = drivers.find(d => 
    d.assigned_vehicle_id === vehicle.id || 
    d.id === vehicle.driver_id ||
    d.id === vehicle.assigned_to
  );
  
  return (
    <div className="p-4">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">
          Vehicle Details
        </h2>
        <button
          onClick={onClose}
          className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
        >
          <FiX className="w-5 h-5" />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-3">
          <h3 className="font-semibold text-sm text-gray-900 dark:text-gray-100">
            Vehicle Information
          </h3>
          <InfoRow label="Vehicle Number" value={vehicle.vehicle_number} />
          <InfoRow label="ID" value={vehicle.id} />
          <InfoRow label="Details" value={vehicle.details || '-'} />
          <InfoRow 
            label="Status" 
            value={
              <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${
                vehicle.active 
                  ? 'bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-400' 
                  : 'bg-red-100 text-red-700 dark:bg-red-900/20 dark:text-red-400'
              }`}>
                {vehicle.active ? 'Active' : 'Inactive'}
              </span>
            } 
          />
        </div>

        <div className="space-y-3">
          <h3 className="font-semibold text-sm text-gray-900 dark:text-gray-100">
            Capacity & Location
          </h3>
          {vehicle.capacity_weight && (
            <InfoRow label="Capacity" value={`${vehicle.capacity_weight} ${vehicle.capacity_unit}`} />
          )}
          {vehicle.driver_mobile && (
            <InfoRow label="Driver Mobile" value={vehicle.driver_mobile} />
          )}
          {(vehicle.lat && vehicle.lng) && (
            <>
              <InfoRow label="Latitude" value={vehicle.lat} />
              <InfoRow label="Longitude" value={vehicle.lng} />
            </>
          )}
        </div>

        <div className="space-y-3">
          <h3 className="font-semibold text-sm text-gray-900 dark:text-gray-100">
            Assigned Driver
          </h3>
          {assignedDriver ? (
            <div className="p-2 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white text-sm font-semibold">
                  {assignedDriver.name.charAt(0)}
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{assignedDriver.name}</p>
                  <p className="text-xs text-gray-600 dark:text-gray-400">{assignedDriver.phone}</p>
                </div>
              </div>
            </div>
          ) : (
            <p className="text-sm text-gray-400">No driver assigned</p>
          )}
        </div>

        <div className="space-y-3">
          <h3 className="font-semibold text-sm text-gray-900 dark:text-gray-100">
            Timestamps
          </h3>
          <InfoRow label="Created" value={new Date(vehicle.created_at).toLocaleString()} />
          <InfoRow label="Updated" value={new Date(vehicle.updated_at).toLocaleString()} />
        </div>
      </div>
    </div>
  );
}

function DriverDetails({ driver, onClose, onUpdate }) {
  return (
    <div className="p-4">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">
          Driver Details
        </h2>
        <button
          onClick={onClose}
          className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
        >
          <FiX className="w-5 h-5" />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-3">
          <h3 className="font-semibold text-sm text-gray-900 dark:text-gray-100">
            Personal Information
          </h3>
          <InfoRow label="Name" value={driver.name} />
          <InfoRow label="ID" value={driver.id} />
          <InfoRow label="Email" value={driver.email} />
          <InfoRow label="Phone" value={driver.phone} />
          <InfoRow 
            label="Status" 
            value={
              <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${
                driver.active 
                  ? 'bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-400' 
                  : 'bg-red-100 text-red-700 dark:bg-red-900/20 dark:text-red-400'
              }`}>
                {driver.active ? 'Active' : 'Inactive'}
              </span>
            } 
          />
        </div>

        <div className="space-y-3">
          <h3 className="font-semibold text-sm text-gray-900 dark:text-gray-100">
            Documents & License
          </h3>
          {driver.aadhaar_number && (
            <InfoRow label="Aadhaar" value={driver.aadhaar_number} />
          )}
          {driver.license_number && (
            <InfoRow label="License" value={driver.license_number} />
          )}
          {driver.license_expiry && (
            <InfoRow label="License Expiry" value={new Date(driver.license_expiry).toLocaleDateString()} />
          )}
          {driver.experience_years && (
            <InfoRow label="Experience" value={`${driver.experience_years} years`} />
          )}
        </div>

        <div className="col-span-2 space-y-3">
          <h3 className="font-semibold text-sm text-gray-900 dark:text-gray-100">
            Address
          </h3>
          <p className="text-sm text-gray-700 dark:text-gray-300">{driver.address || 'Not provided'}</p>
        </div>
      </div>
    </div>
  );
}

// Helper Component
function InfoRow({ label, value }) {
  return (
    <div className="flex justify-between items-start gap-2">
      <span className="text-xs text-gray-500 dark:text-gray-400">{label}</span>
      <span className="text-xs font-medium text-gray-900 dark:text-gray-100 text-right">{value}</span>
    </div>
  );
}

// Modal Component
function Modal({ children, onClose, size = "medium" }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
        className={`relative bg-white dark:bg-gray-800 rounded-xl shadow-2xl ${
          size === "large" ? "max-w-5xl" : "max-w-2xl"
        } w-full max-h-[90vh] overflow-hidden`}
      >
        <div className="overflow-y-auto max-h-[90vh]">
          {children}
        </div>
      </motion.div>
    </motion.div>
  );
}