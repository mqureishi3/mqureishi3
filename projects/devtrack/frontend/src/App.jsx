import React, { useEffect, useMemo, useState } from "react";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const emptyForms = { project: { name: "", description: "", clientName: "", members: [] }, task: { title: "", projectId: "", assignedTo: "" }, client: { name: "", company: "", email: "" } };

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem("devtrack_token") || "");
  const [user, setUser] = useState(null);
  const [mode, setMode] = useState("login");
  const [auth, setAuth] = useState({ name: "", email: "", password: "" });
  const [tab, setTab] = useState("Overview");
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [clients, setClients] = useState([]);
  const [users, setUsers] = useState([]);
  const [forms, setForms] = useState(emptyForms);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  async function request(path, options = {}) {
    const response = await fetch(API + path, {
      ...options,
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options.headers }
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.message || "Request failed.");
    return data;
  }

  async function loadWorkspace() {
    const [p, t, c] = await Promise.all([request("/projects"), request("/tasks"), request("/clients")]);
    setProjects(p.items || []);
    setTasks(t.items || []);
    setClients(c.items || []);
  }

  useEffect(() => {
    if (!token) return;
    request("/auth/me").then(data => setUser(data.user)).then(loadWorkspace).catch(() => {
      localStorage.removeItem("devtrack_token"); setToken(""); setUser(null);
    });
  }, [token]);

  useEffect(() => {
    if (!token || user?.role !== "admin") { setUsers([]); return; }
    request("/users").then(data => setUsers(data.items || [])).catch(error => setNotice(error.message));
  }, [token, user?.role]);

  const stats = useMemo(() => ({
    projects: projects.length,
    active: projects.filter(p => p.status === "active").length,
    openTasks: tasks.filter(t => t.status !== "done").length,
    clients: clients.length
  }), [projects, tasks, clients]);

  async function submitAuth(event) {
    event.preventDefault(); setBusy(true); setNotice("");
    try {
      const data = await request("/auth/" + mode, { method: "POST", body: JSON.stringify(auth) });
      localStorage.setItem("devtrack_token", data.token); setToken(data.token); setUser(data.user);
      setNotice("Welcome to DevTrack.");
    } catch (error) { setNotice(error.message); }
    finally { setBusy(false); }
  }

  function logout() {
    localStorage.removeItem("devtrack_token"); setToken(""); setUser(null);
    setProjects([]); setTasks([]); setClients([]); setUsers([]); setNotice("");
  }

  async function createItem(type, event) {
    event.preventDefault(); setBusy(true); setNotice("");
    try {
      const body = forms[type];
      const path = type === "project" ? "/projects" : type === "task" ? "/tasks" : "/clients";
      await request(path, { method: "POST", body: JSON.stringify(body) });
      setForms(current => ({ ...current, [type]: emptyForms[type] }));
      await loadWorkspace(); setNotice(`${type[0].toUpperCase() + type.slice(1)} created successfully.`);
    } catch (error) { setNotice(error.message); }
    finally { setBusy(false); }
  }

  async function updateProject(project, changes) {
    try { await request("/projects/" + project._id, { method: "PATCH", body: JSON.stringify(changes) }); await loadWorkspace(); }
    catch (error) { setNotice(error.message); }
  }

  async function deleteProject(project) {
    if (!window.confirm("Delete this project and all its tasks?")) return;
    try { await request("/projects/" + project._id, { method: "DELETE" }); await loadWorkspace(); setNotice("Project deleted."); }
    catch (error) { setNotice(error.message); }
  }

  async function updateTask(task, status) {
    try { await request("/tasks/" + task._id, { method: "PATCH", body: JSON.stringify({ status }) }); await loadWorkspace(); }
    catch (error) { setNotice(error.message); }
  }

  const selectedProject = projects.find(project => project._id === forms.task.projectId);

  if (!token || !user) return (
    <main className="auth-shell">
      <section className="auth-card">
        <div className="brand-mark">D</div>
        <p className="eyebrow">PROJECT WORKSPACE</p>
        <h1>{mode === "login" ? "Welcome back." : "Create your workspace account."}</h1>
        <p className="muted">Keep projects, clients and tasks moving in one place.</p>
        <form onSubmit={submitAuth} className="stack">
          {mode === "register" && <label>Full name<input required value={auth.name} onChange={e => setAuth({ ...auth, name: e.target.value })} placeholder="Your name" /></label>}
          <label>Email address<input required type="email" value={auth.email} onChange={e => setAuth({ ...auth, email: e.target.value })} placeholder="you@example.com" /></label>
          <label>Password<input required minLength="8" type="password" value={auth.password} onChange={e => setAuth({ ...auth, password: e.target.value })} placeholder="At least 8 characters" /></label>
          <button disabled={busy}>{busy ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}</button>
        </form>
        {notice && <p className="notice">{notice}</p>}
        <p className="switch-mode">{mode === "login" ? "New to DevTrack?" : "Already have an account?"} <button className="text-button" onClick={() => setMode(mode === "login" ? "register" : "login")}>{mode === "login" ? "Create an account" : "Sign in"}</button></p>
      </section>
    </main>
  );

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand"><span className="brand-mark small">D</span><span>devtrack</span></div>
        <p className="side-label">WORKSPACE</p>
        {["Overview", "Projects", "Tasks", "Clients"].map(item => <button key={item} className={tab === item ? "nav-item active" : "nav-item"} onClick={() => setTab(item)}>{item}</button>)}
        <div className="sidebar-bottom"><div className="avatar">{user.name?.slice(0, 1).toUpperCase()}</div><div><strong>{user.name}</strong><small>{user.role}</small></div><button className="logout" onClick={logout}>↗</button></div>
      </aside>
      <main className="main-area">
        <header className="topbar"><div><p className="eyebrow">YOUR WORKSPACE</p><h1>{tab}</h1></div><div className="top-user"> <span className="online-dot"></span> {user.email}</div></header>
        {notice && <div className="notice banner">{notice}<button onClick={() => setNotice("")}>×</button></div>}
        {tab === "Overview" && <>
          <section className="welcome-panel"><div><p className="eyebrow light">OVERVIEW</p><h2>Make progress visible.</h2><p>One clear view of your projects and the work behind them.</p></div><div className="welcome-symbol">↗</div></section>
          <section className="stat-grid">
            <Stat label="Total projects" value={stats.projects} detail="In your workspace" />
            <Stat label="Active projects" value={stats.active} detail="Currently moving" />
            <Stat label="Open tasks" value={stats.openTasks} detail="Still to complete" />
            <Stat label="Clients" value={stats.clients} detail="Relationships tracked" />
          </section>
          <section className="panel"><div className="panel-heading"><div><p className="eyebrow">LATEST ACTIVITY</p><h2>Recent tasks</h2></div><button className="subtle-button" onClick={() => setTab("Tasks")}>View all</button></div><TaskList tasks={tasks.slice(0, 5)} onStatus={updateTask} /></section>
        </>}
        {tab === "Projects" && <><section className="panel"><div className="panel-heading"><div><p className="eyebrow">PORTFOLIO</p><h2>Your projects</h2></div><span className="count">{projects.length} total</span></div>{projects.length ? <div className="card-grid">{projects.map(p => <article className="item-card" key={p._id}><div className="item-top"><span className="project-icon">▦</span><span className={`status ${p.status}`}>{p.status}</span></div><h3>{p.name}</h3><p>{p.description || "No description added yet."}</p><small>{p.clientName || "No client"} · {p.members?.length || 0} members</small><div className="card-actions">{(user.role === "admin" || p.createdBy?.id === user.id || p.createdBy?._id === user.id) && <select aria-label={"Status for " + p.name} value={p.status} onChange={e => updateProject(p, { status: e.target.value })}><option value="planned">Planned</option><option value="active">Active</option><option value="on-hold">On hold</option><option value="completed">Completed</option></select>}{user.role === "admin" && <select multiple aria-label={"Members for " + p.name} value={(p.members || []).map(member => member._id || member.id)} onChange={e => updateProject(p, { members: Array.from(e.target.selectedOptions, option => option.value) })}>{users.filter(member => member.role === "member").map(member => <option key={member._id} value={member._id}>{member.name}</option>)}</select>}{user.role === "admin" && <button className="danger-button" onClick={() => deleteProject(p)}>Delete</button>}</div></article>)}</div> : <p className="empty-state">No projects yet. Add a project to start organising work.</p>}</section>{user.role === "admin" && <section className="panel form-panel"><h2>New project</h2><form className="inline-form" onSubmit={e => createItem("project", e)}><input required placeholder="Project name" value={forms.project.name} onChange={e => setForms({ ...forms, project: { ...forms.project, name: e.target.value } })} /><input placeholder="Client name" value={forms.project.clientName} onChange={e => setForms({ ...forms, project: { ...forms.project, clientName: e.target.value } })} /><select multiple aria-label="Project members" value={forms.project.members} onChange={e => setForms({ ...forms, project: { ...forms.project, members: Array.from(e.target.selectedOptions, option => option.value) } })}>{users.filter(member => member.role === "member").map(member => <option key={member._id} value={member._id}>{member.name} ({member.email})</option>)}</select><button disabled={busy}>Add project</button></form></section>}</>}
        {tab === "Tasks" && <section className="panel"><div className="panel-heading"><div><p className="eyebrow">EXECUTION</p><h2>Task board</h2></div><span className="count">{tasks.length} tasks</span></div><TaskList tasks={tasks} onStatus={updateTask} /><form className="inline-form task-form" onSubmit={e => createItem("task", e)}><input required placeholder="What needs to be done?" value={forms.task.title} onChange={e => setForms({ ...forms, task: { ...forms.task, title: e.target.value } })} /><select required value={forms.task.projectId} onChange={e => setForms({ ...forms, task: { ...forms.task, projectId: e.target.value, assignedTo: "" } })}><option value="">Choose project</option>{projects.map(p => <option key={p._id} value={p._id}>{p.name}</option>)}</select>{selectedProject && <select value={forms.task.assignedTo} onChange={e => setForms({ ...forms, task: { ...forms.task, assignedTo: e.target.value } })}><option value="">Unassigned</option>{[...(selectedProject.members || []), selectedProject.createdBy].filter(Boolean).map(member => <option key={member._id || member.id} value={member._id || member.id}>{member.name} ({member.email})</option>)}</select>}<button disabled={busy || !projects.length}>Add task</button></form></section>}
        {tab === "Clients" && <section className="panel"><div className="panel-heading"><div><p className="eyebrow">RELATIONSHIPS</p><h2>Clients</h2></div><span className="count">{clients.length} clients</span></div>{clients.length ? <div className="card-grid">{clients.map(c => <article className="item-card" key={c._id}><span className="client-avatar">{c.name.slice(0,1).toUpperCase()}</span><h3>{c.name}</h3><p>{c.company || "Independent client"}</p><small>{c.email || "No email provided"}</small></article>)}</div> : <p className="empty-state">No clients yet. Add a client to keep contact details with your work.</p>}<form className="inline-form task-form" onSubmit={e => createItem("client", e)}><input required placeholder="Client name" value={forms.client.name} onChange={e => setForms({ ...forms, client: { ...forms.client, name: e.target.value } })} /><input placeholder="Company" value={forms.client.company} onChange={e => setForms({ ...forms, client: { ...forms.client, company: e.target.value } })} /><input type="email" placeholder="Email" value={forms.client.email} onChange={e => setForms({ ...forms, client: { ...forms.client, email: e.target.value } })} /><button disabled={busy}>Add client</button></form></section>}
        <footer>DevTrack <span>·</span> Built to keep good work moving.</footer>
      </main>
    </div>
  );
}

function Stat({ label, value, detail }) {
  return <article className="stat-card"><p>{label}</p><strong>{value}</strong><small>{detail}</small></article>;
}

function TaskList({ tasks, onStatus }) {
  if (!tasks.length) return <p className="empty">No tasks yet. Add one to get started.</p>;
  return <div className="task-list">{tasks.map(task => <div className="task-row" key={task._id}><span className={task.status === "done" ? "task-check checked" : "task-check"}>{task.status === "done" ? "✓" : "•"}</span><div className="task-info"><strong>{task.title}</strong><small>{task.project?.name || "Project"} · {task.priority} priority · {task.assignedTo?.name ? `Assigned to ${task.assignedTo.name}` : "Unassigned"}</small></div><select aria-label={`Status for ${task.title}`} value={task.status} onChange={e => onStatus(task, e.target.value)}><option value="todo">To do</option><option value="in-progress">In progress</option><option value="done">Done</option></select></div>)}</div>;
}
