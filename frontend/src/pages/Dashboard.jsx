
import { useEffect, useState } from "react";
import {
  Users,
  FlaskConical,
  Clock,
  CheckCircle2,
  RefreshCw,
} from "lucide-react";

import StatCard from "../components/StatCard";
import { patientAPI, testAPI, getData } from "../services/api";

export default function Dashboard() {
  const [patients, setPatients] = useState([]);
  const [tests, setTests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = async () => {
    try {
      setLoading(true);
      setError("");

      const [patientResponse, testResponse] = await Promise.all([
        patientAPI.getAll(),
        testAPI.getAll(),
      ]);

      const patientData = getData(patientResponse);
      const testData = getData(testResponse);

      setPatients(Array.isArray(patientData) ? patientData : []);
      setTests(Array.isArray(testData) ? testData : []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load dashboard data. Check backend connection."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const pendingTests = tests.filter(
    (test) => test.status === "Pending"
  ).length;

  const completedTests = tests.filter(
    (test) => test.status === "Completed"
  ).length;

  const recentTests = [...tests]
    .sort(
      (a, b) =>
        new Date(b.createdAt || b.testDate) -
        new Date(a.createdAt || a.testDate)
    )
    .slice(0, 5);

  if (loading) {
    return <div className="loading-state">Loading dashboard...</div>;
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <p className="breadcrumb">Overview / Dashboard</p>
          <h1>Dashboard</h1>
          <p className="page-subtitle">
            Welcome back! Here is your laboratory overview.
          </p>
        </div>

        <button className="secondary-button" onClick={loadDashboard}>
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {error && <div className="alert-error">{error}</div>}

      <div className="stats-grid">
        <StatCard
          title="Total Patients"
          value={patients.length}
          icon={Users}
          color="teal"
          description="Registered patients"
        />

        <StatCard
          title="Total Tests"
          value={tests.length}
          icon={FlaskConical}
          color="blue"
          description="Laboratory test records"
        />

        <StatCard
          title="Pending Tests"
          value={pendingTests}
          icon={Clock}
          color="orange"
          description="Awaiting completion"
        />

        <StatCard
          title="Completed Tests"
          value={completedTests}
          icon={CheckCircle2}
          color="green"
          description="Successfully completed"
        />
      </div>

      <section className="content-card">
        <div className="section-header">
          <div>
            <h2>Recent Laboratory Tests</h2>
            <p>Latest test records in your laboratory</p>
          </div>
        </div>

        {recentTests.length === 0 ? (
          <div className="empty-state">
            No laboratory tests available.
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
                </tr>
              </thead>

              <tbody>
                {recentTests.map((test) => (
                  <tr key={test._id}>
                    <td>
                      <strong>{test.testName}</strong>
                    </td>
                    <td>
                      {typeof test.patient === "object"
                        ? test.patient?.name || "Unknown"
                        : "Patient"}
                    </td>
                    <td>
                      {test.testDate
                        ? new Date(test.testDate).toLocaleDateString()
                        : "-"}
                    </td>
                    <td>₹{Number(test.price || 0).toFixed(2)}</td>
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
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
