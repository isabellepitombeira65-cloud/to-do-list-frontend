import { useEffect, useMemo, useState } from 'react';
import {
  Plus, Search, Check, Trash2, Pencil, X, ListTodo,
  Circle, CheckCircle2, RefreshCw
} from 'lucide-react';
import './App.css';

const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

async function apiRequest(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(data?.error || 'Não foi possível realizar a operação.');
  }

  return data;
}

function App() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  async function loadTasks() {
    setLoading(true);
    setError('');

    try {
      const data = await apiRequest('/api/tasks');
      setTasks(data);
    } catch (err) {
      setError(err.message || 'Erro ao carregar tarefas.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTasks();
  }, []);

  const completedCount = tasks.filter(task => task.completed).length;
  const pendingCount = tasks.filter(task => !task.completed).length;

  const filteredTasks = useMemo(() => {
    return tasks.filter(task => {
      const matchesFilter =
        filter === 'all' ||
        (filter === 'pending' && !task.completed) ||
        (filter === 'completed' && task.completed);

      const matchesSearch =
        task.title.toLowerCase().includes(search.toLowerCase()) ||
        (task.description || '').toLowerCase().includes(search.toLowerCase());

      return matchesFilter && matchesSearch;
    });
  }, [tasks, filter, search]);

  function openNewTask() {
    setEditingTask(null);
    setTitle('');
    setDescription('');
    setModalOpen(true);
  }

  function openEditTask(task) {
    setEditingTask(task);
    setTitle(task.title);
    setDescription(task.description || '');
    setModalOpen(true);
  }

  function closeModal() {
    setModalOpen(false);
    setEditingTask(null);
    setTitle('');
    setDescription('');
  }

  async function saveTask(e) {
    e.preventDefault();

    if (!title.trim()) return;

    setSaving(true);
    setError('');

    try {
      if (editingTask) {
        const updated = await apiRequest(`/api/tasks/${editingTask.id}`, {
          method: 'PUT',
          body: JSON.stringify({
            title: title.trim(),
            description: description.trim()
          })
        });

        setTasks(prev =>
          prev.map(task => task.id === editingTask.id ? updated : task)
        );
      } else {
        const created = await apiRequest('/api/tasks', {
          method: 'POST',
          body: JSON.stringify({
            title: title.trim(),
            description: description.trim()
          })
        });

        setTasks(prev => [created, ...prev]);
      }

      closeModal();
    } catch (err) {
      setError(err.message || 'Não foi possível salvar a tarefa.');
    } finally {
      setSaving(false);
    }
  }

  async function toggleTask(task) {
    setError('');

    try {
      const updated = await apiRequest(`/api/tasks/${task.id}`, {
        method: 'PUT',
        body: JSON.stringify({ completed: !task.completed })
      });

      setTasks(prev =>
        prev.map(item => item.id === task.id ? updated : item)
      );
    } catch (err) {
      setError(err.message || 'Não foi possível atualizar a tarefa.');
    }
  }

  async function deleteTask(id) {
    const confirmed = window.confirm('Deseja realmente excluir esta tarefa?');

    if (!confirmed) return;

    setError('');

    try {
      await apiRequest(`/api/tasks/${id}`, {
        method: 'DELETE'
      });

      setTasks(prev => prev.filter(task => task.id !== id));
    } catch (err) {
      setError(err.message || 'Não foi possível excluir a tarefa.');
    }
  }

  const filters = [
    { id: 'all', label: 'Todas', count: tasks.length },
    { id: 'pending', label: 'Pendentes', count: pendingCount },
    { id: 'completed', label: 'Concluídas', count: completedCount }
  ];

  return (
    <div className="todo-app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">
            <ListTodo size={23} />
          </div>
          <div>
            <h1>To-do List</h1>
            <span>Organize seu dia</span>
          </div>
        </div>

        <div className="sidebar-section">
          <span className="sidebar-label">MENU</span>

          <button
            className={`sidebar-link ${filter === 'all' ? 'active' : ''}`}
            onClick={() => setFilter('all')}
          >
            <ListTodo size={19} />
            <span>Minhas tarefas</span>
          </button>

          <button
            className={`sidebar-link ${filter === 'pending' ? 'active' : ''}`}
            onClick={() => setFilter('pending')}
          >
            <Circle size={19} />
            <span>Pendentes</span>
          </button>

          <button
            className={`sidebar-link ${filter === 'completed' ? 'active' : ''}`}
            onClick={() => setFilter('completed')}
          >
            <CheckCircle2 size={19} />
            <span>Concluídas</span>
          </button>
        </div>

        <div className="sidebar-bottom">
          <div className="sidebar-note">
            <div className="note-icon">✦</div>
            <strong>Um passo de cada vez.</strong>
            <p>Pequenas tarefas também são grandes conquistas.</p>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb">
            <span>Workspace</span>
            <span className="breadcrumb-separator">/</span>
            <strong>Minhas tarefas</strong>
          </div>

          <button className="refresh-button" onClick={loadTasks} title="Atualizar tarefas">
            <RefreshCw size={17} />
          </button>
        </header>

        <section className="dashboard">
          <div className="welcome-section">
            <div>
              <span className="eyebrow">SEU ESPAÇO DE ORGANIZAÇÃO</span>
              <h2>Organize suas ideias.</h2>
              <p>Planeje, acompanhe e conclua suas tarefas no seu ritmo.</p>
            </div>

            <button className="add-task-button" onClick={openNewTask}>
              <Plus size={19} />
              Nova tarefa
            </button>
          </div>

          <div className="stats-grid">
            <div className="stat-card total-card">
              <div className="stat-top">
                <span>Total de tarefas</span>
                <div className="stat-icon purple">
                  <ListTodo size={19} />
                </div>
              </div>
              <strong>{tasks.length}</strong>
              <span className="stat-caption">Tarefas cadastradas</span>
            </div>

            <div className="stat-card pending-card">
              <div className="stat-top">
                <span>Pendentes</span>
                <div className="stat-icon orange">
                  <Circle size={19} />
                </div>
              </div>
              <strong>{pendingCount}</strong>
              <span className="stat-caption">Ainda para fazer</span>
            </div>

            <div className="stat-card completed-card">
              <div className="stat-top">
                <span>Concluídas</span>
                <div className="stat-icon green">
                  <CheckCircle2 size={19} />
                </div>
              </div>
              <strong>{completedCount}</strong>
              <span className="stat-caption">Tarefas finalizadas</span>
            </div>
          </div>

          <section className="tasks-panel">
            <div className="tasks-panel-header">
              <div>
                <h3>Lista de tarefas</h3>
                <p>Acompanhe tudo o que precisa fazer.</p>
              </div>

              <div className="search-box">
                <Search size={17} />
                <input
                  type="text"
                  placeholder="Buscar tarefa..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
                {search && (
                  <button onClick={() => setSearch('')} title="Limpar busca">
                    <X size={15} />
                  </button>
                )}
              </div>
            </div>

            <div className="task-filters">
              {filters.map(item => (
                <button
                  key={item.id}
                  className={`filter-button ${filter === item.id ? 'selected' : ''}`}
                  onClick={() => setFilter(item.id)}
                >
                  {item.label}
                  <span className="filter-count">{item.count}</span>
                </button>
              ))}
            </div>

            {error && (
              <div className="error-message">
                <span>{error}</span>
                <button onClick={() => setError('')}>
                  <X size={16} />
                </button>
              </div>
            )}

            {loading ? (
              <div className="loading-state">
                <RefreshCw className="loading-icon" size={25} />
                <p>Carregando tarefas...</p>
              </div>
            ) : filteredTasks.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">
                  <ListTodo size={30} />
                </div>
                <h4>
                  {search
                    ? 'Nenhuma tarefa encontrada'
                    : filter === 'completed'
                      ? 'Nenhuma tarefa concluída'
                      : filter === 'pending'
                        ? 'Você não tem tarefas pendentes'
                        : 'Sua lista está vazia'}
                </h4>
                <p>
                  {search
                    ? 'Tente buscar por outro termo.'
                    : 'Adicione uma tarefa para começar a organizar seu dia.'}
                </p>

                {!search && filter === 'all' && (
                  <button className="empty-add-button" onClick={openNewTask}>
                    <Plus size={17} />
                    Adicionar tarefa
                  </button>
                )}
              </div>
            ) : (
              <div className="task-list">
                {filteredTasks.map(task => (
                  <article
                    className={`task-item ${task.completed ? 'task-done' : ''}`}
                    key={task.id}
                  >
                    <button
                      className={`task-check ${task.completed ? 'checked' : ''}`}
                      onClick={() => toggleTask(task)}
                      title={task.completed ? 'Desmarcar tarefa' : 'Concluir tarefa'}
                    >
                      {task.completed && <Check size={16} />}
                    </button>

                    <div className="task-info">
                      <h4>{task.title}</h4>
                      {task.description && <p>{task.description}</p>}
                      <span className={`task-status ${task.completed ? 'status-done' : 'status-pending'}`}>
                        {task.completed ? 'Concluída' : 'Pendente'}
                      </span>
                    </div>

                    <div className="task-actions">
                      <button
                        onClick={() => openEditTask(task)}
                        title="Editar tarefa"
                        className="action-button"
                      >
                        <Pencil size={17} />
                      </button>
                      <button
                        onClick={() => deleteTask(task.id)}
                        title="Excluir tarefa"
                        className="action-button delete-action"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          <footer className="dashboard-footer">
            <span>To-do List · Organização diária</span>
            <span>{completedCount} de {tasks.length} concluídas</span>
          </footer>
        </section>
      </main>

      {modalOpen && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="task-modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h3>{editingTask ? 'Editar tarefa' : 'Nova tarefa'}</h3>
                <p>Preencha os detalhes abaixo.</p>
              </div>

              <button className="modal-close" onClick={closeModal}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={saveTask}>
              <label htmlFor="task-title">Título</label>
              <input
                id="task-title"
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder="Ex: Estudar React"
                required
                autoFocus
                maxLength={150}
              />

              <label htmlFor="task-description">Descrição <span>(opcional)</span></label>
              <textarea
                id="task-description"
                value={description}
                onChange={e => setDescription(e.target.value)}
                placeholder="Adicione detalhes sobre esta tarefa..."
                rows={4}
              />

              <div className="modal-actions">
                <button type="button" className="cancel-button" onClick={closeModal}>
                  Cancelar
                </button>
                <button type="submit" className="save-button" disabled={saving || !title.trim()}>
                  {saving ? 'Salvando...' : editingTask ? 'Salvar alterações' : 'Criar tarefa'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;