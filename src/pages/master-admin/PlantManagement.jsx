// src/pages/master-admin/PlantManagement.jsx
import React, { useEffect, useState } from "react";
import MasterAdminSidebar from "../../components/MasterAdminSidebar";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../components/Toast";
import { authFetch } from "../../lib/auth";

/**
 * Plant Management Page for Master Admin
 * Handles CRUD operations for plants using the API endpoints:
 * - GET /api/pallets/ - Get all plants
 * - POST /api/pallets/ - Create a new plant
 * - PUT /api/pallets/{id} - Update a plant
 * - DELETE /api/pallets/{id} - Delete a plant
 */

export default function PlantManagement() {
  const { token } = useAuth();
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [plants, setPlants] = useState([]);
  const [filteredPlants, setFilteredPlants] = useState([]);

  // Form states
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showEditForm, setShowEditForm] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  // Plant data for forms
  const [currentPlant, setCurrentPlant] = useState(null);
  const [formData, setFormData] = useState({
    pallet_name: ""
  });

  // Search and filter
  const [searchTerm, setSearchTerm] = useState("");

  // Load plants
  useEffect(() => {
    loadPlants();
  }, []);

  // Filter plants based on search term
  useEffect(() => {
    if (!searchTerm) {
      setFilteredPlants(plants);
    } else {
      const term = searchTerm.toLowerCase();
      const filtered = plants.filter(plant =>
        plant.pallet_name.toLowerCase().includes(term)
      );
      setFilteredPlants(filtered);
    }
  }, [searchTerm, plants]);

  const loadPlants = async () => {
    try {
      setLoading(true);
      const data = await authFetch("/pallets/", { method: "GET" });
      setPlants(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Error loading plants:", err);
      toast(err.message || "Failed to load plants", "error");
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
    if (!formData.pallet_name.trim()) {
      toast("Plant name is required", "error");
      return;
    }
    
    try {
      const newPlant = await authFetch("/pallets/", {
        method: "POST",
        body: JSON.stringify({ pallet_name: formData.pallet_name })
      });
      
      setPlants(prev => [newPlant, ...prev]);
      toast("Plant created successfully", "success");
      setShowCreateForm(false);
      resetForm();
    } catch (err) {
      console.error("Error creating plant:", err);
      toast(err.message || "Failed to create plant", "error");
    }
  };

  const handleEditClick = (plant) => {
    setCurrentPlant(plant);
    setFormData({
      pallet_name: plant.pallet_name || ""
    });
    setShowEditForm(true);
  };

  const handleSubmitEdit = async (e) => {
    e.preventDefault();
    if (!formData.pallet_name.trim()) {
      toast("Plant name is required", "error");
      return;
    }
    
    try {
      const updatedPlant = await authFetch(`/pallets/${currentPlant.id}`, {
        method: "PUT",
        body: JSON.stringify({ pallet_name: formData.pallet_name })
      });
      
      setPlants(prev => 
        prev.map(plant => 
          plant.id === currentPlant.id ? updatedPlant : plant
        )
      );
      
      toast("Plant updated successfully", "success");
      setShowEditForm(false);
      resetForm();
    } catch (err) {
      console.error("Error updating plant:", err);
      toast(err.message || "Failed to update plant", "error");
    }
  };

  const handleDeleteClick = (plant) => {
    setCurrentPlant(plant);
    setShowDeleteModal(true);
  };

  const handleConfirmDelete = async () => {
    try {
      await authFetch(`/pallets/${currentPlant.id}`, {
        method: "DELETE"
      });
      
      setPlants(prev => prev.filter(plant => plant.id !== currentPlant.id));
      toast("Plant deleted successfully", "success");
      setShowDeleteModal(false);
      setCurrentPlant(null);
    } catch (err) {
      console.error("Error deleting plant:", err);
      toast(err.message || "Failed to delete plant", "error");
    }
  };

  const resetForm = () => {
    setFormData({
      pallet_name: ""
    });
    setCurrentPlant(null);
  };

  const formatDate = (dateString) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    return date.toLocaleDateString() + " " + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="min-h-screen flex bg-gray-50 dark:bg-gray-900 transition-colors">
      <MasterAdminSidebar />

      <div className="flex-1 p-6 md:p-8">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">Plant Management</h2>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">Manage plant information and details</p>
          </div>

          <div className="flex items-center gap-3">
            <input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search plants..."
              className="w-64 px-4 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 focus:ring-2 focus:ring-blue-500 focus:outline-none transition-colors"
            />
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
              Add Plant
            </button>
          </div>
        </div>

        {/* Plant Table */}
        <div className="mt-6 bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
          {loading ? (
            <div className="p-8 text-center">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500"></div>
              <p className="mt-2 text-gray-600 dark:text-gray-400">Loading plants...</p>
            </div>
          ) : (
            <>
              {filteredPlants.length === 0 ? (
                <div className="p-8 text-center">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 mx-auto text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                  </svg>
                  <h3 className="mt-4 text-lg font-medium text-gray-900 dark:text-gray-100">No plants found</h3>
                  <p className="mt-1 text-gray-500 dark:text-gray-400">
                    {searchTerm ? "No plants match your search." : "Get started by adding a new plant."}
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
                      Add Plant
                    </button>
                  </div>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                    <thead className="bg-gray-50 dark:bg-gray-700">
                      <tr>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Plant Name</th>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Created</th>
                        <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                      {filteredPlants.map((plant) => (
                        <tr key={plant.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="text-sm font-medium text-gray-900 dark:text-gray-100">{plant.pallet_name}</div>
                            <div className="text-sm text-gray-500 dark:text-gray-400">ID: {plant.id}</div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                            {formatDate(plant.created_at)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                            <button
                              onClick={() => handleEditClick(plant)}
                              className="text-indigo-600 dark:text-indigo-400 hover:text-indigo-900 dark:hover:text-indigo-300 mr-3"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => handleDeleteClick(plant)}
                              className="text-red-600 dark:text-red-400 hover:text-red-900 dark:hover:text-red-300"
                            >
                              Delete
                            </button>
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

        {/* Create Plant Modal */}
        {showCreateForm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
            <div className="absolute inset-0 bg-black/40" onClick={() => setShowCreateForm(false)} />
            <form
              onSubmit={handleSubmitCreate}
              className="relative z-10 bg-white dark:bg-gray-800 rounded-lg shadow-lg w-full max-w-md p-6 transition-colors"
            >
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Add New Plant</h3>

              <div className="mt-4 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Plant Name *</label>
                  <input
                    type="text"
                    name="pallet_name"
                    value={formData.pallet_name}
                    onChange={handleInputChange}
                    required
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
                  />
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
                  Create Plant
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Edit Plant Modal */}
        {showEditForm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
            <div className="absolute inset-0 bg-black/40" onClick={() => setShowEditForm(false)} />
            <form
              onSubmit={handleSubmitEdit}
              className="relative z-10 bg-white dark:bg-gray-800 rounded-lg shadow-lg w-full max-w-md p-6 transition-colors"
            >
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Edit Plant</h3>

              <div className="mt-4 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Plant Name *</label>
                  <input
                    type="text"
                    name="pallet_name"
                    value={formData.pallet_name}
                    onChange={handleInputChange}
                    required
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>
              </div>

              <div className="mt-6 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowEditForm(false)}
                  className="px-4 py-2 rounded-md border bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-md bg-blue-600 hover:bg-blue-700 text-white"
                >
                  Update Plant
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Delete Confirmation Modal */}
        {showDeleteModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
            <div className="absolute inset-0 bg-black/40" onClick={() => setShowDeleteModal(false)} />
            <div className="relative bg-white dark:bg-gray-800 rounded-lg shadow-lg w-full max-w-sm p-6 z-10 transition-colors">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Delete Plant</h3>
              <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                Are you sure you want to delete <span className="font-medium">{currentPlant?.pallet_name}</span>? This action cannot be undone.
              </p>

              <div className="mt-6 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowDeleteModal(false)}
                  className="px-4 py-2 rounded-md border bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-100"
                >
                  Cancel
                </button>
                <button
                  onClick={handleConfirmDelete}
                  className="px-4 py-2 rounded-md bg-red-600 hover:bg-red-700 text-white"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}