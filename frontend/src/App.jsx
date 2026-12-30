
import { useState } from "react";

import Navbar from "./components/Navbar";
import Sidebar from "./components/Sidebar";

import Dashboard from "./pages/Dashboard";
import Patients from "./pages/Patients";
import Tests from "./pages/Tests";
import Appointments from "./pages/Appointments";
import Samples from "./pages/Samples";
import TestResults from "./pages/TestResults";
import Billing from "./pages/Billing";

export default function App() {
  const [activePage, setActivePage] = useState("dashboard");

  const renderPage = () => {
    switch (activePage) {
      case "patients":
        return <Patients />;

      case "tests":
        return <Tests />;

      case "appointments":
        return <Appointments />;

      case "samples":
        return <Samples />;

      case "test-results":
        return <TestResults />;

      case "billing":
        return <Billing />;

      case "dashboard":
      default:
        return <Dashboard />;
    }
  };

  return (
    <div className="app">
      <Navbar />

      <div className="app-layout">
        <Sidebar
          activePage={activePage}
          setActivePage={setActivePage}
        />

        <main className="main-content">
          {renderPage()}
        </main>
      </div>
    </div>
  );
}
