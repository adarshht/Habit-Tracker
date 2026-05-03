import { useState, useEffect } from 'react';

// --- Helpers ---
function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

function weekData() {
  const now = new Date(), keys = [], labels = [];
  const DAY = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now); d.setDate(now.getDate() - i);
    keys.push(`${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`);
    labels.push(DAY[d.getDay()]);
  }
  return { keys, labels };
}

function formatDate(str) {
  const [y, m, d] = str.split('-');
  return new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function getStreak(h) {
  let s = 0, now = new Date();
  for (let i = 0; i < 365; i++) {
    const d = new Date(now); d.setDate(now.getDate() - i);
    const k = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
    if (h.done[k]) s++; else break;
  }
  return s;
}

const PRI = { high: 'High', med: 'Medium', low: 'Low' };

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api";

function App() {
  const [habits, setHabits] = useState([]);
  const [todos, setTodos] = useState([]);
  const [activeTab, setActiveTab] = useState('habits');
  const [todoFilter, setTodoFilter] = useState('all');

  // Input states
  const [newHabitName, setNewHabitName] = useState('');
  const [newHabitIcon, setNewHabitIcon] = useState('🏃');
  const [newTodoText, setNewTodoText] = useState('');
  const [newTodoPriority, setNewTodoPriority] = useState('med');
  const [newTodoCat, setNewTodoCat] = useState('Work');

  useEffect(() => {
    fetchHabits();
    fetchTodos();
  }, []);

  const fetchHabits = async () => {
    try {
      const res = await fetch(`${API_BASE}/habits`);
      if (res.ok) setHabits(await res.json());
    } catch (e) { console.error("Could not fetch habits", e); }
  };

  const fetchTodos = async () => {
    try {
      const res = await fetch(`${API_BASE}/tasks`);
      if (res.ok) setTodos(await res.json());
    } catch (e) { console.error("Could not fetch tasks", e); }
  };

  // --- Habit Handlers ---
  const addHabit = async () => {
    if (!newHabitName.trim()) return;
    try {
      const res = await fetch(`${API_BASE}/habits`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newHabitName.trim(), icon: newHabitIcon, done: {} })
      });
      if (res.ok) {
        setNewHabitName('');
        fetchHabits();
      }
    } catch (e) { console.error("Could not add habit", e); }
  };

  const toggleHabitDay = async (habit, dateKey) => {
    const newDoneState = !habit.done[dateKey];
    try {
      const res = await fetch(`${API_BASE}/habits/${habit.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ done: { [dateKey]: newDoneState } })
      });
      if (res.ok) fetchHabits();
    } catch (e) { console.error("Could not update habit", e); }
  };

  const deleteHabit = async (id) => {
    try {
      const res = await fetch(`${API_BASE}/habits/${id}`, { method: 'DELETE' });
      if (res.ok) fetchHabits();
    } catch (e) { console.error("Could not delete habit", e); }
  };

  // --- Todo Handlers ---
  const addTodo = async () => {
    if (!newTodoText.trim()) return;
    try {
      const res = await fetch(`${API_BASE}/tasks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: newTodoText.trim(),
          priority: newTodoPriority,
          cat: newTodoCat,
          done: false,
          date: todayKey()
        })
      });
      if (res.ok) {
        setNewTodoText('');
        fetchTodos();
      }
    } catch (e) { console.error("Could not add task", e); }
  };

  const toggleTodo = async (todo) => {
    try {
      const res = await fetch(`${API_BASE}/tasks/${todo.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ done: !todo.done })
      });
      if (res.ok) fetchTodos();
    } catch (e) { console.error("Could not toggle task", e); }
  };

  const deleteTodo = async (id) => {
    try {
      const res = await fetch(`${API_BASE}/tasks/${id}`, { method: 'DELETE' });
      if (res.ok) fetchTodos();
    } catch (e) { console.error("Could not delete task", e); }
  };

  // --- Derived State ---
  const bestStreakVal = habits.reduce((m, h) => Math.max(m, getStreak(h)), 0);
  const todayK = todayKey();
  const doneToday = habits.filter(h => h.done[todayK]).length;
  const pendingTasks = todos.filter(t => !t.done);
  const doneTasks = todos.filter(t => t.done).length;
  const taskPct = todos.length ? Math.round(doneTasks / todos.length * 100) : 0;

  let filteredTodos = todos;
  if (todoFilter === 'active') filteredTodos = todos.filter(t => !t.done);
  else if (todoFilter === 'done') filteredTodos = todos.filter(t => t.done);
  else if (todoFilter === 'high') filteredTodos = todos.filter(t => t.priority === 'high' && !t.done);
  else if (todoFilter === 'work') filteredTodos = todos.filter(t => t.cat === 'Work' && !t.done);
  else if (todoFilter === 'personal') filteredTodos = todos.filter(t => t.cat === 'Personal' && !t.done);

  const { keys: weekKeys, labels: weekLabels } = weekData();

  return (
    <div className="app">
      {/* Header */}
      <div className="header">
        <div className="header-left">
          <h1>daily<span>.</span></h1>
          <div className="header-date">
            {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </div>
        </div>
        <div className="header-right">
          <div className="streak-pill">
            <span className="streak-fire">🔥</span>
            <span>{bestStreakVal}</span> day streak
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Habits Today</div>
          <div className="stat-value">{doneToday}</div>
          <div className="stat-sub">of {habits.length} complete</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Best Streak</div>
          <div className="stat-value">{bestStreakVal}</div>
          <div className="stat-sub">days</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Tasks Pending</div>
          <div className="stat-value">{pendingTasks.length}</div>
          <div className="stat-sub">remaining</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Tasks Done</div>
          <div className="stat-value">{doneTasks}</div>
          <div className="stat-sub">{taskPct}% complete</div>
        </div>
      </div>

      {/* Tabs */}
      <div className="tabs-bar">
        <button className={`tab-btn ${activeTab === 'habits' ? 'active' : ''}`} onClick={() => setActiveTab('habits')}>
          Habits <span className="tab-count">{habits.length}</span>
        </button>
        <button className={`tab-btn ${activeTab === 'todos' ? 'active' : ''}`} onClick={() => setActiveTab('todos')}>
          Tasks <span className="tab-count">{pendingTasks.length}</span>
        </button>
        <button className={`tab-btn ${activeTab === 'overview' ? 'active' : ''}`} onClick={() => setActiveTab('overview')}>
          Overview
        </button>
      </div>

      {/* Habits Panel */}
      {activeTab === 'habits' && (
        <div className="panel active">
          <div className="add-row">
            <input
              placeholder="Add a new habit..."
              value={newHabitName}
              onChange={e => setNewHabitName(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && addHabit()}
            />
            <select value={newHabitIcon} onChange={e => setNewHabitIcon(e.target.value)}>
              <option value="🏃">🏃 Exercise</option>
              <option value="📚">📚 Reading</option>
              <option value="💧">💧 Hydration</option>
              <option value="🧘">🧘 Meditate</option>
              <option value="😴">😴 Sleep early</option>
              <option value="🥗">🥗 Eat well</option>
              <option value="✍️">✍️ Journal</option>
              <option value="💊">💊 Meds / Vitamins</option>
              <option value="🚶">🚶 Walk</option>
              <option value="🎯">🎯 Focus work</option>
              <option value="🛁">🛁 Self-care</option>
              <option value="📵">📵 No screens</option>
            </select>
            <button className="add-btn" onClick={addHabit}>+ Add Habit</button>
          </div>
          <div className="habits-container">
            {habits.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">🌱</div>
                <div className="empty-msg">No habits yet — add your first one above.</div>
              </div>
            ) : (
              habits.map(h => {
                const streak = getStreak(h);
                return (
                  <div key={h.id} className="habit-card">
                    <div className="habit-emoji">{h.icon}</div>
                    <div className="habit-info">
                      <div className="habit-name">{h.name}</div>
                      <div className="habit-meta">
                        {streak > 0 ? (
                          <span className="streak-badge">🔥 {streak}d</span>
                        ) : (
                          <span style={{ color: 'var(--text3)', fontSize: '11px' }}>Start today!</span>
                        )}
                      </div>
                    </div>
                    <div className="week-grid">
                      {weekKeys.map((k, i) => {
                        const done = h.done[k];
                        const isToday = k === todayK;
                        return (
                          <div key={k} className="week-col">
                            <div
                              className={`day-dot ${done ? 'done' : ''} ${isToday && !done ? 'today-dot' : ''}`}
                              onClick={() => toggleHabitDay(h, k)}
                              title={isToday ? 'Today' : formatDate(k)}
                            >
                              {done ? '✓' : (isToday ? '·' : '')}
                            </div>
                            <div className="day-lbl">{weekLabels[i]}</div>
                          </div>
                        );
                      })}
                    </div>
                    <button className="del-btn" onClick={() => deleteHabit(h.id)} title="Delete habit">×</button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Todos Panel */}
      {activeTab === 'todos' && (
        <div className="panel active">
          <div className="add-row" style={{ flexWrap: 'wrap' }}>
            <input
              placeholder="Add a new task..."
              style={{ minWidth: '200px' }}
              value={newTodoText}
              onChange={e => setNewTodoText(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && addTodo()}
            />
            <select value={newTodoPriority} onChange={e => setNewTodoPriority(e.target.value)}>
              <option value="high">🔴 High priority</option>
              <option value="med">🟡 Medium</option>
              <option value="low">🔵 Low priority</option>
            </select>
            <select value={newTodoCat} onChange={e => setNewTodoCat(e.target.value)}>
              <option value="Work">💼 Work</option>
              <option value="Personal">🏠 Personal</option>
              <option value="Health">❤️ Health</option>
              <option value="Study">📖 Study</option>
              <option value="Other">📌 Other</option>
            </select>
            <button className="add-btn" onClick={addTodo}>+ Add Task</button>
          </div>
          <div className="filter-row">
            {['all', 'active', 'done', 'high', 'work', 'personal'].map(f => (
              <button
                key={f}
                className={`filter-chip ${todoFilter === f ? 'on' : ''}`}
                onClick={() => setTodoFilter(f)}
              >
                {f.charAt(0).toUpperCase() + f.slice(1)}
              </button>
            ))}
          </div>
          <div className="todos-container">
            {filteredTodos.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">✅</div>
                <div className="empty-msg">Nothing here — all clear!</div>
              </div>
            ) : (
              filteredTodos.map(t => (
                <div key={t.id} className={`todo-item ${t.done ? 'completed' : ''}`}>
                  <div className={`check-ring ${t.done ? 'checked' : ''}`} onClick={() => toggleTodo(t)}></div>
                  <div className="todo-body">
                    <div className={`todo-text ${t.done ? 'striked' : ''}`}>{t.text}</div>
                    <div className="todo-meta-row">
                      <span className="cat-tag">{t.cat}</span>
                      <span className="todo-date">{formatDate(t.date)}</span>
                    </div>
                  </div>
                  <span className={`pri-badge pri-${t.priority}`}>{PRI[t.priority]}</span>
                  <button className="del-btn" onClick={() => deleteTodo(t.id)} title="Delete task">×</button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Overview Panel */}
      {activeTab === 'overview' && (
        <div className="panel active">
          <div className="ov-section">
            <div className="ov-title">Today's habit progress</div>
            <div>
              {habits.length === 0 ? (
                <div className="empty-state" style={{ padding: '1.5rem' }}>
                  <div className="empty-msg">No habits yet.</div>
                </div>
              ) : (
                habits.map(h => {
                  const streak = getStreak(h);
                  const done = h.done[todayK];
                  const pct = Math.min(streak * 14, 100);
                  return (
                    <div key={h.id} className="ov-habit-row">
                      <div style={{ fontSize: '22px' }}>{h.icon}</div>
                      <div className="ov-bar-wrap">
                        <div className="ov-bar-label">{h.name}<span>{streak}d streak</span></div>
                        <div className="bar-track">
                          <div className="bar-fill" style={{ width: `${pct}%` }}></div>
                        </div>
                      </div>
                      <span className={`done-badge ${done ? 'done-yes' : 'done-no'}`}>
                        {done ? 'Done' : 'Pending'}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>
          <div className="ov-section">
            <div className="ov-title">Pending tasks</div>
            <div>
              {pendingTasks.length === 0 ? (
                <div className="empty-state" style={{ padding: '1.5rem' }}>
                  <div className="empty-icon">🎉</div>
                  <div className="empty-msg">All tasks complete!</div>
                </div>
              ) : (
                [...pendingTasks]
                  .sort((a, b) => (a.priority === 'high' ? 0 : a.priority === 'med' ? 1 : 2) - (b.priority === 'high' ? 0 : b.priority === 'med' ? 1 : 2))
                  .slice(0, 8)
                  .map(t => (
                    <div key={t.id} className="ov-habit-row">
                      <div className="todo-body" style={{ flex: 1 }}>
                        <div style={{ fontSize: '14px', color: 'var(--text)' }}>{t.text}</div>
                        <div className="todo-meta-row"><span className="cat-tag">{t.cat}</span></div>
                      </div>
                      <span className={`pri-badge pri-${t.priority}`}>{PRI[t.priority]}</span>
                    </div>
                  ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
