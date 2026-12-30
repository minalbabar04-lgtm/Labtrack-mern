import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  CalendarClock,
  Eye,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  UserRound,
  X,
} from "lucide-react";
import { getData, getErrorMessage, patientAPI } from "../services/api";
import api from "../services/api";

const emptyForm = {
  patient: "",
  appointmentDate: "",
  doctorName: "",
  reason: "",
  status: "Pending",
};

const toLocalInput = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (part) => String(part).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

const formatDateTime = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "-"
    : date.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
};

const getPatientName = (patient) =>
  patient && typeof patient === "object" ? patient.name || "Unknown patient" : "Unknown patient";

export default function Appointments() {
  const [appointments, setAppointments] = useState([]);
  const [patients, setPatients] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [selected, setSelected] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadAppointments = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const response = await api.get("/appointments", {
        params: { page, limit: 10, search: search.trim() },
      });
      const data = getData(response);
      setAppointments(Array.isArray(data) ? data : []);
      setPagination(response.data?.pagination || { page, pages: 1, total: 0 });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    loadAppointments();
  }, [loadAppointments]);

  useEffect(() => {
    patientAPI.getAll()
      .then((response) => {
        const data = getData(response);
        setPatients(Array.isArray(data) ? data : []);
      })
      .catch((err) => setError(getErrorMessage(err)));
  }, []);

  const beginAdd = () => {
    setSelected(null);
    setEditingId(null);
    setForm({ ...emptyForm, appointmentDate: toLocalInput(new Date()) });
    setShowForm(true);
    setError("");
    setSuccess("");
  };

  const beginEdit = (appointment) => {
    setSelected(null);
    setEditingId(appointment._id);
    setForm({
      patient: appointment.patient?._id || "",
      appointmentDate: toLocalInput(appointment.appointmentDate),
      doctorName: appointment.doctorName || "",
      reason: appointment.reason || "",
      status: appointment.status || "Pending",
    });
    setShowForm(true);
    setError("");
    setSuccess("");
  };

  const viewAppointment = async (appointment) => {
    setError("");
    setSuccess("");
    setShowForm(false);
    try {
      const response = await api.get(`/appointments/${appointment._id}`);
      setSelected(getData(response));
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const payload = { ...form, appointmentDate: new Date(form.appointmentDate).toISOString() };
      if (editingId) {
        await api.put(`/appointments/${editingId}`, payload);
        setSuccess("Appointment updated successfully.");
      } else {
        await api.post("/appointments", payload);
        setSuccess("Appointment created successfully.");
      }
      closeForm();
      await loadAppointments();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const deleteAppointment = async (appointment) => {
    if (!window.confirm(`Delete the appointment for ${getPatientName(appointment.patient)}?`)) return;
    setError("");
    setSuccess("");
    try {
      await api.delete(`/appointments/${appointment._id}`);
      setSuccess("Appointment deleted successfully.");
      if (selected?._id === appointment._id) setSelected(null);
      if (appointments.length === 1 && page > 1) setPage((current) => current - 1);
      else await loadAppointments();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const statusClass = (status) => String(status || "Pending").toLowerCase();

  if (selected) {
    const patient = selected.patient || {};
    return (
      <div className="page-container">
        <div className="page-header">
          <div>
            <p className="breadcrumb">Management / Appointments / Details</p>
            <h1>Appointment Details</h1>
            <p className="page-subtitle">Review the patient visit and appointment status.</p>
          </div>
          <button className="secondary-button" onClick={() => setSelected(null)}><ArrowLeft size={18} /> Back to Appointments</button>
        </div>
        {error && <div className="alert-error">{error}</div>}
        {success && <div className="alert-success">{success}</div>}
        <section className="content-card">
          <div className="section-header">
            <div><h2>Appointment information</h2><p>Scheduled visit details</p></div>
            <span className={`status-badge ${statusClass(selected.status)}`}>{selected.status}</span>
          </div>
          <div className="test-patient-grid">
            <div className="detail-field"><span>Patient</span><strong>{patient.name || "Unknown patient"}</strong></div>
            <div className="detail-field"><span>Phone</span><strong>{patient.phone || "-"}</strong></div>
            <div className="detail-field"><span>Email</span><strong>{patient.email || "-"}</strong></div>
            <div className="detail-field"><span>Date and time</span><strong>{formatDateTime(selected.appointmentDate)}</strong></div>
            <div className="detail-field"><span>Doctor</span><strong>{selected.doctorName || "-"}</strong></div>
            <div className="detail-field"><span>Reason</span><strong>{selected.reason || "-"}</strong></div>
          </div>
          <div className="form-actions">
            <button className="secondary-button" onClick={() => setSelected(null)}><ArrowLeft size={17} /> Back</button>
            <button className="primary-button" onClick={() => beginEdit(selected)}><Pencil size={17} /> Edit Appointment</button>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <p className="breadcrumb">Management / Appointments</p>
          <h1>Appointments</h1>
          <p className="page-subtitle">Schedule and manage patient visits.</p>
        </div>
        {!showForm && <button className="primary-button" onClick={beginAdd} disabled={patients.length === 0}><Plus size={18} /> Add Appointment</button>}
      </div>
      {error && <div className="alert-error">{error}</div>}
      {success && <div className="alert-success">{success}</div>}
      {patients.length === 0 && !loading && !showForm && <div className="alert-warning">Add a patient before scheduling an appointment.</div>}

      {showForm && (
        <section className="content-card form-card">
          <div className="section-header">
            <div><h2>{editingId ? "Edit Appointment" : "Add Appointment"}</h2><p>Enter the visit information.</p></div>
            <button type="button" className="icon-button" onClick={closeForm} aria-label="Close form"><X size={19} /></button>
          </div>
          <form onSubmit={handleSubmit}>
            <div className="form-grid">
              <div className="form-group"><label htmlFor="appointment-patient">Patient *</label><select id="appointment-patient" name="patient" value={form.patient} onChange={(event) => setForm({ ...form, patient: event.target.value })} required><option value="">-- Select Patient --</option>{patients.map((patient) => <option key={patient._id} value={patient._id}>{patient.name} ({patient.phone})</option>)}</select></div>
              <div className="form-group"><label htmlFor="appointment-date">Date and time *</label><input id="appointment-date" type="datetime-local" value={form.appointmentDate} onChange={(event) => setForm({ ...form, appointmentDate: event.target.value })} required /></div>
              <div className="form-group"><label htmlFor="appointment-doctor">Doctor name *</label><input id="appointment-doctor" value={form.doctorName} onChange={(event) => setForm({ ...form, doctorName: event.target.value })} maxLength="150" required /></div>
              <div className="form-group"><label htmlFor="appointment-status">Status *</label><select id="appointment-status" value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })} required><option>Pending</option><option>Confirmed</option><option>Completed</option><option>Cancelled</option></select></div>
              <div className="form-group"><label htmlFor="appointment-reason">Reason *</label><textarea id="appointment-reason" value={form.reason} onChange={(event) => setForm({ ...form, reason: event.target.value })} maxLength="1000" rows="3" required /></div>
            </div>
            <div className="form-actions"><button type="button" className="secondary-button" onClick={closeForm} disabled={saving}>Cancel</button><button type="submit" className="primary-button" disabled={saving}>{saving ? "Saving..." : editingId ? "Update Appointment" : "Save Appointment"}</button></div>
          </form>
        </section>
      )}

      {!showForm && (
        <section className="content-card">
          <div className="section-header">
            <div><h2>Appointment records</h2><p>{pagination.total || 0} appointments</p></div>
            <button className="secondary-button" onClick={loadAppointments} disabled={loading}><RefreshCw size={16} /> Refresh</button>
          </div>
          <div className="search-box"><Search size={18} /><input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search patient, doctor, reason or status..." aria-label="Search appointments" /></div>
          {loading ? <div className="loading-state">Loading appointments...</div> : appointments.length === 0 ? <div className="empty-state">No appointments found.</div> : (
            <div className="table-wrapper"><table><thead><tr><th>Patient</th><th>Date and time</th><th>Doctor</th><th>Reason</th><th>Status</th><th>Actions</th></tr></thead><tbody>
              {appointments.map((appointment) => <tr key={appointment._id}>
                <td><strong>{getPatientName(appointment.patient)}</strong></td><td>{formatDateTime(appointment.appointmentDate)}</td><td>{appointment.doctorName}</td><td>{appointment.reason}</td>
                <td><span className={`status-badge ${statusClass(appointment.status)}`}>{appointment.status}</span></td>
                <td><div className="action-buttons"><button className="action-button view" onClick={() => viewAppointment(appointment)} title="View appointment" aria-label="View appointment"><Eye size={16} /></button><button className="action-button edit" onClick={() => beginEdit(appointment)} title="Edit appointment" aria-label="Edit appointment"><Pencil size={16} /></button><button className="action-button delete" onClick={() => deleteAppointment(appointment)} title="Delete appointment" aria-label="Delete appointment"><Trash2 size={16} /></button></div></td>
              </tr>)}
            </tbody></table></div>
          )}
          {!loading && pagination.pages > 1 && <div className="form-actions"><span>Page {pagination.page} of {pagination.pages}</span><div className="action-buttons"><button className="secondary-button" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>Previous</button><button className="secondary-button" disabled={page >= pagination.pages} onClick={() => setPage((current) => current + 1)}>Next</button></div></div>}
        </section>
      )}
    </div>
  );
}
