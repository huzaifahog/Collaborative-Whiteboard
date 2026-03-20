import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createBoard } from '../../api/api';
import { Plus, LogOut } from 'lucide-react';

const Dashboard = () => {
  const [boardName, setBoardName] = useState('');
  const [isProtected, setIsProtected] = useState(false);
  const [password, setPassword] = useState('');
  const [creating, setCreating] = useState(false);
  
  const navigate = useNavigate();
  const userStr = localStorage.getItem('user');
  const user = userStr ? JSON.parse(userStr) : null;

  const handleCreateBoard = async (e) => {
    e.preventDefault();
    if (!boardName) return;
    
    setCreating(true);
    try {
      const response = await createBoard(boardName, isProtected, password);
      navigate(`/board/${response.data.id}`);
    } catch (error) {
      alert("Failed to create board.");
    } finally {
      setCreating(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <div>
          <h1>Welcome, {user?.username}</h1>
          <p style={{ color: 'var(--text-muted)' }}>Ready to collaborate?</p>
        </div>
        <button onClick={handleLogout} className="btn" style={{ width: 'auto', background: 'var(--surface)', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <LogOut size={18} /> Logout
        </button>
      </div>

      <div className="board-grid">
        <div className="board-card create-board-card">
          <form onSubmit={handleCreateBoard} style={{ width: '100%', textAlign: 'left' }}>
            <h3 style={{ marginBottom: '1rem', color: 'var(--text)' }}>Create New Board</h3>
            <div className="form-group">
              <input 
                type="text" 
                placeholder="Board Name" 
                value={boardName}
                onChange={(e) => setBoardName(e.target.value)}
                required
              />
            </div>
            <div className="form-group" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <input 
                type="checkbox" 
                id="isProtected"
                checked={isProtected}
                onChange={(e) => setIsProtected(e.target.checked)}
                style={{ width: 'auto' }}
              />
              <label htmlFor="isProtected" style={{ margin: 0, color: 'var(--text)' }}>Password Protect</label>
            </div>
            
            {isProtected && (
               <div className="form-group" style={{ marginTop: '-0.5rem' }}>
                 <input 
                   type="password" 
                   placeholder="Board Password" 
                   value={password}
                   onChange={(e) => setPassword(e.target.value)}
                   required={isProtected}
                 />
               </div>
            )}
            
            <button type="submit" className="btn" disabled={creating} style={{ marginTop: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
              <Plus size={18} /> {creating ? 'Creating...' : 'Create'}
            </button>
          </form>
        </div>

        {/* Note: A real app would map over user.ownedBoardIds here fetching them from backend */}
        
      </div>
    </div>
  );
};

export default Dashboard;
