
import { useEffect, useState } from "react";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  RefreshCw,
  Eye,
  ArrowLeft,
  User,
  Calendar,
  IndianRupee,
  FileText,
  Activity,
  Phone,
  Mail,
} from "lucide-react";

import {
  patientAPI,
  testAPI,
  getData,
  getErrorMessage,
} from "../services/api";

const emptyForm = {
  patient: "",
  testName: "",
  testDate: new Date().toISOString().slice(0, 10),
  status: "Pending",
  price: "",
  remarks: "",
};

export default function Tests() {
  const [tests, setTests] = useState([]);
  const [patients, setPatients] = useState([]);
  const [form, setForm] = useState(emptyForm);

  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [selectedTest, setSelectedTest] = useState(null);
  const [showDetails, setShowDetails] = useState(false);

  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadData = async () => {
    try {
      setLoading(true);
      setError("");

      const [testResponse, patientResponse] = await Promise.all([
        testAPI.getAll(),
        patientAPI.getAll(),
      ]);

      const testData = getData(testResponse);
      const patientData = getData(patientResponse);

      setTests(Array.isArray(testData) ? testData : []);
      setPatients(Array.isArray(patientData) ? patientData : []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openAddForm = () => {
    setForm({
      ...emptyForm,
      testDate: new Date().toISOString().slice(0, 10),
    });

    setEditingId(null);
    setSelectedTest(null);
    setShowDetails(false);
    setError("");
    setSuccess("");
    setShowForm(true);
  };

  const openEditForm = (test) => {
    const patientId =
      typeof test.patient === "object"
        ? test.patient?._id
        : test.patient;

    setForm({
      patient: patientId || "",
      testName: test.testName || "",
      testDate: test.testDate
        ? new Date(test.testDate).toISOString().slice(0, 10)
        : "",
      status: test.status || "Pending",
      price: test.price ?? "",
      remarks: test.remarks || "",
    });

    setEditingId(test._id);
    setSelectedTest(null);
    setShowDetails(false);
    setError("");
    setSuccess("");
    setShowForm(true);
  };

  const openViewPage = (test) => {
    setSelectedTest(test);
    setShowForm(false);
    setShowDetails(true);
    setError("");
    setSuccess("");
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
    setError("");
  };

  const closeDetails = () => {
    setShowDetails(false);
    setSelectedTest(null);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      if (!form.patient) {
        setError("Please select a patient.");
        return;
      }

      const payload = {
        ...form,
        price: Number(form.price),
      };

      if (editingId) {
        await testAPI.update(editingId, payload);
        setSuccess("Laboratory test updated successfully.");
      } else {
        await testAPI.create(payload);
        setSuccess("Laboratory test created successfully.");
      }

      setShowForm(false);
      setEditingId(null);
      setForm(emptyForm);

      await loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this test?"
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      await testAPI.delete(id);
      setSuccess("Test deleted successfully.");

      if (selectedTest?._id === id) {
        closeDetails();
      }

      await loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const getPatientName = (patient) => {
    if (patient && typeof patient === "object") {
      return patient.name || "Unknown Patient";
    }

    const found = patients.find((p) => p._id === patient);
    return found?.name || "Unknown Patient";
  };

  const getPatientDetails = (patient) => {
    if (patient && typeof patient === "object") {
      return patient;
    }

    return patients.find((p) => p._id === patient) || {};
  };

  const formatDate = (date) => {
    if (!date) return "-";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return "-";

    return parsedDate.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  };

  const filteredTests = tests.filter((test) => {
    const searchText = search.toLowerCase();

    return (
      test.testName?.toLowerCase().includes(searchText) ||
      getPatientName(test.patient).toLowerCase().includes(searchText) ||
      test.status?.toLowerCase().includes(searchText)
    );
  });

  // Separate full-page test details
  if (showDetails && selectedTest) {
    const patient = getPatientDetails(selectedTest.patient);

    return (
      <div className="page-container">
        <div className="page-header">
          <div>
            <p className="breadcrumb">
              Management / Laboratory Tests / Test Details
            </p>
            <h1>Test Details</h1>
            <p className="page-subtitle">
              View complete laboratory test information.
            </p>
          </div>

          <button
            className="secondary-button"
            onClick={closeDetails}
          >
            <ArrowLeft size={18} />
            Back to Tests
          </button>
        </div>

        {error && <div className="alert-error">{error}</div>}
        {success && <div className="alert-success">{success}</div>}

        <section className="content-card">
          <div className="section-header">
            <div>
              <h2>Laboratory Test Information</h2>
              <p>Complete details of the selected test.</p>
            </div>

            <span
              className={`status-badge ${String(
                selectedTest.status || "Pending"
              )
                .toLowerCase()
                .replace(/\s+/g, "-")}`}
            >
              {selectedTest.status || "Pending"}
            </span>
          </div>

          <div className="test-details-grid">
            <div className="test-detail-card">
              <div className="test-detail-icon">
                <FileText size={22} />
              </div>
              <div>
                <span>Test Name</span>
                <h3>{selectedTest.testName || "-"}</h3>
              </div>
            </div>

            <div className="test-detail-card">
              <div className="test-detail-icon">
                <Calendar size={22} />
              </div>
              <div>
                <span>Test Date</span>
                <h3>{formatDate(selectedTest.testDate)}</h3>
              </div>
            </div>

            <div className="test-detail-card">
              <div className="test-detail-icon">
                <IndianRupee size={22} />
              </div>
              <div>
                <span>Test Price</span>
                <h3>
                  ₹{Number(selectedTest.price || 0).toFixed(2)}
                </h3>
              </div>
            </div>

            <div className="test-detail-card">
              <div className="test-detail-icon">
                <Activity size={22} />
              </div>
              <div>
                <span>Test Status</span>
                <h3>{selectedTest.status || "Pending"}</h3>
              </div>
            </div>
          </div>
        </section>

        <section className="content-card">
          <div className="section-header">
            <div>
              <h2>Patient Information</h2>
              <p>Patient associated with this laboratory test.</p>
            </div>
            <User size={22} />
          </div>

          <div className="test-patient-grid">
            <div className="detail-field">
              <span>Patient Name</span>
              <strong>{patient.name || getPatientName(selectedTest.patient)}</strong>
            </div>

            <div className="detail-field">
              <span>Phone Number</span>
              <strong>{patient.phone || "-"}</strong>
            </div>

            <div className="detail-field">
              <span>Email Address</span>
              <strong>{patient.email || "-"}</strong>
            </div>

            <div className="detail-field">
              <span>Age</span>
              <strong>
                {patient.age !== undefined && patient.age !== null
                  ? `${patient.age} years`
                  : "-"}
              </strong>
            </div>

            <div className="detail-field">
              <span>Gender</span>
              <strong>{patient.gender || "-"}</strong>
            </div>

            <div className="detail-field">
              <span>Patient Address</span>
              <strong>{patient.address || "-"}</strong>
            </div>
          </div>
        </section>

        <section className="content-card">
          <div className="section-header">
            <div>
              <h2>Additional Information</h2>
              <p>Remarks and notes for this test.</p>
            </div>
          </div>

          <div className="remarks-box">
            {selectedTest.remarks || "No remarks available."}
          </div>

          <div className="form-actions">
            <button
              className="secondary-button"
              onClick={closeDetails}
            >
              <ArrowLeft size={17} />
              Back to Tests
            </button>

            <button
              className="primary-button"
              onClick={() => openEditForm(selectedTest)}
            >
              <Pencil size={17} />
              Edit Test
            </button>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <p className="breadcrumb">Management / Laboratory Tests</p>
          <h1>Laboratory Tests</h1>
          <p className="page-subtitle">
            Create and manage laboratory test records.
          </p>
        </div>

        {!showForm && (
          <button
            className="primary-button"
            onClick={openAddForm}
            disabled={patients.length === 0}
          >
            <Plus size={18} />
            Add Test
          </button>
        )}
      </div>

      {error && <div className="alert-error">{error}</div>}
      {success && <div className="alert-success">{success}</div>}

      {patients.length === 0 && !loading && !showForm && (
        <div className="alert-warning">
          No patients are registered yet. Please add a patient before
          creating a laboratory test.
        </div>
      )}

      {/* Add/Edit Form: records are hidden while this form is open */}
      {showForm && (
        <section className="content-card form-card">
          <div className="section-header">
            <div>
              <h2>{editingId ? "Edit Test" : "Add New Test"}</h2>
              <p>Enter laboratory test details.</p>
            </div>

            <button
              type="button"
              className="icon-button"
              onClick={closeForm}
              aria-label="Close form"
            >
              <X size={19} />
            </button>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="form-grid">
              <div className="form-group">
                <label>Select Patient *</label>
                <select
                  name="patient"
                  value={form.patient}
                  onChange={handleChange}
                  required
                >
                  <option value="">-- Select Patient --</option>

                  {patients.map((patient) => (
                    <option key={patient._id} value={patient._id}>
                      {patient.name} ({patient.phone})
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Test Name *</label>
                <input
                  name="testName"
                  value={form.testName}
                  onChange={handleChange}
                  placeholder="e.g. Complete Blood Count"
                  required
                />
              </div>

              <div className="form-group">
                <label>Test Date *</label>
                <input
                  type="date"
                  name="testDate"
                  value={form.testDate}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label>Price (₹) *</label>
                <input
                  type="number"
                  name="price"
                  value={form.price}
                  onChange={handleChange}
                  min="0"
                  step="0.01"
                  placeholder="Enter test price"
                  required
                />
              </div>

              <div className="form-group">
                <label>Status *</label>
                <select
                  name="status"
                  value={form.status}
                  onChange={handleChange}
                  required
                >
                  <option value="Pending">Pending</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>

              <div className="form-group">
                <label>Remarks</label>
                <input
                  name="remarks"
                  value={form.remarks}
                  onChange={handleChange}
                  placeholder="Enter remarks"
                />
              </div>
            </div>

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
                  ? "Update Test"
                  : "Save Test"}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Records are displayed only when the form is closed */}
      {!showForm && (
        <section className="content-card">
          <div className="section-header">
            <div>
              <h2>Test Records</h2>
              <p>{tests.length} laboratory tests</p>
            </div>

            <button
              className="secondary-button"
              onClick={loadData}
              disabled={loading}
            >
              <RefreshCw size={16} />
              Refresh
            </button>
          </div>

          <div className="search-box">
            <Search size={18} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search test, patient or status..."
            />
          </div>

          {loading ? (
            <div className="loading-state">Loading tests...</div>
          ) : filteredTests.length === 0 ? (
            <div className="empty-state">
              No laboratory tests found.
            </div>
          ) : (
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Test Name</th>
                    <th>Patient</th>
                    <th>Test Date</th>
                    <th>Price</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredTests.map((test) => (
                    <tr key={test._id}>
                      <td>
                        <strong>{test.testName}</strong>
                      </td>

                      <td>{getPatientName(test.patient)}</td>

                      <td>
                        {test.testDate
                          ? new Date(test.testDate).toLocaleDateString()
                          : "-"}
                      </td>

                      <td>
                        ₹{Number(test.price || 0).toFixed(2)}
                      </td>

                      <td>
                        <span
                          className={`status-badge ${String(
                            test.status || "Pending"
                          )
                            .toLowerCase()
                            .replace(/\s+/g, "-")}`}
                        >
                          {test.status || "Pending"}
                        </span>
                      </td>

                      <td>
                        <div className="action-buttons">
                          <button
                            className="action-button view"
                            onClick={() => openViewPage(test)}
                            title="View test details"
                            aria-label="View test details"
                          >
                            <Eye size={16} />
                          </button>

                          <button
                            className="action-button edit"
                            onClick={() => openEditForm(test)}
                            title="Edit test"
                            aria-label="Edit test"
                          >
                            <Pencil size={16} />
                          </button>

                          <button
                            className="action-button delete"
                            onClick={() => handleDelete(test._id)}
                            title="Delete test"
                            aria-label="Delete test"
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
