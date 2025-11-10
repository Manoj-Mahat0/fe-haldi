// src/pages/admin/Customers.jsx
import React, { useEffect, useMemo, useState } from "react";
import AdminSidebar from "../../components/AdminSidebar";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../components/Toast";
import { API_HOST } from '../../lib/config.js';

const API_BASE = "/api";

function CustomerCard({ customer, onEdit, onDelete }) {
  return (
    <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm flex flex-col gap-2 transition-colors">
      <div className="flex justify-between items-start">
        <div>
          <div className="font-semibold text-gray-900 dark:text-gray-100">{customer.db_name}</div>
          <div className="text-sm text-gray-500 dark:text-gray-400">{customer.g_mail}</div>
        </div>
      </div>
      
      <div className="flex flex-wrap gap-2 mt-2">
        <button
          onClick={() => onEdit(customer)}
          className="px-3 py-1 text-xs rounded bg-indigo-50 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-800/60"
        >
          Edit
        </button>
        
        <button
          onClick={() => onDelete(customer)}
          className="px-3 py-1 text-xs rounded bg-red-50 dark:bg-red-900/40 text-red-600 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-800/60"
        >
          Delete
        </button>
      </div>
    </div>
  );
}

export default function AdminCustomers() {
  const { token } = useAuth();
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [customers, setCustomers] = useState([]);
  const [query, setQuery] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState({
    db_name: "",
    phone_no: "",
    adhar_no: "",
    pan_no: "",
    gst_no: "",
    g_mail: ""
  });

  const [editTarget, setEditTarget] = useState(null);
  const [editForm, setEditForm] = useState({
    db_name: "",
    phone_no: "",
    adhar_no: "",
    pan_no: "",
    gst_no: "",
    g_mail: ""
  });

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Central API request that adds Authorization header from token
  async function apiRequest(url, options = {}) {
    const headers = {
      "Content-Type": "application/json",
      ...options.headers,
    };
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }
    const response = await fetch(`${API_HOST}${API_BASE}${url}`, {
      ...options,
      headers,
    });
    if (!response.ok) {
      const err = new Error(`HTTP ${response.status}`);
      err.status = response.status;
      try {
        err.body = await response.json();
      } catch (e) {
        err.body = await response.text();
      }
      throw err;
    }
    return response.json();
  }

  // Load customers
  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const data = await apiRequest("/customers/");
        if (mounted) setCustomers(data);
      } catch (err) {
        console.error("Failed to load customers", err);
        toast(err.body?.detail || err.message || "Failed to load customers", "error");
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => (mounted = false);
  }, [token]);

  // Filter customers
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return !q
      ? customers
      : customers.filter((c) =>
          (c.db_name || "").toLowerCase().includes(q) ||
          (c.g_mail || "").toLowerCase().includes(q) ||
          (c.phone_no || "").includes(q)
        );
  }, [customers, query]);

  // Create customer
  async function handleCreate(e) {
    e.preventDefault();
    if (!createForm.db_name.trim()) {
      toast("Please provide a customer name", "error");
      return;
    }
    try {
      const payload = {
        db_name: createForm.db_name.trim(),
        phone_no: createForm.phone_no.trim() || null,
        adhar_no: createForm.adhar_no.trim() || null,
        pan_no: createForm.pan_no.trim() || null,
        gst_no: createForm.gst_no.trim() || null,
        g_mail: createForm.g_mail.trim() || null
      };
      
      const newCustomer = await apiRequest("/customers/", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      
      setCustomers([...customers, newCustomer]);
      setCreateForm({
        db_name: "",
        phone_no: "",
        adhar_no: "",
        pan_no: "",
        gst_no: "",
        g_mail: ""
      });
      setShowCreate(false);
      toast("Customer created successfully", "success");
    } catch (err) {
      console.error("Create customer error", err);
      toast(err.body?.detail || err.message || "Failed to create customer", "error");
    }
  }

  // Update customer
  async function handleUpdate(e) {
    e.preventDefault();
    if (!editForm.db_name.trim()) {
      toast("Please provide a customer name", "error");
      return;
    }
    try {
      const payload = {
        db_name: editForm.db_name.trim(),
        phone_no: editForm.phone_no.trim() || null,
        adhar_no: editForm.adhar_no.trim() || null,
        pan_no: editForm.pan_no.trim() || null,
        gst_no: editForm.gst_no.trim() || null,
        g_mail: editForm.g_mail.trim() || null
      };
      
      const updatedCustomer = await apiRequest(`/customers/${editTarget.id}`, {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      
      setCustomers(customers.map(c => c.id === editTarget.id ? updatedCustomer : c));
      setEditTarget(null);
      toast("Customer updated successfully", "success");
    } catch (err) {
      console.error("Update customer error", err);
      toast(err.body?.detail || err.message || "Failed to update customer", "error");
    }
  }

  // Delete customer
  async function handleDelete() {
    if (!deleteTarget || deleting) return;
    try {
      setDeleting(true);
      await apiRequest(`/customers/${deleteTarget.id}`, {
        method: "DELETE",
      });
      setCustomers(customers.filter((c) => c.id !== deleteTarget.id));
      setDeleteTarget(null);
      toast("Customer deleted successfully", "success");
    } catch (err) {
      console.error("Delete customer error", err);
      toast(err.body?.detail || err.message || "Failed to delete customer", "error");
    } finally {
      setDeleting(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex bg-gray-50 dark:bg-gray-900">
        <AdminSidebar />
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
      <AdminSidebar />
      
      <main className="flex-1 p-6">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Customers</h1>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                Manage customer information
              </p>
            </div>
            
            <div className="flex gap-3">
              <input
                type="text"
                placeholder="Search customers..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
              />
              <button
                onClick={() => setShowCreate(true)}
                className="px-4 py-2 rounded-lg bg-green-600 hover:bg-green-700 text-white"
              >
                + Add Customer
              </button>
            </div>
          </div>
          
          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.length === 0 ? (
              <div className="col-span-full text-center py-12">
                <p className="text-gray-500 dark:text-gray-400">
                  {query ? "No customers match your search" : "No customers found"}
                </p>
              </div>
            ) : (
              filtered.map((customer) => (
                <CustomerCard
                  key={customer.id}
                  customer={customer}
                  onEdit={(c) => {
                    setEditTarget(c);
                    setEditForm({
                      db_name: c.db_name || "",
                      phone_no: c.phone_no || "",
                      adhar_no: c.adhar_no || "",
                      pan_no: c.pan_no || "",
                      gst_no: c.gst_no || "",
                      g_mail: c.g_mail || ""
                    });
                  }}
                  onDelete={setDeleteTarget}
                />
              ))
            )}
          </div>
        </div>
      </main>
      
      {/* Create Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => setShowCreate(false)} />
          <form
            onSubmit={handleCreate}
            className="relative bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-md p-6"
          >
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">Add New Customer</h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Customer Name *
                </label>
                <input
                  type="text"
                  required
                  value={createForm.db_name}
                  onChange={(e) => setCreateForm({...createForm, db_name: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Phone Number
                </label>
                <input
                  type="text"
                  value={createForm.phone_no}
                  onChange={(e) => setCreateForm({...createForm, phone_no: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Aadhar Number
                </label>
                <input
                  type="text"
                  value={createForm.adhar_no}
                  onChange={(e) => setCreateForm({...createForm, adhar_no: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  PAN Number
                </label>
                <input
                  type="text"
                  value={createForm.pan_no}
                  onChange={(e) => setCreateForm({...createForm, pan_no: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  GST Number
                </label>
                <input
                  type="text"
                  value={createForm.gst_no}
                  onChange={(e) => setCreateForm({...createForm, gst_no: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Email
                </label>
                <input
                  type="email"
                  value={createForm.g_mail}
                  onChange={(e) => setCreateForm({...createForm, g_mail: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
              </div>
            </div>
            
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-green-600 hover:bg-green-700 text-white"
              >
                Create Customer
              </button>
            </div>
          </form>
        </div>
      )}
      
      {/* Edit Modal */}
      {editTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => setEditTarget(null)} />
          <form
            onSubmit={handleUpdate}
            className="relative bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-md p-6"
          >
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">Edit Customer</h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Customer Name *
                </label>
                <input
                  type="text"
                  required
                  value={editForm.db_name}
                  onChange={(e) => setEditForm({...editForm, db_name: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Phone Number
                </label>
                <input
                  type="text"
                  value={editForm.phone_no}
                  onChange={(e) => setEditForm({...editForm, phone_no: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Aadhar Number
                </label>
                <input
                  type="text"
                  value={editForm.adhar_no}
                  onChange={(e) => setEditForm({...editForm, adhar_no: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  PAN Number
                </label>
                <input
                  type="text"
                  value={editForm.pan_no}
                  onChange={(e) => setEditForm({...editForm, pan_no: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  GST Number
                </label>
                <input
                  type="text"
                  value={editForm.gst_no}
                  onChange={(e) => setEditForm({...editForm, gst_no: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Email
                </label>
                <input
                  type="email"
                  value={editForm.g_mail}
                  onChange={(e) => setEditForm({...editForm, g_mail: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
              </div>
            </div>
            
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white"
              >
                Update Customer
              </button>
            </div>
          </form>
        </div>
      )}
      
      {/* Delete Confirmation */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => setDeleteTarget(null)} />
          <div className="relative bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-md p-6">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Confirm Delete</h2>
            <p className="text-gray-600 dark:text-gray-400 mb-6">
              Are you sure you want to delete customer "{deleteTarget.db_name}"? This action cannot be undone.
            </p>
            
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white disabled:opacity-50"
              >
                {deleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}