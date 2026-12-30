
import {
  LayoutDashboard,
  Users,
  FlaskConical,
  Activity,
  Settings,
  CalendarDays,
  ClipboardList,
  FileText,
  CreditCard,
} from "lucide-react";

const menuItems = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "patients", label: "Patients", icon: Users },
  { id: "tests", label: "Laboratory Tests", icon: FlaskConical },
  { id: "appointments", label: "Appointments", icon: CalendarDays },
  { id: "samples", label: "Sample Collection", icon: ClipboardList },
  { id: "test-results", label: "Test Results", icon: FileText },
  { id: "billing", label: "Billing & Payments", icon: CreditCard },
];

export default function Sidebar({ activePage, setActivePage }) {
  return (
    <aside className="sidebar">
      <div className="sidebar-heading">MAIN MENU</div>

      <nav className="sidebar-nav">
        {menuItems.map((item) => {
          const Icon = item.icon;

          return (
            <button
              key={item.id}
              className={`sidebar-link ${
                activePage === item.id ? "active" : ""
              }`}
              onClick={() => setActivePage(item.id)}
            >
              <Icon size={19} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="sidebar-bottom">
        <div className="sidebar-heading">SYSTEM</div>

        <div className="sidebar-link disabled-link">
          <Settings size={19} />
          <span>Settings</span>
        </div>

        <div className="sidebar-help">
          <Activity size={21} />
          <strong>LabTrack</strong>
          <p>Manage your laboratory efficiently.</p>
          <span>Version 1.0.0</span>
        </div>
      </div>
    </aside>
  );
}
