// src/pages/master-admin/CustomerManagement.jsx
import React, { useEffect, useState } from "react";
import MasterAdminSidebar from "../../components/MasterAdminSidebar";


import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../components/Toast";
import { authFetch, authFetchFile } from "../../lib/auth";


export default function CustomerManagement() {
  const { token } = useAuth();
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [customers, setCustomers] = useState([]);
  const [filteredCustomers, setFilteredCustomers] = useState([]);

  // Form states
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showEditForm, setShowEditForm] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false); // New state for import modal
  const [importFile, setImportFile] = useState(null); // New state for import file
  const [importing, setImporting] = useState(false); // New state for import process
  // NEW: State for granular import progress
  const [importProgress, setImportProgress] = useState({ 
    total: 0, 
    current: 0, 
    successful: 0, 
    failed: 0,
    currentCustomerName: "" 
  }); 

  // Customer data for forms
  const [currentCustomer, setCurrentCustomer] = useState(null);
  const [formData, setFormData] = useState({
    db_name: "",
    db_category: "",
    area: "",
    distance_2_side: "",
    state: "",
    owner_name: "",
    owner_contact: "",
    contact: "",
    owner_aadhar: "",
    pan_no: "",
    gst_no: "",
    g_mail: "",
    address: "",
    pin: "",
    vehicle: "",
    so_name: "",
    so_contact: "",
    payment_terms: "",
    cd: "",
    cd_percentage: "",
    pdp: ""
  });

  // Search and filter - REMOVED searchTerm, ADDED Advanced Filter logic
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false); // NEW STATE
  const [filterCriteria, setFilterCriteria] = useState({ // NEW STATE
    db_name: "",
    db_category: "",
    area: "",
    distance_2_side: "",
    state: "",
    owner_name: "",
    owner_contact: "",
    contact: "",
    owner_aadhar: "",
    pan_no: "",
    gst_no: "",
    g_mail: "",
    address: "",
    pin: "",
    vehicle: "",
    so_name: "",
    so_contact: "",
    payment_terms: "",
    cd: "",
    cd_percentage: "",
    pdp: ""
  });

  // NEW STATE: Stores unique values for dropdown filters
  const [uniqueFilterOptions, setUniqueFilterOptions] = useState({}); 

  // Load customers
  useEffect(() => {
    loadCustomers();
  }, []);

  // NEW EFFECT: Extract unique values for dropdowns whenever customers change
  useEffect(() => {
    if (customers.length === 0) {
      setUniqueFilterOptions({});
      return;
    }

    const dropdownFields = ['db_category', 'state', 'vehicle', 'payment_terms', 'cd', 'pdp'];
    
    const options = {};
    
    dropdownFields.forEach(field => {
      const uniqueValues = new Set();
      customers.forEach(customer => {
        // Ensure value exists and is trimmed
        const value = String(customer[field] || "").trim();
        if (value) {
          uniqueValues.add(value);
        }
      });
      // Sort the options alphabetically for better UX
      options[field] = Array.from(uniqueValues).sort(); 
    });

    setUniqueFilterOptions(options);

  }, [customers]); // Dependency on customers

  // Filter customers based on filterCriteria (UPDATED LOGIC)
  useEffect(() => {
    // Check if all filter criteria are empty
    const isFilterEmpty = Object.values(filterCriteria).every(val => !val);

    if (isFilterEmpty) {
      setFilteredCustomers(customers);
      return;
    }

    const filtered = customers.filter(customer => {
        // Assume customer matches initially
        let matches = true;
        
        // Iterate through all filter criteria
        for (const key in filterCriteria) {
            const filterValue = String(filterCriteria[key]).toLowerCase().trim();
            if (filterValue) {
                // Ensure customer property exists and convert to string for comparison
                const customerValue = String(customer[key] || "").toLowerCase().trim();
                
                // Special handling for number fields (filter by start with for simplicity)
                if (key === 'distance_2_side' || key === 'cd_percentage') {
                    // Check if the number string starts with the filter string
                    if (!customerValue.startsWith(filterValue)) {
                        matches = false;
                        break;
                    }
                } else if (['db_category', 'state', 'vehicle', 'payment_terms', 'cd', 'pdp'].includes(key)) {
                    // For dropdown fields, force an exact match (since partial match is usually not desired for select options)
                    if (customerValue !== filterValue) {
                        matches = false;
                        break;
                    }
                } else {
                    // Standard string partial match for all other text fields
                    if (!customerValue.includes(filterValue)) {
                        matches = false;
                        break;
                    }
                }
            }
        }
        return matches;
    });

    setFilteredCustomers(filtered);
  }, [filterCriteria, customers]); // Dependency on filterCriteria and customers

  const handleFilterChange = (e) => { // NEW HANDLER
    const { name, value } = e.target;
    setFilterCriteria(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const loadCustomers = async () => {
    try {
      setLoading(true);
      const data = await authFetch("/customers/", { method: "GET" });
      setCustomers(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Error loading customers:", err);
      toast(err.message || "Failed to load customers", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmitCreate = async (e) => {
    e.preventDefault();
    try {
      const newCustomer = await authFetch("/customers/", {
        method: "POST",
        body: JSON.stringify(formData)
      });
      
      setCustomers(prev => [newCustomer, ...prev]);
      toast("Customer created successfully", "success");
      setShowCreateForm(false);
      resetForm();
    } catch (err) {
      console.error("Error creating customer:", err);
      toast(err.message || "Failed to create customer", "error");
    }
  };

  const handleEditClick = (customer) => {
    setCurrentCustomer(customer);
    setFormData({
      db_name: customer.db_name || "",
      db_category: customer.db_category || "",
      area: customer.area || "",
      distance_2_side: customer.distance_2_side || "",
      state: customer.state || "",
      owner_name: customer.owner_name || "",
      owner_contact: customer.owner_contact || "",
      contact: customer.contact || "",
      owner_aadhar: customer.owner_aadhar || "",
      pan_no: customer.pan_no || "",
      gst_no: customer.gst_no || "",
      g_mail: customer.g_mail || "",
      address: customer.address || "",
      pin: customer.pin || "",
      vehicle: customer.vehicle || "",
      so_name: customer.so_name || "",
      so_contact: customer.so_contact || "",
      payment_terms: customer.payment_terms || "",
      cd: customer.cd || "",
      cd_percentage: customer.cd_percentage || "",
      pdp: customer.pdp || ""
    });
    setShowEditForm(true);
  };

  const handleSubmitEdit = async (e) => {
    e.preventDefault();
    try {
      const updatedCustomer = await authFetch(`/customers/${currentCustomer.id}`, {
        method: "PUT",
        body: JSON.stringify(formData)
      });
      
      setCustomers(prev => 
        prev.map(customer => 
          customer.id === currentCustomer.id ? updatedCustomer : customer
        )
      );
      
      toast("Customer updated successfully", "success");
      setShowEditForm(false);
      resetForm();
    } catch (err) {
      console.error("Error updating customer:", err);
      toast(err.message || "Failed to update customer", "error");
    }
  };

  const handleDeleteClick = (customer) => {
    setCurrentCustomer(customer);
    setShowDeleteModal(true);
  };

  const handleConfirmDelete = async () => {
    try {
      await authFetch(`/customers/${currentCustomer.id}`, {
        method: "DELETE"
      });
      
      setCustomers(prev => prev.filter(customer => customer.id !== currentCustomer.id));
      toast("Customer deleted successfully", "success");
      setShowDeleteModal(false);
      setCurrentCustomer(null);
    } catch (err) {
      console.error("Error deleting customer:", err);
      toast(err.message || "Failed to delete customer", "error");
    }
  };

  // New function for handling file selection
  const handleFileChange = (e) => {
    setImportFile(e.target.files[0]);
  };

  // Reworked function for handling bulk import: reads file and processes one-by-one
  const handleImportSubmit = async (e) => {
    e.preventDefault();
    if (!importFile) {
      toast("Please select a file to import", "error");
      return;
    }
    
    setImporting(true);
    setImportProgress({ total: 0, current: 0, successful: 0, failed: 0, currentCustomerName: "Reading file..." });

    // CSV columns must match the uploaded file's structure EXACTLY (23 columns)
    const csvColumns = [
      'db_name', 'db_category', 'area', 'distance_2_side', 'state', 'owner_name', 
      'owner_contact', 'contact', 'owner_aadhar', 
      'csv_phone_no', // Placeholder for Phone No (column 10) - TO BE SKIPPED IN PAYLOAD
      'csv_aadhar_no', // Placeholder for Aadhar No (column 11) - TO BE SKIPPED IN PAYLOAD
      'pan_no', 'gst_no', 'g_mail', 'address', 'pin', 'vehicle', 
      'so_name', 'so_contact', 'payment_terms', 'cd', 'cd_percentage', 'pdp'
    ];

    // Helper function to safely parse a value to a float, treating empty/invalid strings as 0.
    const safeParseFloat = (value) => {
      const trimmed = (value || "").trim();
      // Fix: If value is an empty string, return 0 instead of "" to avoid "value is not a valid float" error.
      if (trimmed === "") {
          return 0;
      }
      const num = parseFloat(trimmed);
      // Ensure we return a number, or 0 if parsing fails (though backend usually handles non-numeric strings)
      return isNaN(num) ? 0 : num;
    };


    // Simple CSV parser utility (Handles basic comma separation)
    const csvToJson = (csv) => {
        const lines = csv.split('\n').filter(line => line.trim() !== '');
        if (lines.length < 2) return [];

        // Skip the header line (index 0)
        const dataLines = lines.slice(1);
        
        return dataLines.map(line => {
            // Simple split by comma. Note: This is not robust for data containing commas or quotes.
            const values = line.split(',');
            const tempCustomer = {};
            const finalCustomer = {};

            // 1. Map all CSV values to a temporary object using correct indexing (23 columns)
            csvColumns.forEach((key, index) => {
                tempCustomer[key] = (values[index] || "").trim();
            });

            // Basic validation check: ensure DB Name exists
            if (!tempCustomer.db_name) return null; 
            
            // 2. Build the final payload, applying type corrections
            // We use the keys defined in formData (21 keys)
            
            finalCustomer.db_name = tempCustomer.db_name;
            finalCustomer.db_category = tempCustomer.db_category;
            finalCustomer.area = tempCustomer.area;
            // FIX: Convert distance_2_side to float/number, coercing empty string to 0
            finalCustomer.distance_2_side = safeParseFloat(tempCustomer.distance_2_side);
            finalCustomer.state = tempCustomer.state;
            finalCustomer.owner_name = tempCustomer.owner_name;
            finalCustomer.owner_contact = tempCustomer.owner_contact;
            finalCustomer.contact = tempCustomer.contact;
            finalCustomer.owner_aadhar = tempCustomer.owner_aadhar;
            // Note: csv_phone_no and csv_aadhar_no are skipped here, fixing the payload issue.
            finalCustomer.pan_no = tempCustomer.pan_no;
            finalCustomer.gst_no = tempCustomer.gst_no;
            finalCustomer.g_mail = tempCustomer.g_mail;
            finalCustomer.address = tempCustomer.address;
            finalCustomer.pin = tempCustomer.pin;
            finalCustomer.vehicle = tempCustomer.vehicle;
            finalCustomer.so_name = tempCustomer.so_name;
            finalCustomer.so_contact = tempCustomer.so_contact;
            finalCustomer.payment_terms = tempCustomer.payment_terms;
            finalCustomer.cd = tempCustomer.cd;
            // FIX: Convert cd_percentage to float/number, coercing empty string to 0
            finalCustomer.cd_percentage = safeParseFloat(tempCustomer.cd_percentage);
            finalCustomer.pdp = tempCustomer.pdp;


            return finalCustomer;
        }).filter(customer => customer !== null);
    };

    try {
      // 1. Read the file content
      const fileText = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (event) => resolve(event.target.result);
        reader.onerror = (error) => reject(error);
        reader.readAsText(importFile);
      });
      
      // 2. Parse the CSV data
      const customersToImport = csvToJson(fileText);
      const total = customersToImport.length;
      if (total === 0) {
        toast("The file contains no valid customer data.", "error");
        setShowImportModal(false);
        setImportFile(null);
        return;
      }
      setImportProgress(prev => ({ ...prev, total }));

      // 3. Process records one by one
      let successful = 0;
      let failed = 0;

      for (let i = 0; i < total; i++) {
        const customerData = customersToImport[i];
        
        // Update progress for the current record
        setImportProgress(prev => ({ 
          ...prev, 
          current: i + 1,
          currentCustomerName: customerData.db_name || `Customer ${i + 1}`
        }));

        try {
          // Use the single-customer POST API for creation/upsert
          await authFetch("/customers/", {
            method: "POST",
            body: JSON.stringify(customerData)
          });
          successful++;
          setImportProgress(prev => ({ ...prev, successful: prev.successful + 1 }));
        } catch (error) {
          console.error(`Error importing customer ${customerData.db_name}:`, error);
          // Optional: Add logging of the specific API error for failed customers
          failed++;
          setImportProgress(prev => ({ ...prev, failed: prev.failed + 1 }));
        }
      }

      // 4. Final results
      toast(`Import complete: ${successful} successful, ${failed} failed.`, "success");
      
      // Reload customers in the main table
      await loadCustomers();
      
      // Close modal and reset
      setShowImportModal(false);
      setImportFile(null);
    } catch (err) {
      console.error("Error during file read or import process:", err);
      toast(err.message || "Failed to process the import file.", "error");
    } finally {
      setImporting(false);
      setImportProgress({ total: 0, current: 0, successful: 0, failed: 0, currentCustomerName: "" });
    }
  };

  const resetForm = () => {
    setFormData({
      db_name: "",
      db_category: "",
      area: "",
      distance_2_side: "",
      state: "",
      owner_name: "",
      owner_contact: "",
      contact: "",
      owner_aadhar: "",
      pan_no: "",
      gst_no: "",
      g_mail: "",
      address: "",
      pin: "",
      vehicle: "",
      so_name: "",
      so_contact: "",
      payment_terms: "",
      cd: "",
      cd_percentage: "",
      pdp: ""
    });
    setCurrentCustomer(null);
  };

  const formatDate = (dateString) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    return date.toLocaleDateString() + " " + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  // Updated function for downloading template (Includes all 23 columns for consistency with user's file)
  const downloadTemplate = () => {
    // Create a CSV template with all 23 fields to match the user's file structure
    const headers = [
      "DB Name", "DB Category", "Area", "Distance 2 Side", "State", "Owner Name", 
      "Owner Contact", "Contact", "Owner Aadhar", "Phone No", "Aadhar No", "PAN No", 
      "GST No", "Email", "Address", "PIN", "Vehicle", "SO Name", "SO Contact", 
      "Payment Terms", "CD", "CD %", "PDP"
    ];
    
    // Create sample data row
    const sampleData = [
      "SRI Shyam Agency", "DB", "Mango", "125", "Jharkhand", "Sanjay", 
      "1234567890", "1234567890", "0000 0000 0000", "1234567890", "0000 0000 0000", "AGUYDSHUJ", 
      "KJUIBNMHLIKO", "ahgiughhsdgbh@gmail.com", "Post officer road, Mango.", "894562", 
      "PICKUP", "Debashish", "1234567890", "CREDIT", "NO", "0", "M, T, W, T"
    ];
    
    const csvContent = [
      headers.join(","),
      sampleData.join(",")
    ].join("\n");
    
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "customer_template.csv");
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen flex bg-gray-50 dark:bg-gray-900 transition-colors">
      <MasterAdminSidebar />

      <div className="flex-1 p-6 md:p-8">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">Customer Management</h2>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">Manage customer information and details</p>
          </div>

          <div className="flex items-center gap-3">
            {/* NEW: Filter Toggle Button */}
            <button
              onClick={() => setShowAdvancedFilters(prev => !prev)}
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-2"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M3 3a1 1 0 011-1h12a1 1 0 011 1v3a1 1 0 01-.293.707L12 11.414V15a1 1 0 01-.293.707l-2 2A1 1 0 018 17v-5.586L3.293 6.707A1 1 0 013 6V3z" clipRule="evenodd" />
              </svg>
              {showAdvancedFilters ? 'Hide Filters' : 'Show Filters'}
            </button>
            {/* END NEW: Filter Toggle Button */}
            
            <button
              onClick={downloadTemplate}
              className="px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-700 text-white flex items-center gap-2"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 010-1.414l3-3a1 1 0 011.414 1.414L11.414 7H15a1 1 0 110 2h-3.586l2.293 2.293a1 1 0 01-1.414 1.414l-3-3a1 1 0 010-1.414z" clipRule="evenodd" />
              </svg>
              Template
            </button>
            <button
              onClick={() => setShowImportModal(true)}
              className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white flex items-center gap-2"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM9.707 7.293a1 1 0 010-1.414l3-3a1 1 0 011.414 1.414L11.414 7H15a1 1 0 110 2h-3.586l2.293 2.293a1 1 0 01-1.414 1.414l-3-3a1 1 0 010-1.414z" clipRule="evenodd" />
              </svg>
              Import
            </button>
            <button
              onClick={() => {
                resetForm();
                setShowCreateForm(true);
              }}
              className="px-4 py-2 rounded-lg bg-green-600 hover:bg-green-700 text-white flex items-center gap-2"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
              </svg>
              Add Customer
            </button>
          </div>
        </div>

        {/* UPDATED: Advanced Filter Drawer with Dropdowns */}
        {showAdvancedFilters && (
            <div className="mt-4 p-4 bg-white dark:bg-gray-800 rounded-lg shadow-md border border-gray-200 dark:border-gray-700 transition-all duration-300">
                <h4 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4 border-b pb-2 dark:border-gray-700">Advanced Filters</h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-7 gap-4">
                    {Object.keys(filterCriteria).map(key => {
                        const DROPDOWN_FIELDS = ['db_category', 'state', 'vehicle', 'payment_terms', 'cd', 'pdp'];
                        const NUMBER_FIELDS = ['distance_2_side', 'cd_percentage'];

                        const isDropdown = DROPDOWN_FIELDS.includes(key);
                        const isNumber = NUMBER_FIELDS.includes(key);
                        const label = key.replace(/_/g, ' ').replace('db name', 'DB Name').replace('db category', 'DB Category').toUpperCase();

                        return (
                            <div key={key}>
                                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 capitalize">
                                    {label}
                                </label>
                                {isDropdown ? (
                                    <select
                                        name={key}
                                        value={filterCriteria[key]}
                                        onChange={handleFilterChange}
                                        className="mt-1 block w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
                                    >
                                        <option value="">-- All {label} --</option>
                                        {(uniqueFilterOptions[key] || []).map(option => (
                                            <option key={option} value={option.toLowerCase()}>{option}</option>
                                        ))}
                                    </select>
                                ) : (
                                    <input 
                                        type={isNumber ? 'number' : 'text'}
                                        name={key} 
                                        value={filterCriteria[key]} 
                                        onChange={handleFilterChange} 
                                        placeholder={`Filter by ${label}`}
                                        // Use py-1.5 for text/number inputs to keep height consistent with select (py-2)
                                        className="mt-1 block w-full px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white placeholder-gray-400"
                                    />
                                )}
                            </div>
                        );
                    })}
                    <div className="col-span-full mt-2 flex justify-end">
                        <button
                            onClick={() => setFilterCriteria(Object.fromEntries(Object.keys(filterCriteria).map(k => [k, ""])))}
                            type="button"
                            className="px-4 py-2 text-sm rounded-lg bg-red-100 hover:bg-red-200 text-red-700 dark:bg-red-900 dark:text-red-100 dark:hover:bg-red-800 transition-colors"
                        >
                            Clear All Filters
                        </button>
                    </div>
                </div>
            </div>
        )}
        {/* END UPDATED: Advanced Filter Drawer */}
        <div className="mt-6 bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
          {loading ? (
            <div className="p-8 text-center">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500"></div>
              <p className="mt-2 text-gray-600 dark:text-gray-400">Loading customers...</p>
            </div>
          ) : (
            <>
              {filteredCustomers.length === 0 ? (
                <div className="p-8 text-center">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 mx-auto text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                  <h3 className="mt-4 text-lg font-medium text-gray-900 dark:text-gray-100">No customers found</h3>
                  <p className="mt-1 text-gray-500 dark:text-gray-400">
                    No customers match the current filter criteria.
                  </p>
                  <div className="mt-6">
                    <button
                      onClick={() => {
                        resetForm();
                        setShowCreateForm(true);
                      }}
                      className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-green-600 hover:bg-green-700 focus:outline-none"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="-ml-1 mr-2 h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
                      </svg>
                      Add Customer
                    </button>
                  </div>
                </div>
              ) : (
                <div className="overflow-x-auto">
  <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
    <thead className="bg-gray-50 dark:bg-gray-700">
      <tr>
        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider sticky left-0 bg-gray-50 dark:bg-gray-700 z-10">Actions</th>
        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">DB Info</th>
        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Owner Details</th>
        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Contact Info</th>
        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Documents</th>
        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Address</th>
        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Business Info</th>
      </tr>
    </thead>
    <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
      {filteredCustomers.map((customer) => (
        <tr key={customer.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
          {/* Actions */}
          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium sticky left-0 bg-white dark:bg-gray-800 z-10">
            <button
              onClick={() => handleEditClick(customer)}
              className="text-indigo-600 dark:text-indigo-400 hover:text-indigo-900 dark:hover:text-indigo-300 mr-3"
              title="Edit Customer"
            >
              <svg className="w-5 h-5 inline" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
            </button>
            <button
              onClick={() => handleDeleteClick(customer)}
              className="text-red-600 dark:text-red-400 hover:text-red-900 dark:hover:text-red-300"
              title="Delete Customer"
            >
              <svg className="w-5 h-5 inline" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
          </td>

          {/* DB Info */}
          <td className="px-6 py-4 text-sm text-gray-900 dark:text-gray-100">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" title="DB Name">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4" />
                </svg>
                <span title="DB Name">{customer.db_name || "N/A"}</span>
              </div>
              <div className="flex items-center gap-2">
                <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" title="Category">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                </svg>
                <span title="Category">{customer.db_category || "N/A"}</span>
              </div>
              <div className="flex items-center gap-2">
                <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" title="Area">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                <span title="Area">{customer.area || "N/A"}</span>
              </div>
              <div className="flex items-center gap-2">
                <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" title="Distance">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                </svg>
                <span title="Distance 2 Side">{customer.distance_2_side || "N/A"}</span>
              </div>
              <div className="flex items-center gap-2">
                <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" title="State">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 21v-4m0 0V5a2 2 0 012-2h6.5l1 1H21l-3 6 3 6h-8.5l-1-1H5a2 2 0 00-2 2zm9-13.5V9" />
                </svg>
                <span title="State">{customer.state || "N/A"}</span>
              </div>
            </div>
          </td>

          {/* Owner Details */}
          <td className="px-6 py-4 text-sm text-gray-900 dark:text-gray-100">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" title="Owner Name">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
                <span title="Owner Name">{customer.owner_name || "N/A"}</span>
              </div>
              <div className="flex items-center gap-2">
                <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" title="Owner Contact">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                </svg>
                <span title="Owner Contact">{customer.owner_contact || "N/A"}</span>
              </div>
              <div className="flex items-center gap-2">
                <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" title="Owner Aadhar">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0m-5 8a2 2 0 100-4 2 2 0 000 4zm0 0c1.306 0 2.417.835 2.83 2M9 14a3.001 3.001 0 00-2.83 2M15 11h3m-3 4h2" />
                </svg>
                <span title="Owner Aadhar">{customer.owner_aadhar || "N/A"}</span>
              </div>
            </div>
          </td>

          {/* Contact Info */}
          <td className="px-6 py-4 text-sm text-gray-900 dark:text-gray-100">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" title="Contact">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                </svg>
                <span title="Contact">{customer.contact || "N/A"}</span>
              </div>
              <div className="flex items-center gap-2">
                <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" title="Email">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
                <span title="Email" className="truncate max-w-[150px] inline-block">{customer.g_mail || "N/A"}</span>
              </div>
            </div>
          </td>

          {/* Documents */}
          <td className="px-6 py-4 text-sm text-gray-900 dark:text-gray-100">
            <div className="space-y-1">
              {/* Removed Aadhar No display as it is removed from forms */}
              <div className="flex items-center gap-2">
                <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" title="PAN Number">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <span title="PAN Number">{customer.pan_no || "N/A"}</span>
              </div>
              <div className="flex items-center gap-2">
                <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" title="GST Number">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <span title="GST Number">{customer.gst_no || "N/A"}</span>
              </div>
            </div>
          </td>

          {/* Address */}
          <td className="px-6 py-4 text-sm text-gray-900 dark:text-gray-100">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <svg className="w-4 h-4 text-gray-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" title="Address">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                </svg>
                <span title="Address" className="line-clamp-2">{customer.address || "N/A"}</span>
              </div>
              <div className="flex items-center gap-2">
                <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" title="PIN Code">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                </svg>
                <span title="PIN Code">{customer.pin || "N/A"}</span>
              </div>
              <div className="flex items-center gap-2">
                <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" title="Vehicle">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7v8a2 2 0 002 2h6M8 7V5a2 2 0 012-2h4.586a1 1 0 01.707.293l4.414 4.414a1 1 0 01.293.707V15a2 2 0 01-2 2h-2M8 7H6a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2v-2" />
                </svg>
                <span title="Vehicle">{customer.vehicle || "N/A"}</span>
              </div>
            </div>
          </td>

          {/* Business Info */}
          <td className="px-6 py-4 text-sm text-gray-900 dark:text-gray-100">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" title="SO Name">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
                <span title="Sales Officer">{customer.so_name || "N/A"}</span>
              </div>
              <div className="flex items-center gap-2">
                <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" title="SO Contact">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                </svg>
                <span title="SO Contact">{customer.so_contact || "N/A"}</span>
              </div>
              <div className="flex items-center gap-2">
                <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" title="Payment Terms">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h.01M16 12h.01M9 16h.01M13 16h.01M21 12v3a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h14a2 2 0 012 2v2m-6-1h1.5a1 1 0 011 1V15a1 1 0 01-1 1H8.5a1 1 0 01-1-1v-5a1 1 0 011-1H11" />
                </svg>
                <span title="Payment Terms">{customer.payment_terms || "N/A"}</span>
              </div>
              <div className="flex items-center gap-2">
                <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" title="Cash Discount (CD)">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2z" />
                </svg>
                <span title="CD">{customer.cd || "N/A"}</span>
                {customer.cd_percentage && <span title="CD %">({customer.cd_percentage}%)</span>}
              </div>
              <div className="flex items-center gap-2">
                <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" title="Permanent Day Plan (PDP)">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h.01M16 12h.01M9 16h.01M13 16h.01M21 12v3a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h14a2 2 0 012 2v2" />
                </svg>
                <span title="PDP">{customer.pdp || "N/A"}</span>
              </div>
            </div>
          </td>
        </tr>
      ))}
    </tbody>
  </table>
</div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Create Customer Modal */}
      {showCreateForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => setShowCreateForm(false)} />
          <form onSubmit={handleSubmitCreate} className="relative z-10 bg-white dark:bg-gray-800 rounded-lg shadow-lg w-full max-w-6xl p-6 transition-colors max-h-[90vh] overflow-y-auto" >
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Add New Customer</h3>
            
            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">DB Name *</label>
                <input type="text" name="db_name" value={formData.db_name} onChange={handleInputChange} required className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">DB Category</label>
                <input type="text" name="db_category" value={formData.db_category} onChange={handleInputChange} className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Area</label>
                <input type="text" name="area" value={formData.area} onChange={handleInputChange} className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Distance 2 Side</label>
                <input type="number" name="distance_2_side" value={formData.distance_2_side} onChange={handleInputChange} className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">State</label>
                <input type="text" name="state" value={formData.state} onChange={handleInputChange} className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white" />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Owner Name</label>
                <input type="text" name="owner_name" value={formData.owner_name} onChange={handleInputChange} className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Owner Contact</label>
                <input type="tel" name="owner_contact" value={formData.owner_contact} onChange={handleInputChange} className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Contact</label>
                <input type="tel" name="contact" value={formData.contact} onChange={handleInputChange} className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Owner Aadhar</label>
                <input type="text" name="owner_aadhar" value={formData.owner_aadhar} onChange={handleInputChange} className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white" />
              </div>
              
              {/* Removed Phone No field */}

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">PAN Number</label>
                <input type="text" name="pan_no" value={formData.pan_no} onChange={handleInputChange} className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">GST Number</label>
                <input type="text" name="gst_no" value={formData.gst_no} onChange={handleInputChange} className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Email</label>
                <input type="email" name="g_mail" value={formData.g_mail} onChange={handleInputChange} className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Address</label>
                <input type="text" name="address" value={formData.address} onChange={handleInputChange} className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white" />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">PIN Code</label>
                <input type="text" name="pin" value={formData.pin} onChange={handleInputChange} className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Vehicle</label>
                <input type="text" name="vehicle" value={formData.vehicle} onChange={handleInputChange} className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Sales Officer</label>
                <input type="text" name="so_name" value={formData.so_name} onChange={handleInputChange} className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Sales Officer Contact</label>
                <input type="tel" name="so_contact" value={formData.so_contact} onChange={handleInputChange} className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Payment Terms</label>
                <input type="text" name="payment_terms" value={formData.payment_terms} onChange={handleInputChange} className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white" />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Cash Discount</label>
                <input type="text" name="cd" value={formData.cd} onChange={handleInputChange} className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Cash Discount %</label>
                <input type="number" name="cd_percentage" value={formData.cd_percentage} onChange={handleInputChange} className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">PDP</label>
                <input type="text" name="pdp" value={formData.pdp} onChange={handleInputChange} className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white" />
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowCreateForm(false)}
                className="px-4 py-2 rounded-md border bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-md bg-green-600 hover:bg-green-700 text-white"
              >
                Create Customer
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Customer Modal */}
      {showEditForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => setShowEditForm(false)} />
          <form onSubmit={handleSubmitEdit} className="relative z-10 bg-white dark:bg-gray-800 rounded-lg shadow-lg w-full max-w-6xl p-6 transition-colors max-h-[90vh] overflow-y-auto" >
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Edit Customer</h3>
            
            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">DB Name *</label>
                <input type="text" name="db_name" value={formData.db_name} onChange={handleInputChange} required className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">DB Category</label>
                <input type="text" name="db_category" value={formData.db_category} onChange={handleInputChange} className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Area</label>
                <input type="text" name="area" value={formData.area} onChange={handleInputChange} className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Distance 2 Side</label>
                <input type="number" name="distance_2_side" value={formData.distance_2_side} onChange={handleInputChange} className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">State</label>
                <input type="text" name="state" value={formData.state} onChange={handleInputChange} className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white" />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Owner Name</label>
                <input type="text" name="owner_name" value={formData.owner_name} onChange={handleInputChange} className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Owner Contact</label>
                <input type="tel" name="owner_contact" value={formData.owner_contact} onChange={handleInputChange} className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Contact</label>
                <input type="tel" name="contact" value={formData.contact} onChange={handleInputChange} className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Owner Aadhar</label>
                <input type="text" name="owner_aadhar" value={formData.owner_aadhar} onChange={handleInputChange} className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white" />
              </div>
              
              {/* Removed Phone No field */}

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">PAN Number</label>
                <input type="text" name="pan_no" value={formData.pan_no} onChange={handleInputChange} className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">GST Number</label>
                <input type="text" name="gst_no" value={formData.gst_no} onChange={handleInputChange} className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Email</label>
                <input type="email" name="g_mail" value={formData.g_mail} onChange={handleInputChange} className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Address</label>
                <input type="text" name="address" value={formData.address} onChange={handleInputChange} className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white" />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">PIN Code</label>
                <input type="text" name="pin" value={formData.pin} onChange={handleInputChange} className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Vehicle</label>
                <input type="text" name="vehicle" value={formData.vehicle} onChange={handleInputChange} className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Sales Officer</label>
                <input type="text" name="so_name" value={formData.so_name} onChange={handleInputChange} className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Sales Officer Contact</label>
                <input type="tel" name="so_contact" value={formData.so_contact} onChange={handleInputChange} className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Payment Terms</label>
                <input type="text" name="payment_terms" value={formData.payment_terms} onChange={handleInputChange} className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white" />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Cash Discount</label>
                <input type="text" name="cd" value={formData.cd} onChange={handleInputChange} className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Cash Discount %</label>
                <input type="number" name="cd_percentage" value={formData.cd_percentage} onChange={handleInputChange} className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">PDP</label>
                <input type="text" name="pdp" value={formData.pdp} onChange={handleInputChange} className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white" />
              </div>
            </div> 
            
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => setShowEditForm(false)}
                className="px-4 py-2 rounded-lg bg-gray-200 hover:bg-gray-300 text-gray-700 dark:text-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="ml-3 px-4 py-2 rounded-lg bg-green-600 hover:bg-green-700 text-white"
              >
                Update Customer
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => setShowDeleteModal(false)} />
          <div className="relative z-10 bg-white dark:bg-gray-800 rounded-lg shadow-lg max-w-sm p-6 transition-colors">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Confirm Deletion</h3>
            <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
              Are you sure you want to delete the customer <strong className="font-medium">{currentCustomer?.db_name}</strong>? This action cannot be undone.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                className="px-4 py-2 rounded-lg bg-gray-200 hover:bg-gray-300 text-gray-700 dark:text-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Import Customer Modal (Updated to show progress) */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => setShowImportModal(false)} />
          <form onSubmit={handleImportSubmit} className="relative z-10 bg-white dark:bg-gray-800 rounded-lg shadow-lg max-w-md p-6 transition-colors" >
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Bulk Import Customers</h3>
            <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
              Upload a CSV file to import or update customers. Processing is done record by record.
            </p>
            
            <div className="mt-4">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Choose CSV File</label>
              <input 
                type="file" 
                accept=".csv"
                onChange={handleFileChange} 
                className="mt-1 block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                disabled={importing}
              />
            </div>

            {/* NEW: Import Progress Display */}
            {importing && importProgress.total > 0 && (
              <div className="mt-4 p-4 bg-blue-50 dark:bg-gray-700 rounded-lg border border-blue-200 dark:border-gray-600">
                <div className="flex justify-between items-center text-sm font-medium text-blue-800 dark:text-blue-300">
                  <span>
                    Processing: <strong className="font-bold">{importProgress.currentCustomerName}</strong>
                  </span>
                  <span>{importProgress.current} / {importProgress.total}</span>
                </div>
                <div className="w-full bg-blue-200 rounded-full h-2.5 dark:bg-gray-600 mt-2">
                  <div 
                    className="bg-blue-600 h-2.5 rounded-full transition-all duration-500 ease-out" 
                    style={{ width: `${(importProgress.current / importProgress.total) * 100}%` }}
                  ></div>
                </div>
                <div className="mt-2 text-xs text-gray-600 dark:text-gray-400 flex justify-between">
                  <span>Successful: <strong className="text-green-600 font-semibold">{importProgress.successful}</strong></span>
                  <span>Failed: <strong className="text-red-600 font-semibold">{importProgress.failed}</strong></span>
                </div>
              </div>
            )}
            {/* END NEW: Import Progress Display */}

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setShowImportModal(false);
                  setImportFile(null);
                  setImportProgress({ total: 0, current: 0, successful: 0, failed: 0, currentCustomerName: "" });
                }}
                className="px-4 py-2 rounded-md border bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-100"
                disabled={importing}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-md bg-indigo-600 hover:bg-indigo-700 text-white flex items-center gap-2"
                disabled={importing || !importFile}
              >
                {importing ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Importing...
                  </>
                ) : (
                  <>
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM9.707 7.293a1 1 0 010-1.414l3-3a1 1 0 011.414 1.414L11.414 7H15a1 1 0 110 2h-3.586l2.293 2.293a1 1 0 01-1.414 1.414l-3-3a1 1 0 010-1.414z" clipRule="evenodd" />
                    </svg>
                    Start Import
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}