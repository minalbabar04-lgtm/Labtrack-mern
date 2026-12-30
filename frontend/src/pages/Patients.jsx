
import { useEffect, useState } from "react";

import {
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  RefreshCw,
  Eye,
  User,
  Mail,
  Phone,
  MapPin,
  Calendar,
  Users,
  ArrowLeft,
  UserRound,
} from "lucide-react";

import {
  patientAPI,
  getData,
  getErrorMessage,
} from "../services/api";

const emptyForm = {
  name: "",
  email: "",
  phone: "",
  age: "",
  gender: "Male",
  address: "",
};

export default function Patients() {
  const [patients, setPatients] = useState([]);
  const [form, setForm] = useState(emptyForm);

  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);

  // Selected patient opens the full-page details screen.
  const [selectedPatient, setSelectedPatient] = useState(null);

  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Load patients
  const loadPatients = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await patientAPI.getAll();
      const data = getData(response);

      setPatients(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPatients();
  }, []);

  // Open Add Patient form
  const openAddForm = () => {
    setForm({ ...emptyForm });
    setEditingId(null);
    setSelectedPatient(null);

    setError("");
    setSuccess("");
    setShowForm(true);
  };

  // Open Edit Patient form
  const openEditForm = (patient) => {
    setForm({
      name: patient.name || "",
      email: patient.email || "",
      phone: patient.phone || "",
      age: patient.age ?? "",
      gender: patient.gender || "Male",
      address: patient.address || "",
    });

    setEditingId(patient._id);
    setSelectedPatient(null);

    setError("");
    setSuccess("");
    setShowForm(true);
  };

  // Close Add/Edit form
  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
    setForm({ ...emptyForm });
    setError("");
  };

  // Open full-page patient details
  const handleView = (patient) => {
    setSelectedPatient(patient);
    setShowForm(false);
    setError("");
    setSuccess("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Return to patient records
  const backToPatients = () => {
    setSelectedPatient(null);
    setError("");
  };

  // Handle input changes
  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // Create or Update Patient
  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const payload = {
        ...form,
        age: Number(form.age),
      };

      if (editingId) {
        await patientAPI.update(editingId, payload);
        setSuccess("Patient updated successfully.");
      } else {
        await patientAPI.create(payload);
        setSuccess("Patient created successfully.");
      }

      setShowForm(false);
      setEditingId(null);
      setForm({ ...emptyForm });

      await loadPatients();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  // Delete Patient
  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this patient?"
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      await patientAPI.delete(id);

      setSuccess("Patient deleted successfully.");

      await loadPatients();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  // Search Patients
  const filteredPatients = patients.filter((patient) => {
    const searchText = search.toLowerCase();

    return (
      patient.name?.toLowerCase().includes(searchText) ||
      patient.email?.toLowerCase().includes(searchText) ||
      patient.phone?.includes(search)
    );
  });

  // ==========================================
  // FULL-PAGE PATIENT DETAILS SCREEN
  // ==========================================
  if (selectedPatient && !showForm) {
    return (
      <div className="page-container patient-details-page">

        {/* Details Page Header */}
        <div className="patient-details-topbar">
          <button
            type="button"
            className="secondary-button patient-back-button"
            onClick={backToPatients}
          >
            <ArrowLeft size={18} />
            Back to Patients
          </button>

          <span className="patient-details-breadcrumb">
            Management / Patients / Patient Details
          </span>
        </div>

        {/* Patient Details Heading */}
        <div className="patient-details-heading">
          <div>
            <div className="patient-details-heading-icon">
              <Eye size={22} />
            </div>

            <h1>Patient Details</h1>

            <p>
              View complete patient registration information.
            </p>
          </div>

          <button
            type="button"
            className="primary-button"
            onClick={() => openEditForm(selectedPatient)}
          >
            <Pencil size={17} />
            Edit Patient
          </button>
        </div>

        {/* Patient Profile Card */}
        <section className="content-card patient-details-profile-card">

          <div className="patient-details-profile">

            <div className="patient-details-large-avatar">
              {selectedPatient.name
                ?.charAt(0)
                ?.toUpperCase() || "P"}
            </div>

            <div className="patient-details-profile-info">
              <span className="patient-details-label">
                PATIENT PROFILE
              </span>

              <h2>{selectedPatient.name || "Unnamed Patient"}</h2>

              <p>
                <UserRound size={15} />
                Registered Patient
              </p>
            </div>

            <div className="patient-profile-status">
              <span className="patient-status-dot"></span>
              Patient Record
            </div>

          </div>
        </section>

        {/* Personal Information */}
        <section className="content-card patient-information-card">

          <div className="patient-information-heading">
            <div className="patient-information-heading-icon">
              <User size={20} />
            </div>

            <div>
              <h2>Personal Information</h2>
              <p>Patient's basic personal details</p>
            </div>
          </div>

          <div className="patient-information-grid">

            <div className="patient-information-item">
              <div className="patient-information-icon">
                <User size={19} />
              </div>

              <div>
                <span>Full Name</span>
                <strong>{selectedPatient.name || "-"}</strong>
              </div>
            </div>

            <div className="patient-information-item">
              <div className="patient-information-icon">
                <Mail size={19} />
              </div>

              <div>
                <span>Email Address</span>
                <strong>{selectedPatient.email || "-"}</strong>
              </div>
            </div>

            <div className="patient-information-item">
              <div className="patient-information-icon">
                <Phone size={19} />
              </div>

              <div>
                <span>Phone Number</span>
                <strong>{selectedPatient.phone || "-"}</strong>
              </div>
            </div>

            <div className="patient-information-item">
              <div className="patient-information-icon">
                <Calendar size={19} />
              </div>

              <div>
                <span>Age</span>
                <strong>
                  {selectedPatient.age !== undefined &&
                  selectedPatient.age !== null &&
                  selectedPatient.age !== ""
                    ? `${selectedPatient.age} Years`
                    : "-"}
                </strong>
              </div>
            </div>

            <div className="patient-information-item">
              <div className="patient-information-icon">
                <Users size={19} />
              </div>

              <div>
                <span>Gender</span>
                <strong>{selectedPatient.gender || "-"}</strong>
              </div>
            </div>

            <div className="patient-information-item patient-address-item">
              <div className="patient-information-icon">
                <MapPin size={19} />
              </div>

              <div>
                <span>Address</span>
                <strong>{selectedPatient.address || "Address not provided"}</strong>
              </div>
            </div>

          </div>
        </section>

        {/* Details Page Actions */}
        <div className="patient-details-bottom-actions">
          <button
            type="button"
            className="secondary-button"
            onClick={backToPatients}
          >
            <ArrowLeft size={17} />
            Back to Patients
          </button>

          <button
            type="button"
            className="primary-button"
            onClick={() => openEditForm(selectedPatient)}
          >
            <Pencil size={17} />
            Edit Patient Information
          </button>
        </div>

      </div>
    );
  }

  // ==========================================
  // PATIENT LIST AND ADD / EDIT FORM
  // ==========================================
  return (
    <div className="page-container">

      {/* Page Header */}
      <div className="page-header">
        <div>
          <p className="breadcrumb">
            Management / Patients
          </p>

          <h1>Patients</h1>

          <p className="page-subtitle">
            Manage patient registration and information.
          </p>
        </div>

        {!showForm && (
          <button
            className="primary-button"
            onClick={openAddForm}
          >
            <Plus size={18} />
            Add Patient
          </button>
        )}
      </div>

      {/* Success and Error Messages */}
      {error && (
        <div className="alert-error">
          {error}
        </div>
      )}

      {success && (
        <div className="alert-success">
          {success}
        </div>
      )}

      {/* Add / Edit Patient Form */}
      {showForm && (
        <section className="content-card form-card">

          <div className="section-header">
            <div>
              <h2>
                {editingId ? "Edit Patient" : "Add New Patient"}
              </h2>

              <p>
                {editingId
                  ? "Update patient information."
                  : "Enter the patient details below."}
              </p>
            </div>

            <button
              className="icon-button"
              onClick={closeForm}
              type="button"
              aria-label="Close form"
              title="Close"
            >
              <X size={19} />
            </button>
          </div>

          <form onSubmit={handleSubmit}>

            <div className="form-grid">

              <div className="form-group">
                <label>Full Name *</label>

                <input
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Enter patient name"
                  maxLength={150}
                  required
                />
              </div>

              <div className="form-group">
                <label>Email *</label>

                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="patient@example.com"
                  required
                />
              </div>

              <div className="form-group">
                <label>Phone *</label>

                <input
                  name="phone"
                  value={form.phone}
                  onChange={handleChange}
                  placeholder="10 digit mobile number"
                  pattern="[0-9]{10}"
                  maxLength={10}
                  required
                />
              </div>

              <div className="form-group">
                <label>Age *</label>

                <input
                  type="number"
                  name="age"
                  value={form.age}
                  onChange={handleChange}
                  min="1"
                  max="120"
                  placeholder="Enter age"
                  required
                />
              </div>

              <div className="form-group">
                <label>Gender *</label>

                <select
                  name="gender"
                  value={form.gender}
                  onChange={handleChange}
                  required
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div className="form-group">
                <label>Address</label>

                <input
                  name="address"
                  value={form.address}
                  onChange={handleChange}
                  placeholder="Enter address"
                />
              </div>

            </div>

            {/* Form Actions */}
            <div className="form-actions">

              <button
                type="button"
                className="secondary-button"
                onClick={closeForm}
                disabled={saving}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="primary-button"
                disabled={saving}
              >
                {saving
                  ? "Saving..."
                  : editingId
                  ? "Update Patient"
                  : "Save Patient"}
              </button>

            </div>
          </form>
        </section>
      )}

      {/* Patient Records - Hidden when Add/Edit form is open */}
      {!showForm && (
        <section className="content-card">

          <div className="section-header">
            <div>
              <h2>Patient Records</h2>

              <p>
                {patients.length} registered patients
              </p>
            </div>

            <button
              className="secondary-button"
              onClick={loadPatients}
              title="Refresh patients"
              disabled={loading}
            >
              <RefreshCw
                size={16}
                className={loading ? "animate-spin" : ""}
              />

              Refresh
            </button>
          </div>

          {/* Search */}
          <div className="search-box">
            <Search size={18} />

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by patient name, email or phone..."
            />
          </div>

          {/* Loading */}
          {loading ? (
            <div className="loading-state">
              Loading patients...
            </div>
          ) : filteredPatients.length === 0 ? (
            <div className="empty-state">
              No patients found.
            </div>
          ) : (

            <div className="table-wrapper">
              <table>

                <thead>
                  <tr>
                    <th>Patient</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>Age</th>
                    <th>Gender</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredPatients.map((patient) => (
                    <tr key={patient._id}>

                      <td>
                        <div className="table-person">

                          <div className="table-avatar">
                            {patient.name
                              ?.charAt(0)
                              ?.toUpperCase()}
                          </div>

                          <strong>
                            {patient.name}
                          </strong>

                        </div>
                      </td>

                      <td>{patient.email}</td>
                      <td>{patient.phone}</td>
                      <td>{patient.age}</td>
                      <td>{patient.gender}</td>

                      <td>
                        <div className="action-buttons">

                          {/* View Button */}
                          <button
                            className="action-button view"
                            onClick={() => handleView(patient)}
                            title="View patient details"
                            type="button"
                          >
                            <Eye size={16} />
                          </button>

                          {/* Edit Button */}
                          <button
                            className="action-button edit"
                            onClick={() => openEditForm(patient)}
                            title="Edit patient"
                            type="button"
                          >
                            <Pencil size={16} />
                          </button>

                          {/* Delete Button */}
                          <button
                            className="action-button delete"
                            onClick={() => handleDelete(patient._id)}
                            title="Delete patient"
                            type="button"
                          >
                            <Trash2 size={16} />
                          </button>

                        </div>
                      </td>

                    </tr>
                  ))}
                </tbody>

              </table>
            </div>
          )}

        </section>
      )}

    </div>
  );
}
