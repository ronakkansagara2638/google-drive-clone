import React from 'react';
import { useDrive } from '../context/DriveContext';
import { useAuth } from '../context/AuthContext';
import { Search, LogOut, User } from 'lucide-react';

const Navbar = () => {
  const { searchQuery, setSearchQuery } = useDrive();
  const { user, logout } = useAuth();

  return (
    <nav className="navbar glass-panel">
      <div className="search-container">
        <Search size={18} className="search-icon" />
        <input 
          type="text" 
          placeholder="Search in drive..." 
          className="search-input"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      <div className="user-profile">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{ 
            width: '32px', 
            height: '32px', 
            borderRadius: '50%', 
            background: 'var(--primary)', 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center',
            fontSize: '14px',
            fontWeight: '600'
          }}>
            {user?.name ? user.name.charAt(0).toUpperCase() : <User size={16} />}
          </div>
          <span className="user-name">{user?.name || 'User'}</span>
        </div>
        <button onClick={logout} className="logout-btn" title="Sign Out">
          <LogOut size={16} />
        </button>
      </div>
    </nav>
  );
};

export default Navbar;
