import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  CreditCard,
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

const emptyBillForm = { patient: "", tests: [], discount: "0", notes: "" };
const emptyPaymentForm = { amount: "", method: "Cash", status: "Completed", notes: "" };
const patientIdOf = (test) => (test?.patient && typeof test.patient === "object" ? test.patient._id : test?.patient);
const money = (amount) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(Number(amount || 0));
const formatDate = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "-" : date.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
};
const statusClass = (status) => String(status || "Pending").toLowerCase();

export default function Billing() {
  const [bills, setBills] = useState([]);
  const [patients, setPatients] = useState([]);
  const [tests, setTests] = useState([]);
  const [form, setForm] = useState(emptyBillForm);
  const [paymentForm, setPaymentForm] = useState(emptyPaymentForm);
  const [payments, setPayments] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [selected, setSelected] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadBills = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const response = await api.get("/billing", { params: { page, limit: 10, search: search.trim() } });
      const data = getData(response);
      setBills(Array.isArray(data) ? data : []);
      setPagination(response.data?.pagination || { page, pages: 1, total: 0 });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => { loadBills(); }, [loadBills]);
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
  const selectedTests = useMemo(() => tests.filter((test) => form.tests.includes(test._id)), [tests, form.tests]);
  const subtotal = selectedTests.reduce((sum, test) => sum + Number(test.price || 0), 0);
  const discount = Math.min(subtotal, Math.max(0, Number(form.discount) || 0));
  const finalAmount = Math.max(0, subtotal - discount);

  const openAdd = () => {
    setSelected(null);
    setPayments([]);
    setEditingId(null);
    setForm({ ...emptyBillForm, tests: [] });
    setShowForm(true);
    setError("");
    setSuccess("");
  };

  const openEdit = (bill) => {
    if (bill.status === "Refunded") {
      setError("Refunded invoices cannot be edited.");
      return;
    }
    setSelected(null);
    setEditingId(bill._id);
    setForm({ patient: bill.patient?._id || "", tests: (bill.tests || []).map((test) => (typeof test === "object" ? test._id : test)), discount: String(bill.discount || 0), notes: bill.notes || "" });
    setShowForm(true);
    setError("");
    setSuccess("");
  };

  const viewBill = async (bill) => {
    setShowForm(false);
    setShowPaymentForm(false);
    setError("");
    setSuccess("");
    try {
      const [billResponse, paymentResponse] = await Promise.all([
        api.get(`/billing/${bill._id}`),
        api.get(`/billing/${bill._id}/payments`),
      ]);
      setSelected(getData(billResponse));
      const paymentData = getData(paymentResponse);
      setPayments(Array.isArray(paymentData) ? paymentData : []);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyBillForm);
  };

  const submitBill = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const payload = { patient: form.patient, tests: form.tests, discount: Number(form.discount || 0), notes: form.notes };
      if (editingId) {
        await api.put(`/billing/${editingId}`, payload);
        setSuccess("Invoice updated successfully.");
      } else {
        await api.post("/billing", payload);
        setSuccess("Invoice created successfully.");
      }
      closeForm();
      await loadBills();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const deleteBill = async (bill) => {
    if (!window.confirm(`Delete invoice ${bill.invoiceNumber}?`)) return;
    setError("");
    setSuccess("");
    try {
      await api.delete(`/billing/${bill._id}`);
      if (selected?._id === bill._id) setSelected(null);
      setSuccess("Invoice deleted successfully.");
      if (bills.length === 1 && page > 1) setPage((current) => current - 1);
      else await loadBills();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const submitPayment = async (event) => {
    event.preventDefault();
    if (!selected) return;
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      await api.post(`/billing/${selected._id}/payments`, { ...paymentForm, amount: Number(paymentForm.amount) });
      const [billResponse, paymentsResponse] = await Promise.all([
        api.get(`/billing/${selected._id}`),
        api.get(`/billing/${selected._id}/payments`),
      ]);
      setSelected(getData(billResponse));
      const paymentData = getData(paymentsResponse);
      setPayments(Array.isArray(paymentData) ? paymentData : []);
      setPaymentForm(emptyPaymentForm);
      setShowPaymentForm(false);
      setSuccess("Payment recorded successfully.");
      await loadBills();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const refundPayment = async (payment) => {
    if (!window.confirm(`Refund ${money(payment.amount)} paid by ${payment.method}?`)) return;
    try {
      setError("");
      setSuccess("");
      await api.post(`/billing/payments/${payment._id}/refund`, {});
      const [billResponse, paymentsResponse] = await Promise.all([
        api.get(`/billing/${selected._id}`),
        api.get(`/billing/${selected._id}/payments`),
      ]);
      setSelected(getData(billResponse));
      const paymentData = getData(paymentsResponse);
      setPayments(Array.isArray(paymentData) ? paymentData : []);
      setSuccess("Payment refunded successfully.");
      await loadBills();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const printInvoice = () => window.print();

  if (selected) {
    return (
      <div className="page-container">
        <style>{`@media print { body * { visibility: hidden !important; } .print-invoice, .print-invoice * { visibility: visible !important; } .print-invoice { position: absolute; inset: 0 auto auto 0; width: 100%; } .print-actions { display: none !important; } }`}</style>
        <div className="page-header print-actions"><div><p className="breadcrumb">Billing / Invoice / Details</p><h1>Invoice Details</h1><p className="page-subtitle">Invoice and payment history.</p></div><div className="action-buttons"><button className="secondary-button" onClick={() => setSelected(null)}><ArrowLeft size={17} /> Back</button><button className="primary-button" onClick={printInvoice}><Printer size={17} /> Print / Save PDF</button></div></div>
        {error && <div className="alert-error print-actions">{error}</div>}{success && <div className="alert-success print-actions">{success}</div>}
        <section className="content-card print-invoice">
          <div className="section-header"><div><p className="breadcrumb">Laboratory invoice</p><h2>{selected.invoiceNumber}</h2><p>Created {formatDate(selected.createdAt)}</p></div><span className={`status-badge ${statusClass(selected.status)}`}>{selected.status}</span></div>
          <div className="test-patient-grid"><div className="detail-field"><span>Patient</span><strong>{selected.patient?.name || "Unknown patient"}</strong></div><div className="detail-field"><span>Phone</span><strong>{selected.patient?.phone || "-"}</strong></div><div className="detail-field"><span>Email</span><strong>{selected.patient?.email || "-"}</strong></div><div className="detail-field"><span>Invoice date</span><strong>{formatDate(selected.createdAt)}</strong></div></div>
          <h3>Tests billed</h3><div className="table-wrapper"><table><thead><tr><th>Laboratory test</th><th>Test date</th><th>Amount</th></tr></thead><tbody>{(selected.tests || []).map((test) => <tr key={test._id}><td>{test.testName || "-"}</td><td>{formatDate(test.testDate)}</td><td>{money(test.price)}</td></tr>)}</tbody><tfoot><tr><th colSpan="2">Subtotal</th><td>{money(selected.subtotal)}</td></tr><tr><th colSpan="2">Discount</th><td>−{money(selected.discount)}</td></tr><tr><th colSpan="2">Final amount</th><td><strong>{money(selected.total)}</strong></td></tr><tr><th colSpan="2">Paid</th><td>{money(selected.amountPaid)}</td></tr><tr><th colSpan="2">Balance due</th><td><strong>{money(selected.balance)}</strong></td></tr></tfoot></table></div>
          {selected.notes && <div className="detail-field"><span>Notes</span><strong>{selected.notes}</strong></div>}
          <div className="form-actions print-actions"><button className="secondary-button" onClick={() => openEdit(selected)}>Edit Invoice</button>{selected.balance > 0 && selected.status !== "Refunded" && <button className="primary-button" onClick={() => setShowPaymentForm((visible) => !visible)}><CreditCard size={17} /> Record Payment</button>}</div>
        </section>
        {showPaymentForm && <section className="content-card print-actions"><div className="section-header"><div><h2>Record payment</h2><p>Outstanding balance: {money(selected.balance)}</p></div><button className="icon-button" onClick={() => setShowPaymentForm(false)} aria-label="Close payment form"><X size={18} /></button></div><form onSubmit={submitPayment}><div className="form-grid"><div className="form-group"><label htmlFor="payment-amount">Amount *</label><input id="payment-amount" type="number" min="0.01" max={selected.balance} step="0.01" value={paymentForm.amount} onChange={(event) => setPaymentForm({ ...paymentForm, amount: event.target.value })} required /></div><div className="form-group"><label htmlFor="payment-method">Method *</label><select id="payment-method" value={paymentForm.method} onChange={(event) => setPaymentForm({ ...paymentForm, method: event.target.value })}><option>Cash</option><option>UPI</option><option>Card</option><option>Bank Transfer</option></select></div><div className="form-group"><label htmlFor="payment-state">Payment status</label><select id="payment-state" value={paymentForm.status} onChange={(event) => setPaymentForm({ ...paymentForm, status: event.target.value })}><option>Completed</option><option>Pending</option></select></div><div className="form-group"><label htmlFor="payment-notes">Notes</label><input id="payment-notes" maxLength="500" value={paymentForm.notes} onChange={(event) => setPaymentForm({ ...paymentForm, notes: event.target.value })} /></div></div><div className="form-actions"><button type="button" className="secondary-button" onClick={() => setShowPaymentForm(false)} disabled={saving}>Cancel</button><button className="primary-button" type="submit" disabled={saving}>{saving ? "Saving..." : "Save Payment"}</button></div></form></section>}
        <section className="content-card print-actions"><div className="section-header"><div><h2>Payment history</h2><p>{payments.length} payment records</p></div></div>{payments.length === 0 ? <div className="empty-state">No payments recorded for this invoice.</div> : <div className="table-wrapper"><table><thead><tr><th>Date</th><th>Method</th><th>Amount</th><th>Status</th><th>Notes</th><th>Actions</th></tr></thead><tbody>{payments.map((payment) => <tr key={payment._id}><td>{formatDate(payment.paidAt || payment.createdAt)}</td><td>{payment.method}</td><td>{money(payment.amount)}</td><td><span className={`status-badge ${statusClass(payment.status)}`}>{payment.status}</span></td><td>{payment.notes || "-"}</td><td>{payment.status === "Completed" && <button className="secondary-button" onClick={() => refundPayment(payment)}>Refund</button>}</td></tr>)}</tbody></table></div>}</section>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-header"><div><p className="breadcrumb">Finance / Billing</p><h1>Billing &amp; Payments</h1><p className="page-subtitle">Create invoices and track patient payments.</p></div>{!showForm && <button className="primary-button" onClick={openAdd} disabled={!patients.length || !tests.length}><Plus size={18} /> Create Invoice</button>}</div>
      {error && <div className="alert-error">{error}</div>}{success && <div className="alert-success">{success}</div>}
      {showForm && <section className="content-card form-card"><div className="section-header"><div><h2>{editingId ? "Edit Invoice" : "New Invoice"}</h2><p>Select existing tests to calculate the invoice amount.</p></div><button type="button" className="icon-button" onClick={closeForm} aria-label="Close form"><X size={19} /></button></div>
        <form onSubmit={submitBill}><div className="form-grid"><div className="form-group"><label htmlFor="bill-patient">Patient *</label><select id="bill-patient" value={form.patient} onChange={(event) => setForm((current) => ({ ...current, patient: event.target.value, tests: [] }))} required><option value="">-- Select Patient --</option>{patients.map((patient) => <option key={patient._id} value={patient._id}>{patient.name} ({patient.phone})</option>)}</select></div><div className="form-group"><label htmlFor="bill-discount">Discount</label><input id="bill-discount" type="number" min="0" max={subtotal} step="0.01" value={form.discount} onChange={(event) => setForm({ ...form, discount: event.target.value })} /></div><div className="form-group"><label htmlFor="bill-notes">Notes</label><textarea id="bill-notes" rows="2" maxLength="1000" value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} /></div></div>
          <div className="section-header"><div><h3>Available tests</h3><p>Select one or more tests for this patient.</p></div></div>{!form.patient ? <div className="empty-state">Select a patient to see their existing tests.</div> : availableTests.length === 0 ? <div className="empty-state">No existing tests found for this patient.</div> : <div className="table-wrapper"><table><thead><tr><th>Select</th><th>Test</th><th>Date</th><th>Price</th></tr></thead><tbody>{availableTests.map((test) => <tr key={test._id}><td><input type="checkbox" aria-label={`Select ${test.testName}`} checked={form.tests.includes(test._id)} onChange={(event) => setForm((current) => ({ ...current, tests: event.target.checked ? [...current.tests, test._id] : current.tests.filter((id) => id !== test._id) }))} /></td><td>{test.testName}</td><td>{formatDate(test.testDate)}</td><td>{money(test.price)}</td></tr>)}</tbody></table></div>}
          <div className="form-grid"><div className="detail-field"><span>Subtotal</span><strong>{money(subtotal)}</strong></div><div className="detail-field"><span>Discount</span><strong>−{money(discount)}</strong></div><div className="detail-field"><span>Final amount</span><strong>{money(finalAmount)}</strong></div></div><div className="form-actions"><button type="button" className="secondary-button" onClick={closeForm} disabled={saving}>Cancel</button><button type="submit" className="primary-button" disabled={saving || !form.patient || !form.tests.length}>{saving ? "Saving..." : editingId ? "Update Invoice" : "Create Invoice"}</button></div>
        </form>
      </section>}
      {!showForm && <section className="content-card"><div className="section-header"><div><h2>Invoices</h2><p>{pagination.total || 0} invoices</p></div><button className="secondary-button" onClick={loadBills} disabled={loading}><RefreshCw size={16} /> Refresh</button></div><div className="search-box"><Search size={18} /><input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search invoice, patient, test or status..." aria-label="Search invoices" /></div>
        {loading ? <div className="loading-state">Loading invoices...</div> : bills.length === 0 ? <div className="empty-state">No invoices found.</div> : <div className="table-wrapper"><table><thead><tr><th>Invoice</th><th>Patient</th><th>Tests</th><th>Total</th><th>Paid</th><th>Status</th><th>Actions</th></tr></thead><tbody>{bills.map((bill) => <tr key={bill._id}><td><strong>{bill.invoiceNumber}</strong></td><td>{bill.patient?.name || "Unknown patient"}</td><td>{bill.tests?.length || 0}</td><td>{money(bill.total)}</td><td>{money(bill.amountPaid)}</td><td><span className={`status-badge ${statusClass(bill.status)}`}>{bill.status}</span></td><td><div className="action-buttons"><button className="action-button view" onClick={() => viewBill(bill)} title="View invoice and payment history" aria-label="View invoice"><Eye size={16} /></button><button className="action-button edit" onClick={() => openEdit(bill)} title="Edit invoice" aria-label="Edit invoice"><FileText size={16} /></button><button className="action-button delete" onClick={() => deleteBill(bill)} title="Delete invoice" aria-label="Delete invoice"><Trash2 size={16} /></button></div></td></tr>)}</tbody></table></div>}
        {!loading && pagination.pages > 1 && <div className="form-actions"><span>Page {pagination.page} of {pagination.pages}</span><div className="action-buttons"><button className="secondary-button" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>Previous</button><button className="secondary-button" disabled={page >= pagination.pages} onClick={() => setPage((current) => current + 1)}>Next</button></div></div>}
      </section>}
    </div>
  );
}
