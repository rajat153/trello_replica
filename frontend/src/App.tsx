import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Trash2, 
  Users, 
  Globe, 
  X, 
  UserPlus, 
  Layout, 
  ArrowRight,
  ClipboardList,
  AlertCircle
} from 'lucide-react';
import { 
  userAPI, 
  boardAPI, 
  listAPI, 
  cardAPI
} from './services/api';
import type { 
  User, 
  Board, 
  Card 
} from './services/api';

export default function App() {
  // Navigation State
  const [selectedBoardId, setSelectedBoardId] = useState<string | null>(null);

  // App Data State
  const [boards, setBoards] = useState<Board[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [currentBoard, setCurrentBoard] = useState<Board | null>(null);
  const [selectedCard, setSelectedCard] = useState<Card | null>(null);

  // UI Load States
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Form inputs - Board Creation
  const [newBoardName, setNewBoardName] = useState('');
  const [newBoardPrivacy, setNewBoardPrivacy] = useState<'PUBLIC' | 'PRIVATE'>('PUBLIC');

  // Form inputs - User Creation
  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');

  // Form inputs - List Creation
  const [newListNames, setNewListNames] = useState<{ [boardId: string]: string }>({});

  // Form inputs - Card Creation (keyed by listId)
  const [newCardNames, setNewCardNames] = useState<{ [listId: string]: string }>({});
  const [newCardDescs, setNewCardDescs] = useState<{ [listId: string]: string }>({});

  // UI Dropdowns & Inline forms
  const [showAddMemberDropdown, setShowAddMemberDropdown] = useState(false);
  const [activeCardCreatorListId, setActiveCardCreatorListId] = useState<string | null>(null);
  const [editingListId, setEditingListId] = useState<string | null>(null);
  const [editingListName, setEditingListName] = useState('');

  // ----------------------------------------------------
  // Initial Page Load
  // ----------------------------------------------------
  useEffect(() => {
    loadDashboardData();
  }, []);

  useEffect(() => {
    if (selectedBoardId) {
      loadBoardDetails(selectedBoardId);
    } else {
      setCurrentBoard(null);
    }
  }, [selectedBoardId]);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const [fetchedBoards, fetchedUsers] = await Promise.all([
        boardAPI.getBoards(),
        userAPI.getUsers()
      ]);
      setBoards(fetchedBoards);
      setUsers(fetchedUsers);
      setErrorMessage(null);
    } catch (err: any) {
      setErrorMessage(err.response?.data?.error || 'Failed to connect to backend api');
    } finally {
      setLoading(false);
    }
  };

  const loadBoardDetails = async (boardId: string) => {
    try {
      setLoading(true);
      const detail = await boardAPI.getBoardById(boardId);
      setCurrentBoard(detail);
      setErrorMessage(null);
    } catch (err: any) {
      setErrorMessage(err.response?.data?.error || 'Failed to load board details');
      setSelectedBoardId(null);
    } finally {
      setLoading(false);
    }
  };

  // Helper to flash error messages
  const triggerError = (msg: string) => {
    setErrorMessage(msg);
    setTimeout(() => setErrorMessage(null), 5000);
  };

  // ----------------------------------------------------
  // User Actions
  // ----------------------------------------------------
  const handleRegisterUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserName.trim() || !newUserEmail.trim()) return;

    try {
      setLoading(true);
      await userAPI.createUser(newUserName, newUserEmail);
      setNewUserName('');
      setNewUserEmail('');
      await loadDashboardData();
    } catch (err: any) {
      triggerError(err.response?.data?.error || 'Email must be unique and properly formatted.');
    } finally {
      setLoading(false);
    }
  };

  // ----------------------------------------------------
  // Board Actions
  // ----------------------------------------------------
  const handleCreateBoard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBoardName.trim()) return;

    try {
      setLoading(true);
      const created = await boardAPI.createBoard(newBoardName, newBoardPrivacy);
      setNewBoardName('');
      setNewBoardPrivacy('PUBLIC');
      await loadDashboardData();
      setSelectedBoardId(created.id); // auto redirect to new board
    } catch (err: any) {
      triggerError(err.response?.data?.error || 'Failed to create board');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateBoardPrivacy = async (privacy: 'PUBLIC' | 'PRIVATE') => {
    if (!currentBoard) return;
    try {
      const updated = await boardAPI.updateBoard(currentBoard.id, undefined, privacy);
      setCurrentBoard({ ...currentBoard, privacy: updated.privacy });
      await loadDashboardData();
    } catch (err: any) {
      triggerError(err.response?.data?.error || 'Failed to update privacy');
    }
  };

  const handleDeleteBoard = async () => {
    if (!currentBoard) return;
    if (!window.confirm('Are you sure you want to delete this Board? All columns and cards inside will be permanently deleted.')) return;

    try {
      setLoading(true);
      await boardAPI.deleteBoard(currentBoard.id);
      setSelectedBoardId(null);
      await loadDashboardData();
    } catch (err: any) {
      triggerError(err.response?.data?.error || 'Failed to delete board');
    } finally {
      setLoading(false);
    }
  };

  const handleAddMemberToBoard = async (userId: string) => {
    if (!currentBoard) return;
    try {
      setLoading(true);
      const updated = await boardAPI.addUserToBoard(currentBoard.id, userId);
      setCurrentBoard({ ...currentBoard, users: updated.users });
      setShowAddMemberDropdown(false);
    } catch (err: any) {
      triggerError(err.response?.data?.error || 'Failed to add user to board');
    } finally {
      setLoading(false);
    }
  };

  // ----------------------------------------------------
  // List (Column) Actions
  // ----------------------------------------------------
  const handleCreateList = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentBoard) return;
    const name = newListNames[currentBoard.id] || '';
    if (!name.trim()) return;

    try {
      setLoading(true);
      await listAPI.createList(currentBoard.id, name);
      setNewListNames({ ...newListNames, [currentBoard.id]: '' });
      await loadBoardDetails(currentBoard.id);
    } catch (err: any) {
      triggerError(err.response?.data?.error || 'Failed to create list');
    } finally {
      setLoading(false);
    }
  };

  const handleStartRenameList = (listId: string, currentName: string) => {
    setEditingListId(listId);
    setEditingListName(currentName);
  };

  const handleRenameListSubmit = async (listId: string) => {
    if (!editingListName.trim() || !currentBoard) return;
    try {
      await listAPI.updateList(listId, editingListName);
      setEditingListId(null);
      await loadBoardDetails(currentBoard.id);
    } catch (err: any) {
      triggerError(err.response?.data?.error || 'Failed to rename list');
    }
  };

  const handleDeleteList = async (listId: string) => {
    if (!currentBoard) return;
    if (!window.confirm('Delete list? All cards in this column will be cascade deleted.')) return;

    try {
      setLoading(true);
      await listAPI.deleteList(listId);
      await loadBoardDetails(currentBoard.id);
    } catch (err: any) {
      triggerError(err.response?.data?.error || 'Failed to delete list');
    } finally {
      setLoading(false);
    }
  };

  // ----------------------------------------------------
  // Card Actions
  // ----------------------------------------------------
  const handleCreateCard = async (listId: string) => {
    if (!currentBoard) return;
    const cardName = newCardNames[listId] || '';
    const cardDesc = newCardDescs[listId] || '';
    if (!cardName.trim()) return;

    try {
      setLoading(true);
      await cardAPI.createCard(listId, cardName, cardDesc);
      setNewCardNames({ ...newCardNames, [listId]: '' });
      setNewCardDescs({ ...newCardDescs, [listId]: '' });
      setActiveCardCreatorListId(null);
      await loadBoardDetails(currentBoard.id);
    } catch (err: any) {
      triggerError(err.response?.data?.error || 'Failed to create card');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenCardModal = async (card: Card) => {
    try {
      const detail = await cardAPI.getCardById(card.id);
      setSelectedCard(detail);
    } catch (err) {
      setSelectedCard(card);
    }
  };

  const handleUpdateCardDetails = async (shouldClose = false) => {
    const actualClose = shouldClose === true;
    if (!selectedCard || !currentBoard) return;
    try {
      const updated = await cardAPI.updateCard(selectedCard.id, selectedCard.name, selectedCard.description);
      if (!actualClose) {
        // Merge values only if we are not closing
        setSelectedCard({ ...selectedCard, name: updated.name, description: updated.description });
      }
      await loadBoardDetails(currentBoard.id);
    } catch (err: any) {
      triggerError(err.response?.data?.error || 'Failed to update card details');
    }
  };

  const handleAssignUserToCard = async (userId: string | null) => {
    if (!selectedCard || !currentBoard) return;
    try {
      const updated = await cardAPI.assignUser(selectedCard.id, userId);
      setSelectedCard({ ...selectedCard, assignedUser: updated.assignedUser });
      await loadBoardDetails(currentBoard.id);
    } catch (err: any) {
      triggerError(err.response?.data?.error || 'Failed to assign user');
    }
  };

  const handleMoveCardList = async (targetListId: string) => {
    if (!selectedCard || !currentBoard) return;
    try {
      const updated = await cardAPI.moveCard(selectedCard.id, targetListId);
      setSelectedCard({ ...selectedCard, list: updated.list });
      await loadBoardDetails(currentBoard.id);
    } catch (err: any) {
      triggerError(err.response?.data?.error || 'Failed to move card');
    }
  };

  const handleDeleteCard = async () => {
    if (!selectedCard || !currentBoard) return;
    if (!window.confirm('Are you sure you want to delete this card?')) return;

    try {
      setLoading(true);
      await cardAPI.deleteCard(selectedCard.id);
      setSelectedCard(null);
      await loadBoardDetails(currentBoard.id);
    } catch (err: any) {
      triggerError(err.response?.data?.error || 'Failed to delete card');
    } finally {
      setLoading(false);
    }
  };

  // Helper avatar generator
  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .slice(0, 2);
  };

  return (
    <div className="app-container">
      {/* Visual background elements */}
      <svg width="0" height="0">
        <defs>
          <linearGradient id="brand-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#818cf8" />
            <stop offset="100%" stopColor="#c084fc" />
          </linearGradient>
        </defs>
      </svg>

      {/* Navigation Bar */}
      <nav className="navbar">
        <div className="navbar-brand" onClick={() => setSelectedBoardId(null)}>
          <Layout size={26} />
          <span>Trello Replica</span>
        </div>
        <div className="navbar-actions">
          {selectedBoardId && (
            <button className="btn btn-secondary" onClick={() => setSelectedBoardId(null)}>
              Back to Dashboard
            </button>
          )}
        </div>
      </nav>

      {/* Global Error Banner */}
      {errorMessage && (
        <div style={{
          position: 'fixed',
          top: '80px',
          right: '20px',
          background: 'rgba(239, 68, 68, 0.95)',
          color: 'white',
          padding: '1rem 1.5rem',
          borderRadius: '8px',
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
          boxShadow: '0 10px 25px rgba(0, 0, 0, 0.4)',
          zIndex: 9999,
          maxWidth: '400px',
          backdropFilter: 'blur(8px)'
        }}>
          <AlertCircle size={20} />
          <span style={{ fontSize: '0.9rem', fontWeight: 550 }}>{errorMessage}</span>
          <button style={{ background: 'transparent', border: 'none', color: 'white', cursor: 'pointer', marginLeft: 'auto' }} onClick={() => setErrorMessage(null)}>
            <X size={16} />
          </button>
        </div>
      )}

      {/* Loading Overlay */}
      {loading && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          height: '3px',
          background: 'linear-gradient(to right, #818cf8, #a78bfa, #f472b6, #818cf8)',
          backgroundSize: '200% auto',
          animation: 'shimmer 1.5s infinite linear',
          zIndex: 9999
        }} />
      )}

      {/* Page Content */}
      <main className="main-content">
        {selectedBoardId === null ? (
          // ====================================================
          // DASHBOARD VIEW
          // ====================================================
          <div className="dashboard-grid">
            {/* Left side: Boards Management */}
            <div>
              <div className="dashboard-section">
                <h2 className="section-title">
                  <ClipboardList size={22} className="color-primary" />
                  Your Boards
                </h2>
                <div className="boards-grid">
                  {boards.map((b) => (
                    <div 
                      key={b.id} 
                      className="board-card"
                      onClick={() => setSelectedBoardId(b.id)}
                    >
                      <div>
                        <h3 className="board-card-title">{b.name}</h3>
                        <span className={`badge ${b.privacy === 'PUBLIC' ? 'badge-public' : 'badge-private'}`}>
                          {b.privacy}
                        </span>
                      </div>
                      <div className="board-card-meta">
                        <span className="board-card-members">
                          <Users size={14} />
                          {b.users.length} member{b.users.length !== 1 ? 's' : ''}
                        </span>
                        <ArrowRight size={16} className="text-muted" />
                      </div>
                    </div>
                  ))}

                  {/* Inline board creator card */}
                  <form onSubmit={handleCreateBoard} className="board-card create-board-inline" style={{ cursor: 'default' }}>
                    <div style={{ width: '100%' }}>
                      <input
                        type="text"
                        placeholder="Create new board..."
                        className="form-input"
                        value={newBoardName}
                        onChange={(e) => setNewBoardName(e.target.value)}
                        style={{ marginBottom: '0.75rem', background: 'rgba(0,0,0,0.2)' }}
                        required
                      />
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <select
                          className="form-select"
                          value={newBoardPrivacy}
                          onChange={(e) => setNewBoardPrivacy(e.target.value as any)}
                          style={{ padding: '0.4rem 2rem 0.4rem 0.8rem', fontSize: '0.8rem', flex: 1 }}
                        >
                          <option value="PUBLIC">PUBLIC</option>
                          <option value="PRIVATE">PRIVATE</option>
                        </select>
                        <button type="submit" className="btn btn-primary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}>
                          Add
                        </button>
                      </div>
                    </div>
                  </form>
                </div>
              </div>
            </div>

            {/* Right side: User Registration & Registry */}
            <div>
              <div className="dashboard-section">
                <h2 className="section-title">
                  <UserPlus size={22} />
                  Add User
                </h2>
                <form onSubmit={handleRegisterUser} style={{ marginBottom: '2rem' }}>
                  <div className="form-group">
                    <label className="form-label">Full Name</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="e.g. John Doe"
                      value={newUserName}
                      onChange={(e) => setNewUserName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email Address</label>
                    <input
                      type="email"
                      className="form-input"
                      placeholder="e.g. john@example.com"
                      value={newUserEmail}
                      onChange={(e) => setNewUserEmail(e.target.value)}
                      required
                    />
                  </div>
                  <button type="submit" className="btn btn-secondary" style={{ width: '100%' }}>
                    Register User
                  </button>
                </form>

                <h3 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Users size={18} />
                  User Directory ({users.length})
                </h3>
                <div className="user-list">
                  {users.length === 0 ? (
                    <div className="empty-state">
                      <Users size={32} />
                      <span className="empty-state-text">No registered users yet.</span>
                    </div>
                  ) : (
                    users.map((u) => (
                      <div key={u.id} className="user-item">
                        <div className="user-info">
                          <div className="user-avatar">{getInitials(u.name)}</div>
                          <div className="user-details">
                            <span className="user-name">{u.name}</span>
                            <span className="user-email">{u.email}</span>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : (
          // ====================================================
          // BOARD DETAIL VIEW
          // ====================================================
          <div>
            {currentBoard ? (
              <>
                {/* Board Header Details */}
                <div className="board-header">
                  <div className="board-header-left">
                    <h1 className="board-title">{currentBoard.name}</h1>
                    <select
                      className="form-select"
                      value={currentBoard.privacy}
                      onChange={(e) => handleUpdateBoardPrivacy(e.target.value as any)}
                      style={{
                        padding: '0.3rem 2rem 0.3rem 0.6rem',
                        fontSize: '0.8rem',
                        width: 'auto',
                        minWidth: '105px',
                        background: 'rgba(255,255,255,0.04)'
                      }}
                    >
                      <option value="PUBLIC">PUBLIC</option>
                      <option value="PRIVATE">PRIVATE</option>
                    </select>
                    <span className="text-muted" style={{ fontSize: '0.8rem', opacity: 0.7 }}>
                      URL: {currentBoard.url}
                    </span>
                  </div>

                  <div className="board-header-right">
                    {/* Members overlap list */}
                    <div className="board-members-manager">
                      <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)' }}>Members:</span>
                      <div className="avatars-overlap">
                        {currentBoard.users.map((u) => (
                          <div 
                            key={u.id} 
                            className="avatar-stack-item"
                            title={`${u.name} (${u.email})`}
                          >
                            {getInitials(u.name)}
                          </div>
                        ))}
                      </div>

                      {/* Dropdown triggers to add board member */}
                      <div className="board-members-dropdown">
                        <button 
                          className="btn btn-secondary btn-icon" 
                          onClick={() => setShowAddMemberDropdown(!showAddMemberDropdown)}
                          style={{ width: '32px', height: '32px', border: '1px dashed rgba(255,255,255,0.2)' }}
                          title="Add Member to Board"
                        >
                          <UserPlus size={14} />
                        </button>
                        {showAddMemberDropdown && (
                          <div className="dropdown-menu">
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem', paddingBottom: '0.5rem', borderBottom: '1px solid var(--border-color)' }}>
                              <span style={{ fontSize: '0.85rem', fontWeight: 700 }}>Add Member</span>
                              <X size={14} style={{ cursor: 'pointer' }} onClick={() => setShowAddMemberDropdown(false)} />
                            </div>
                            {users.filter(u => !currentBoard.users.some(member => member.id === u.id)).length === 0 ? (
                              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textAlign: 'center', padding: '1rem 0' }}>All registered users are already members.</span>
                            ) : (
                              users
                                .filter(u => !currentBoard.users.some(member => member.id === u.id))
                                .map(u => (
                                  <div 
                                    key={u.id} 
                                    className="dropdown-item" 
                                    onClick={() => handleAddMemberToBoard(u.id)}
                                  >
                                    <div className="user-avatar" style={{ width: '26px', height: '26px', fontSize: '0.7rem' }}>
                                      {getInitials(u.name)}
                                    </div>
                                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                                      <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>{u.name}</span>
                                      <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>{u.email}</span>
                                    </div>
                                  </div>
                                ))
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    <button className="btn btn-danger" onClick={handleDeleteBoard}>
                      <Trash2 size={16} />
                      Delete Board
                    </button>
                  </div>
                </div>

                {/* Columns canvas */}
                <div className="board-canvas">
                  {currentBoard.lists.map((list) => (
                    <div key={list.id} className="column-container">
                      {/* Column Header */}
                      <div className="column-header">
                        {editingListId === list.id ? (
                          <input
                            type="text"
                            className="column-title-input"
                            value={editingListName}
                            onChange={(e) => setEditingListName(e.target.value)}
                            onBlur={() => handleRenameListSubmit(list.id)}
                            onKeyDown={(e) => e.key === 'Enter' && handleRenameListSubmit(list.id)}
                            autoFocus
                          />
                        ) : (
                          <span 
                            style={{ fontWeight: 700, fontSize: '0.95rem' }} 
                            onClick={() => handleStartRenameList(list.id, list.name)}
                            title="Click to rename"
                          >
                            {list.name}
                          </span>
                        )}
                        <button className="btn-icon" onClick={() => handleDeleteList(list.id)}>
                          <Trash2 size={13} />
                        </button>
                      </div>

                      {/* Cards list */}
                      <div className="column-cards-list">
                        {list.cards.map((card) => (
                          <div 
                            key={card.id} 
                            className="card-item"
                            onClick={() => handleOpenCardModal(card)}
                          >
                            <h4 className="card-item-title">{card.name}</h4>
                            {card.description && <p className="card-item-desc">{card.description}</p>}
                            
                            <div className="card-item-footer">
                              {card.assignedUser ? (
                                <div 
                                  className="card-assignee-avatar" 
                                  title={`Assigned to: ${card.assignedUser.name}`}
                                >
                                  {getInitials(card.assignedUser.name)}
                                </div>
                              ) : (
                                <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>unassigned</span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Column Footer: Card creation */}
                      <div className="column-footer">
                        {activeCardCreatorListId === list.id ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                            <input
                              type="text"
                              className="form-input"
                              placeholder="Card Title"
                              value={newCardNames[list.id] || ''}
                              onChange={(e) => setNewCardNames({ ...newCardNames, [list.id]: e.target.value })}
                              style={{ padding: '0.4rem 0.6rem', fontSize: '0.85rem' }}
                              autoFocus
                            />
                            <textarea
                              className="form-input"
                              placeholder="Description (optional)"
                              value={newCardDescs[list.id] || ''}
                              onChange={(e) => setNewCardDescs({ ...newCardDescs, [list.id]: e.target.value })}
                              style={{ padding: '0.4rem 0.6rem', fontSize: '0.85rem', minHeight: '50px', resize: 'vertical' }}
                            />
                            <div style={{ display: 'flex', gap: '0.4rem', justifyContent: 'flex-end' }}>
                              <button className="btn btn-secondary" onClick={() => setActiveCardCreatorListId(null)} style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem' }}>
                                Cancel
                              </button>
                              <button className="btn btn-primary" onClick={() => handleCreateCard(list.id)} style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem' }}>
                                Add Card
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button 
                            className="add-card-btn" 
                            onClick={() => setActiveCardCreatorListId(list.id)}
                          >
                            <Plus size={14} />
                            Add Card
                          </button>
                        )}
                      </div>
                    </div>
                  ))}

                  {/* Add List input box */}
                  <div className="add-column-box">
                    <form onSubmit={handleCreateList}>
                      <input
                        type="text"
                        className="form-input"
                        placeholder="Add sub-project list..."
                        value={newListNames[currentBoard.id] || ''}
                        onChange={(e) => setNewListNames({ ...newListNames, [currentBoard.id]: e.target.value })}
                        style={{ marginBottom: '0.5rem', background: 'rgba(0,0,0,0.2)', fontSize: '0.85rem' }}
                        required
                      />
                      <button type="submit" className="btn btn-secondary" style={{ width: '100%', fontSize: '0.8rem', padding: '0.4rem' }}>
                        <Plus size={14} />
                        Add Column
                      </button>
                    </form>
                  </div>
                </div>
              </>
            ) : (
              <div className="empty-state">
                <Globe size={48} />
                <span className="empty-state-text">Loading board...</span>
              </div>
            )}
          </div>
        )}
      </main>

      {/* ====================================================
          CARD DETAIL MODAL
          ==================================================== */}
      {selectedCard && currentBoard && (
        <div className="modal-overlay" onClick={() => { setSelectedCard(null); handleUpdateCardDetails(true); }}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div style={{ width: '85%' }}>
                <input
                  type="text"
                  className="form-input"
                  value={selectedCard.name}
                  onChange={(e) => setSelectedCard({ ...selectedCard, name: e.target.value })}
                  style={{
                    fontSize: '1.25rem',
                    fontWeight: 700,
                    border: '1px solid transparent',
                    background: 'transparent',
                    padding: '0.2rem 0.5rem'
                  }}
                  onBlur={() => handleUpdateCardDetails()}
                />
              </div>
              <button 
                className="modal-close" 
                onClick={() => { setSelectedCard(null); handleUpdateCardDetails(true); }}
              >
                <X size={20} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              {/* Description */}
              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label">Description</label>
                <textarea
                  className="form-input"
                  value={selectedCard.description}
                  onChange={(e) => setSelectedCard({ ...selectedCard, description: e.target.value })}
                  placeholder="Add detailed task notes here..."
                  style={{ minHeight: '100px', resize: 'vertical', fontSize: '0.9rem' }}
                  onBlur={() => handleUpdateCardDetails()}
                />
              </div>

              {/* Assign and unassign member */}
              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label">Assignee (Must be a member of this Board)</label>
                <select
                  className="form-select"
                  value={selectedCard.assignedUser ? selectedCard.assignedUser.id : ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    handleAssignUserToCard(val === '' ? null : val);
                  }}
                >
                  <option value="">unassigned</option>
                  {currentBoard.users.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.name} ({member.email})
                    </option>
                  ))}
                </select>
              </div>

              {/* Move list */}
              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label">Move to List Column</label>
                <select
                  className="form-select"
                  value={selectedCard.list}
                  onChange={(e) => handleMoveCardList(e.target.value)}
                >
                  {currentBoard.lists.map((list) => (
                    <option key={list.id} value={list.id}>
                      {list.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="modal-footer">
              <button 
                className="btn btn-secondary" 
                onClick={() => { setSelectedCard(null); handleUpdateCardDetails(true); }}
              >
                Close & Save
              </button>
              <button className="btn btn-danger" onClick={handleDeleteCard}>
                <Trash2 size={14} />
                Delete Card
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
