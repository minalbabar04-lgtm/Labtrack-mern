import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Check,
  Eye,
  FileText,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { getData, getErrorMessage, patientAPI, testAPI } from "../services/api";
import api from "../services/api";

const blankParameter = () => ({ name: "", value: "", unit: "", low: "", high: "" });
const emptyForm = { patient: "", test: "", status: "Pending", notes: "", parameters: [blankParameter()] };
const patientIdOf = (test) => (test?.patient && typeof test.patient === "object" ? test.patient._id : test?.patient);
const formatDate = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "-" : date.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
};
const statusClass = (value) => String(value || "Pending").toLowerCase().replace(/\s+/g, "-");

export default function TestResults() {
  const [results, setResults] = useState([]);
  const [patients, setPatients] = useState([]);
  const [tests, setTests] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [selected, setSelected] = useState(null);
  const [history, setHistory] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadResults = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const response = await api.get("/test-results", { params: { page, limit: 10, search: search.trim() } });
      const data = getData(response);
      setResults(Array.isArray(data) ? data : []);
      setPagination(response.data?.pagination || { page, pages: 1, total: 0 });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => { loadResults(); }, [loadResults]);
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

  const startAdd = () => {
    setSelected(null);
    setHistory([]);
    setEditingId(null);
    setForm({ ...emptyForm, parameters: [blankParameter()] });
    setShowForm(true);
    setError("");
    setSuccess("");
  };

  const startEdit = (result) => {
    if (result.status === "Approved") {
      setError("Approved results cannot be edited.");
      return;
    }
    setSelected(null);
    setHistory([]);
    setEditingId(result._id);
    setForm({
      patient: result.patient?._id || "",
      test: result.test?._id || "",
      status: result.status || "Pending",
      notes: result.notes || "",
      parameters: (result.parameters || []).map((parameter) => ({
        name: parameter.name || "",
        value: parameter.value ?? "",
        unit: parameter.unit || "",
        low: parameter.referenceRange?.low ?? "",
        high: parameter.referenceRange?.high ?? "",
      })),
    });
    setShowForm(true);
    setError("");
    setSuccess("");
  };

  const viewResult = async (result) => {
    setShowForm(false);
    setError("");
    setSuccess("");
    try {
      const response = await api.get(`/test-results/${result._id}/report`);
      setSelected(getData(response));
      setHistory([]);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const showPatientHistory = async () => {
    if (!selected?.patient?._id) return;
    try {
      const response = await api.get(`/test-results/history/${selected.patient._id}`);
      setHistory(getData(response) || []);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
    setForm({ ...emptyForm, parameters: [blankParameter()] });
  };

  const changeParameter = (index, key, value) => {
    setForm((current) => ({
      ...current,
      parameters: current.parameters.map((parameter, parameterIndex) => parameterIndex === index ? { ...parameter, [key]: value } : parameter),
    }));
  };

  const makePayload = (isDraft) => ({
    ...form,
    isDraft,
    parameters: form.parameters.filter((parameter) => parameter.name.trim() || String(parameter.value).trim()).map((parameter) => {
      const valueText = String(parameter.value).trim();
      const numericValue = valueText && Number.isFinite(Number(valueText)) ? Number(valueText) : parameter.value;
      return {
        name: parameter.name,
        value: numericValue,
        unit: parameter.unit,
        referenceRange: {
          ...(parameter.low !== "" ? { low: Number(parameter.low) } : {}),
          ...(parameter.high !== "" ? { high: Number(parameter.high) } : {}),
        },
      };
    }),
  });

  const saveResult = async (event, isDraft) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const payload = makePayload(isDraft);
      if (editingId) {
        await api.put(`/test-results/${editingId}`, payload);
        setSuccess(isDraft ? "Result draft updated." : "Test result updated successfully.");
      } else {
        await api.post("/test-results", payload);
        setSuccess(isDraft ? "Result draft saved." : "Test result created successfully.");
      }
      closeForm();
      await loadResults();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const approveResult = async (result) => {
    if (!window.confirm("Approve this test result? Approved results become read-only.")) return;
    try {
      setError("");
      setSuccess("");
      const response = await api.post(`/test-results/${result._id}/approve`);
      if (selected?._id === result._id) setSelected(getData(response));
      setSuccess("Test result approved successfully.");
      await loadResults();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const deleteResult = async (result) => {
    if (!window.confirm(`Delete the result for ${result.patient?.name || "this patient"}?`)) return;
    try {
      setError("");
      setSuccess("");
      await api.delete(`/test-results/${result._id}`);
      if (selected?._id === result._id) setSelected(null);
      setSuccess("Test result deleted successfully.");
      await loadResults();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const printReport = () => window.print();

  if (selected) {
    return (
      <div className="page-container">
        <style>{`@media print { body * { visibility: hidden !important; } .print-report, .print-report * { visibility: visible !important; } .print-report { position: absolute; inset: 0 auto auto 0; width: 100%; } .print-actions { display: none !important; } }`}</style>
        <div className="page-header print-actions">
          <div><p className="breadcrumb">Laboratory / Test Results / Report</p><h1>Test Report</h1><p className="page-subtitle">Detailed laboratory result and reference values.</p></div>
          <div className="action-buttons"><button className="secondary-button" onClick={() => setSelected(null)}><ArrowLeft size={17} /> Back</button><button className="secondary-button" onClick={showPatientHistory}><RefreshCw size={16} /> Previous Results</button><button className="primary-button" onClick={printReport}><Printer size={17} /> Print / Save PDF</button></div>
        </div>
        {error && <div className="alert-error print-actions">{error}</div>}
        {success && <div className="alert-success print-actions">{success}</div>}
        <section className="content-card print-report">
          <div className="section-header"><div><h2>Laboratory Test Report</h2><p>Created {formatDate(selected.createdAt)}</p></div><span className={`status-badge ${statusClass(selected.status)}`}>{selected.isDraft ? "Draft" : selected.status}</span></div>
          <div className="test-patient-grid">
            <div className="detail-field"><span>Patient</span><strong>{selected.patient?.name || "Unknown patient"}</strong></div>
            <div className="detail-field"><span>Phone</span><strong>{selected.patient?.phone || "-"}</strong></div>
            <div className="detail-field"><span>Age / Gender</span><strong>{selected.patient?.age ?? "-"} / {selected.patient?.gender || "-"}</strong></div>
            <div className="detail-field"><span>Laboratory test</span><strong>{selected.test?.testName || "-"}</strong></div>
            <div className="detail-field"><span>Test date</span><strong>{formatDate(selected.test?.testDate)}</strong></div>
            <div className="detail-field"><span>Approved</span><strong>{selected.approvedAt ? formatDate(selected.approvedAt) : "Not approved"}</strong></div>
          </div>
          <h3>Results</h3>
          <div className="table-wrapper"><table><thead><tr><th>Parameter</th><th>Result</th><th>Unit</th><th>Reference range</th><th>Interpretation</th></tr></thead><tbody>
            {(selected.parameters || []).map((parameter) => <tr key={parameter._id || parameter.name}><td>{parameter.name}</td><td><strong>{String(parameter.value ?? "-")}</strong></td><td>{parameter.unit || "-"}</td><td>{parameter.referenceRange?.low ?? "-"} – {parameter.referenceRange?.high ?? "-"}</td><td><span className={`status-badge ${statusClass(parameter.interpretation)}`}>{parameter.interpretation}</span></td></tr>)}
          </tbody></table></div>
          {selected.notes && <div className="detail-field"><span>Notes</span><strong>{selected.notes}</strong></div>}
          <p className="page-subtitle">Interpretations are based on the reference bounds entered with each parameter.</p>
          <div className="form-actions print-actions">
            {selected.status !== "Approved" && <><button className="secondary-button" onClick={() => startEdit(selected)}>Edit Result</button><button className="primary-button" onClick={() => approveResult(selected)}><Check size={17} /> Approve Result</button></>}
          </div>
        </section>
        {history.length > 0 && <section className="content-card print-actions"><div className="section-header"><div><h2>Previous results</h2><p>Past results for {selected.patient?.name || "this patient"}</p></div></div><div className="table-wrapper"><table><thead><tr><th>Test</th><th>Date</th><th>Status</th><th>Parameters</th></tr></thead><tbody>{history.map((item) => <tr key={item._id}><td>{item.test?.testName || "-"}</td><td>{formatDate(item.createdAt)}</td><td>{item.status}</td><td>{item.parameters?.length || 0}</td></tr>)}</tbody></table></div></section>}
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-header"><div><p className="breadcrumb">Laboratory / Test Results</p><h1>Test Results &amp; Reports</h1><p className="page-subtitle">Record, review, and approve laboratory results.</p></div>{!showForm && <button className="primary-button" onClick={startAdd} disabled={!patients.length || !tests.length}><Plus size={18} /> Add Result</button>}</div>
      {error && <div className="alert-error">{error}</div>}{success && <div className="alert-success">{success}</div>}
      {showForm && <section className="content-card form-card">
        <div className="section-header"><div><h2>{editingId ? "Edit Test Result" : "New Test Result"}</h2><p>Choose the existing patient and laboratory test, then enter result values.</p></div><button className="icon-button" type="button" onClick={closeForm} aria-label="Close form"><X size={19} /></button></div>
        <form onSubmit={(event) => saveResult(event, false)}>
          <div className="form-grid">
            <div className="form-group"><label htmlFor="result-patient">Patient *</label><select id="result-patient" value={form.patient} onChange={(event) => setForm((current) => ({ ...current, patient: event.target.value, test: "" }))} required><option value="">-- Select Patient --</option>{patients.map((patient) => <option key={patient._id} value={patient._id}>{patient.name} ({patient.phone})</option>)}</select></div>
            <div className="form-group"><label htmlFor="result-test">Existing laboratory test *</label><select id="result-test" value={form.test} onChange={(event) => setForm({ ...form, test: event.target.value })} required disabled={!form.patient}><option value="">-- Select Test --</option>{availableTests.map((test) => <option key={test._id} value={test._id}>{test.testName} · {formatDate(test.testDate)}</option>)}</select></div>
            <div className="form-group"><label htmlFor="result-status">Status *</label><select id="result-status" value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}><option>Pending</option><option>Processing</option><option>Completed</option></select></div>
            <div className="form-group"><label htmlFor="result-notes">Notes</label><textarea id="result-notes" rows="2" maxLength="2000" value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} /></div>
          </div>
          <div className="section-header"><div><h3>Parameters and results</h3><p>Reference bounds are optional. Numeric values are classified automatically when bounds are supplied.</p></div><button type="button" className="secondary-button" onClick={() => setForm((current) => ({ ...current, parameters: [...current.parameters, blankParameter()] }))}><Plus size={16} /> Add Parameter</button></div>
          {form.parameters.map((parameter, index) => <div className="form-grid" key={index}>
            <div className="form-group"><label>Parameter *</label><input value={parameter.name} onChange={(event) => changeParameter(index, "name", event.target.value)} maxLength="150" required /></div>
            <div className="form-group"><label>Result *</label><input value={parameter.value} onChange={(event) => changeParameter(index, "value", event.target.value)} required /></div>
            <div className="form-group"><label>Unit</label><input value={parameter.unit} onChange={(event) => changeParameter(index, "unit", event.target.value)} maxLength="40" /></div>
            <div className="form-group"><label>Reference low</label><input type="number" step="any" min="0" value={parameter.low} onChange={(event) => changeParameter(index, "low", event.target.value)} /></div>
            <div className="form-group"><label>Reference high</label><input type="number" step="any" min="0" value={parameter.high} onChange={(event) => changeParameter(index, "high", event.target.value)} /></div>
            {form.parameters.length > 1 && <button type="button" className="action-button delete" aria-label="Remove parameter" title="Remove parameter" onClick={() => setForm((current) => ({ ...current, parameters: current.parameters.filter((_, parameterIndex) => parameterIndex !== index) }))}><Trash2 size={16} /></button>}
          </div>)}
          <div className="form-actions"><button type="button" className="secondary-button" disabled={saving} onClick={closeForm}>Cancel</button><button type="button" className="secondary-button" disabled={saving || !form.patient || !form.test} onClick={(event) => saveResult(event, true)}>{saving ? "Saving..." : "Save Draft"}</button><button type="submit" className="primary-button" disabled={saving || !form.patient || !form.test}>{saving ? "Saving..." : editingId ? "Update Result" : "Save Result"}</button></div>
        </form>
      </section>}
      {!showForm && <section className="content-card">
        <div className="section-header"><div><h2>Result records</h2><p>{pagination.total || 0} results</p></div><button className="secondary-button" onClick={loadResults} disabled={loading}><RefreshCw size={16} /> Refresh</button></div>
        <div className="search-box"><Search size={18} /><input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search patient, test, parameter or status..." aria-label="Search test results" /></div>
        {loading ? <div className="loading-state">Loading test results...</div> : results.length === 0 ? <div className="empty-state">No test results found.</div> : <div className="table-wrapper"><table><thead><tr><th>Patient</th><th>Laboratory test</th><th>Date</th><th>Parameters</th><th>Status</th><th>Actions</th></tr></thead><tbody>{results.map((result) => <tr key={result._id}>
          <td><strong>{result.patient?.name || "Unknown patient"}</strong></td><td>{result.test?.testName || "-"}</td><td>{formatDate(result.createdAt)}</td><td>{result.parameters?.length || 0}</td><td><span className={`status-badge ${statusClass(result.isDraft ? "Draft" : result.status)}`}>{result.isDraft ? "Draft" : result.status}</span></td>
          <td><div className="action-buttons"><button className="action-button view" onClick={() => viewResult(result)} title="View report" aria-label="View report"><Eye size={16} /></button>{result.status !== "Approved" && <button className="action-button edit" onClick={() => startEdit(result)} title="Edit result" aria-label="Edit result"><FileText size={16} /></button>}{result.status !== "Approved" && <button className="action-button edit" onClick={() => approveResult(result)} title="Approve result" aria-label="Approve result"><Check size={16} /></button>}<button className="action-button delete" onClick={() => deleteResult(result)} title="Delete result" aria-label="Delete result"><Trash2 size={16} /></button></div></td>
        </tr>)}</tbody></table></div>}
        {!loading && pagination.pages > 1 && <div className="form-actions"><span>Page {pagination.page} of {pagination.pages}</span><div className="action-buttons"><button className="secondary-button" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>Previous</button><button className="secondary-button" disabled={page >= pagination.pages} onClick={() => setPage((current) => current + 1)}>Next</button></div></div>}
      </section>}
    </div>
  );
}
