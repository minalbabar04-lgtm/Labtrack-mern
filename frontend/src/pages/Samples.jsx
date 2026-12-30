import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Eye,
  FlaskConical,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { getData, getErrorMessage, patientAPI, testAPI } from "../services/api";
import api from "../services/api";

const emptyForm = {
  patient: "",
  test: "",
  sampleType: "Blood",
  collectedAt: "",
  technicianName: "",
  status: "Pending",
  statusNote: "",
  notes: "",
};

const patientIdOf = (test) => (test?.patient && typeof test.patient === "object" ? test.patient._id : test?.patient);
const toLocalInput = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (part) => String(part).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};
const formatDate = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "-" : date.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
};
const statusClass = (status) => String(status || "Pending").toLowerCase();

export default function Samples() {
  const [samples, setSamples] = useState([]);
  const [patients, setPatients] = useState([]);
  const [tests, setTests] = useState([]);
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

  const loadSamples = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const response = await api.get("/samples", { params: { page, limit: 10, search: search.trim() } });
      const data = getData(response);
      setSamples(Array.isArray(data) ? data : []);
      setPagination(response.data?.pagination || { page, pages: 1, total: 0 });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => { loadSamples(); }, [loadSamples]);
  useEffect(() => {
    Promise.all([patientAPI.getAll(), testAPI.getAll()])
      .then(([patientResponse, testResponse]) => {
        const patientData = getData(patientResponse);
        const testData = getData(testResponse);
        setPatients(Array.isArray(patientData) ? patientData : []);
        setTests(Array.isArray(testData) ? testData : []);
      })
      .catch((err) => setError(getErrorMessage(err)));
  }, []);

  const availableTests = useMemo(() => tests.filter((test) => patientIdOf(test) === form.patient), [tests, form.patient]);

  const beginAdd = () => {
    setSelected(null);
    setEditingId(null);
    setForm({ ...emptyForm, collectedAt: toLocalInput(new Date()) });
    setShowForm(true);
    setError("");
    setSuccess("");
  };

  const beginEdit = (sample) => {
    setSelected(null);
    setEditingId(sample._id);
    setForm({
      patient: sample.patient?._id || "",
      test: sample.test?._id || "",
      sampleType: sample.sampleType || "Blood",
      collectedAt: toLocalInput(sample.collectedAt),
      technicianName: sample.technicianName || "",
      status: sample.status || "Pending",
      statusNote: "",
      notes: sample.notes || "",
    });
    setShowForm(true);
    setError("");
    setSuccess("");
  };

  const viewSample = async (sample) => {
    setShowForm(false);
    setError("");
    setSuccess("");
    try {
      const response = await api.get(`/samples/${sample._id}`);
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
      const { statusNote, ...fields } = form;
      const payload = { ...fields, collectedAt: new Date(form.collectedAt).toISOString(), statusNote };
      if (editingId) {
        await api.put(`/samples/${editingId}`, payload);
        setSuccess("Sample updated successfully.");
      } else {
        await api.post("/samples", payload);
        setSuccess("Sample registered successfully.");
      }
      closeForm();
      await loadSamples();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const deleteSample = async (sample) => {
    if (!window.confirm(`Delete sample ${sample.sampleNumber}?`)) return;
    setError("");
    setSuccess("");
    try {
      await api.delete(`/samples/${sample._id}`);
      if (selected?._id === sample._id) setSelected(null);
      setSuccess("Sample deleted successfully.");
      if (samples.length === 1 && page > 1) setPage((current) => current - 1);
      else await loadSamples();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  if (selected) {
    return (
      <div className="page-container">
        <div className="page-header">
          <div><p className="breadcrumb">Management / Samples / Tracking</p><h1>Sample Details</h1><p className="page-subtitle">Sample tracking and collection information.</p></div>
          <button className="secondary-button" onClick={() => setSelected(null)}><ArrowLeft size={18} /> Back to Samples</button>
        </div>
        {error && <div className="alert-error">{error}</div>}{success && <div className="alert-success">{success}</div>}
        <section className="content-card">
          <div className="section-header"><div><h2>{selected.sampleNumber}</h2><p>Registered {formatDate(selected.createdAt)}</p></div><span className={`status-badge ${statusClass(selected.status)}`}>{selected.status}</span></div>
          <div className="test-patient-grid">
            <div className="detail-field"><span>Patient</span><strong>{selected.patient?.name || "Unknown patient"}</strong></div>
            <div className="detail-field"><span>Phone</span><strong>{selected.patient?.phone || "-"}</strong></div>
            <div className="detail-field"><span>Laboratory test</span><strong>{selected.test?.testName || "-"}</strong></div>
            <div className="detail-field"><span>Sample type</span><strong>{selected.sampleType || "-"}</strong></div>
            <div className="detail-field"><span>Collection date and time</span><strong>{formatDate(selected.collectedAt)}</strong></div>
            <div className="detail-field"><span>Technician</span><strong>{selected.technicianName || "-"}</strong></div>
          </div>
          {selected.notes && <div className="detail-field"><span>Notes</span><strong>{selected.notes}</strong></div>}
          <div className="section-header"><div><h3>Tracking history</h3><p>Recorded status changes for this sample.</p></div><FlaskConical size={21} /></div>
          {(selected.tracking || []).length ? <div className="table-wrapper"><table><thead><tr><th>Status</th><th>Recorded</th><th>Note</th></tr></thead><tbody>{[...selected.tracking].reverse().map((entry, index) => <tr key={`${entry.status}-${entry.changedAt}-${index}`}><td><span className={`status-badge ${statusClass(entry.status)}`}>{entry.status}</span></td><td>{formatDate(entry.changedAt)}</td><td>{entry.note || "-"}</td></tr>)}</tbody></table></div> : <div className="empty-state">No tracking updates are available.</div>}
          <div className="form-actions"><button className="secondary-button" onClick={() => setSelected(null)}><ArrowLeft size={17} /> Back</button><button className="primary-button" onClick={() => beginEdit(selected)}><Pencil size={17} /> Edit Sample</button></div>
        </section>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-header"><div><p className="breadcrumb">Management / Sample Collection</p><h1>Samples</h1><p className="page-subtitle">Register specimens and follow their collection status.</p></div>{!showForm && <button className="primary-button" onClick={beginAdd} disabled={!patients.length || !tests.length}><Plus size={18} /> Register Sample</button>}</div>
      {error && <div className="alert-error">{error}</div>}{success && <div className="alert-success">{success}</div>}
      {(!patients.length || !tests.length) && !loading && !showForm && <div className="alert-warning">Existing patient and laboratory test records are required to register a sample.</div>}
      {showForm && <section className="content-card form-card">
        <div className="section-header"><div><h2>{editingId ? "Edit Sample" : "Register Sample"}</h2><p>Choose the patient and existing test linked to this specimen.</p></div><button type="button" className="icon-button" onClick={closeForm} aria-label="Close form"><X size={19} /></button></div>
        <form onSubmit={handleSubmit}><div className="form-grid">
          <div className="form-group"><label htmlFor="sample-patient">Patient *</label><select id="sample-patient" value={form.patient} onChange={(event) => setForm((current) => ({ ...current, patient: event.target.value, test: "" }))} required><option value="">-- Select Patient --</option>{patients.map((patient) => <option key={patient._id} value={patient._id}>{patient.name} ({patient.phone})</option>)}</select></div>
          <div className="form-group"><label htmlFor="sample-test">Existing test *</label><select id="sample-test" value={form.test} onChange={(event) => setForm({ ...form, test: event.target.value })} required disabled={!form.patient}><option value="">-- Select Test --</option>{availableTests.map((test) => <option key={test._id} value={test._id}>{test.testName}</option>)}</select></div>
          <div className="form-group"><label htmlFor="sample-type">Sample type *</label><select id="sample-type" value={form.sampleType} onChange={(event) => setForm({ ...form, sampleType: event.target.value })} required><option>Blood</option><option>Urine</option><option>Stool</option><option>Other</option></select></div>
          <div className="form-group"><label htmlFor="sample-date">Collection date and time *</label><input id="sample-date" type="datetime-local" value={form.collectedAt} onChange={(event) => setForm({ ...form, collectedAt: event.target.value })} required /></div>
          <div className="form-group"><label htmlFor="sample-technician">Technician name *</label><input id="sample-technician" value={form.technicianName} onChange={(event) => setForm({ ...form, technicianName: event.target.value })} maxLength="150" required /></div>
          <div className="form-group"><label htmlFor="sample-status">Status *</label><select id="sample-status" value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })} required><option>Pending</option><option>Collected</option><option>Received</option><option>Rejected</option></select></div>
          {editingId && <div className="form-group"><label htmlFor="sample-status-note">Status update note</label><input id="sample-status-note" value={form.statusNote} onChange={(event) => setForm({ ...form, statusNote: event.target.value })} maxLength="500" placeholder="Optional tracking note" /></div>}
          <div className="form-group"><label htmlFor="sample-notes">Notes</label><textarea id="sample-notes" rows="2" maxLength="1000" value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} /></div>
        </div><div className="form-actions"><button type="button" className="secondary-button" onClick={closeForm} disabled={saving}>Cancel</button><button type="submit" className="primary-button" disabled={saving}>{saving ? "Saving..." : editingId ? "Update Sample" : "Save Sample"}</button></div></form>
      </section>}
      {!showForm && <section className="content-card">
        <div className="section-header"><div><h2>Sample records</h2><p>{pagination.total || 0} samples</p></div><button className="secondary-button" onClick={loadSamples} disabled={loading}><RefreshCw size={16} /> Refresh</button></div>
        <div className="search-box"><Search size={18} /><input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search sample, patient, test, technician or status..." aria-label="Search samples" /></div>
        {loading ? <div className="loading-state">Loading samples...</div> : samples.length === 0 ? <div className="empty-state">No samples found.</div> : <div className="table-wrapper"><table><thead><tr><th>Sample number</th><th>Patient</th><th>Test</th><th>Type</th><th>Collected</th><th>Status</th><th>Actions</th></tr></thead><tbody>{samples.map((sample) => <tr key={sample._id}>
          <td><strong>{sample.sampleNumber}</strong></td><td>{sample.patient?.name || "Unknown patient"}</td><td>{sample.test?.testName || "-"}</td><td>{sample.sampleType}</td><td>{formatDate(sample.collectedAt)}</td><td><span className={`status-badge ${statusClass(sample.status)}`}>{sample.status}</span></td>
          <td><div className="action-buttons"><button className="action-button view" onClick={() => viewSample(sample)} title="View sample tracking" aria-label="View sample tracking"><Eye size={16} /></button><button className="action-button edit" onClick={() => beginEdit(sample)} title="Edit sample" aria-label="Edit sample"><Pencil size={16} /></button><button className="action-button delete" onClick={() => deleteSample(sample)} title="Delete sample" aria-label="Delete sample"><Trash2 size={16} /></button></div></td>
        </tr>)}</tbody></table></div>}
        {!loading && pagination.pages > 1 && <div className="form-actions"><span>Page {pagination.page} of {pagination.pages}</span><div className="action-buttons"><button className="secondary-button" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>Previous</button><button className="secondary-button" disabled={page >= pagination.pages} onClick={() => setPage((current) => current + 1)}>Next</button></div></div>}
      </section>}
    </div>
  );
}
