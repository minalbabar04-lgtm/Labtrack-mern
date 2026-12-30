
import { Activity, Bell, Search } from "lucide-react";

export default function Navbar() {
  return (
    <header className="navbar">
      <div className="navbar-brand">
        <div className="brand-icon">
          <Activity size={23} />
        </div>
        <div>
          <h2>LabTrack</h2>
          <span>Laboratory Management</span>
        </div>
      </div>

      <div className="navbar-right">
        <div className="navbar-search">
          <Search size={17} />
          <span>Pathology Laboratory</span>
        </div>

        <button className="icon-button" title="Notifications">
          <Bell size={19} />
        </button>

        <div className="user-profile">
          <div className="avatar">A</div>
          <div className="user-info">
            <strong>Admin User</strong>
            <span>Administrator</span>
          </div>
        </div>
      </div>
    </header>
  );
}
