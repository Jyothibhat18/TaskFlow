import { useState, useEffect } from "react";
import {
  LayoutDashboard,
  CheckSquare,
  Clock,
  ListTodo,
  Plus,
  Search,
  Bell,
  CalendarDays,
  MoreHorizontal,
  Trash2,
  CheckCircle2,
  Circle,
  LogOut,
  Settings,
  Pencil,
  UserRound,
} from "lucide-react";

import {
  getTasks,
  createTask,
  updateTask,
  deleteTask as removeTask,
  registerUser,
  loginUser,
} from "./api";

import Login from "./pages/Login";
import Register from "./pages/Register";

import "./App.css";

// Empty task template
const emptyTask = {
  title: "",
  description: "",
  priority: "Medium",
  dueDate: "",
};

// Get today's date at midnight
const getTodayDate = () => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
};

// Determine reminder category
const getReminderType = (dueDate) => {
  if (!dueDate) return null;

  const datePart = String(dueDate).split("T")[0];
  const [year, month, day] = datePart.split("-").map(Number);

  const due = new Date(year, month - 1, day);
  due.setHours(0, 0, 0, 0);

  const difference = Math.round(
    (due - getTodayDate()) / (1000 * 60 * 60 * 24)
  );

  if (difference < 0) return "Overdue";
  if (difference === 0) return "Due Today";
  if (difference <= 3) return "Upcoming";

  return null;
};

function App() {
    // Authentication state
  const [token, setToken] = useState(
    localStorage.getItem("taskflow_token")
  );

  const [currentUser, setCurrentUser] = useState(() => {
    const savedUser = localStorage.getItem("taskflow_user");
    return savedUser ? JSON.parse(savedUser) : null;
  });

  const [authPage, setAuthPage] = useState("login");
  const [activePage, setActivePage] = useState("Dashboard");
  const [tasks, setTasks] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [isEditMode, setIsEditMode] = useState(false);
  const [newTask, setNewTask] = useState(emptyTask);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [showNotifications, setShowNotifications] = useState(false);

  // Fetch tasks from MongoDB
  const fetchTasks = async () => {
    try {
      setError("");
      const response = await getTasks();
      setTasks(response.data);
    } catch (err) {
      console.error("Error fetching tasks:", err);
      setError("Unable to load tasks. Please check your backend server.");
    } finally {
      setLoading(false);
    }
  };
    // Handle user login
  const handleLogin = async (email, password) => {
    const response = await loginUser({ email, password });

    const { token, user } = response.data;

    localStorage.setItem("taskflow_token", token);
    localStorage.setItem("taskflow_user", JSON.stringify(user));

    setToken(token);
    setCurrentUser(user);
  };

  // Handle user registration
  const handleRegister = async (name, email, password) => {
    const response = await registerUser({ name, email, password });

    const { token, user } = response.data;

    localStorage.setItem("taskflow_token", token);
    localStorage.setItem("taskflow_user", JSON.stringify(user));

    setToken(token);
    setCurrentUser(user);
  };

  // Handle logout
  const handleLogout = () => {
    localStorage.removeItem("taskflow_token");
    localStorage.removeItem("taskflow_user");

    setToken(null);
    setCurrentUser(null);
    setAuthPage("login");
  };

  useEffect(() => {
  if (token) {
    fetchTasks();
  } else {
    setTasks([]);
    setLoading(false);
  }
}, [token]);

  // Task statistics
  const completed = tasks.filter(
    (task) => task.status === "Completed"
  ).length;

  const pending = tasks.filter(
    (task) => task.status === "Pending"
  ).length;

  // Calculate reminders
  const reminders = notificationsEnabled
    ? tasks
        .filter(
          (task) => task.status === "Pending" && task.dueDate
        )
        .map((task) => ({
          ...task,
          reminderType: getReminderType(task.dueDate),
        }))
        .filter((task) => task.reminderType !== null)
        .sort(
          (a, b) => new Date(a.dueDate) - new Date(b.dueDate)
        )
    : [];

  const notificationCount = reminders.length;

  // Add task
  const addTask = async (e) => {
    e.preventDefault();

    if (!newTask.title.trim()) return;

    try {
      const response = await createTask({
        title: newTask.title.trim(),
        description: newTask.description.trim(),
        priority: newTask.priority,
        status: "Pending",
        dueDate: newTask.dueDate || null,
      });

      setTasks((previousTasks) => [
        response.data,
        ...previousTasks,
      ]);

      setNewTask({ ...emptyTask });
      setShowForm(false);
      setError("");
    } catch (err) {
      console.error("Error creating task:", err);
      setError("Unable to create task. Please try again.");
    }
  };

  // Toggle task status
  const toggleTask = async (id, currentStatus) => {
    const newStatus =
      currentStatus === "Completed" ? "Pending" : "Completed";

    try {
      const response = await updateTask(id, {
        status: newStatus,
      });

      setTasks((previousTasks) =>
        previousTasks.map((task) =>
          task._id === id ? response.data : task
        )
      );

      setError("");
    } catch (err) {
      console.error("Error updating task:", err);
      setError("Unable to update task status.");
    }
  };

  // Delete task
  const handleDeleteTask = async (id) => {
    try {
      await removeTask(id);

      setTasks((previousTasks) =>
        previousTasks.filter((task) => task._id !== id)
      );

      setError("");
    } catch (err) {
      console.error("Error deleting task:", err);
      setError("Unable to delete task.");
    }
  };

  // Open edit task form
  const handleEditTask = (task) => {
    setEditingTask({
      id: task._id,
      title: task.title,
      description: task.description || "",
      priority: task.priority || "Medium",
      dueDate: task.dueDate
        ? new Date(task.dueDate).toISOString().split("T")[0]
        : "",
    });

    setIsEditMode(true);
    setShowForm(true);
  };

  // Update existing task
  const updateExistingTask = async (e) => {
    e.preventDefault();

    if (!editingTask?.title.trim()) return;

    try {
      const response = await updateTask(editingTask.id, {
        title: editingTask.title.trim(),
        description: editingTask.description.trim(),
        priority: editingTask.priority,
        dueDate: editingTask.dueDate || null,
      });

      setTasks((previousTasks) =>
        previousTasks.map((task) =>
          task._id === editingTask.id ? response.data : task
        )
      );

      closeTaskForm();
      setError("");
    } catch (err) {
      console.error("Error editing task:", err);
      setError("Unable to update task. Please try again.");
    }
  };

  // Close task form
  const closeTaskForm = () => {
    setShowForm(false);
    setIsEditMode(false);
    setEditingTask(null);
    setNewTask({ ...emptyTask });
  };

  // Filter tasks
  const visibleTasks = tasks.filter((task) => {
    const matchesSearch = task.title
      .toLowerCase()
      .includes(search.toLowerCase());

    if (activePage === "Completed") {
      return matchesSearch && task.status === "Completed";
    }

    if (activePage === "My Tasks") {
      return (
        matchesSearch &&
        (filter === "All" || task.status === filter)
      );
    }

    return (
      matchesSearch &&
      (filter === "All" || task.status === filter)
    );
  });

  // Sidebar navigation
  const navItems = [
    { label: "Dashboard", icon: LayoutDashboard },
    { label: "My Tasks", icon: ListTodo },
    { label: "Calendar", icon: CalendarDays },
    { label: "Completed", icon: CheckSquare },
  ];

  const pageDescriptions = {
    Dashboard: "Welcome back! Here's your task overview.",
    "My Tasks": "View, search and manage all your tasks.",
    Calendar: "See your tasks and their due dates.",
    Completed: "Review the tasks you have completed.",
    Settings: "Manage your TaskFlow preferences.",
    Profile: "View your TaskFlow account information.",
    Logout: "Sign-out options for your account.",
  };

  // Render task list
  const renderTaskList = (list) => (
    <div className="task-list">
      {loading && (
        <p className="empty-message">Loading tasks...</p>
      )}

      {!loading && error && (
        <p className="empty-message">{error}</p>
      )}

      {!loading && !error && list.length === 0 && (
        <p className="empty-message">No tasks found.</p>
      )}

      {!loading &&
        list.map((task) => (
          <div className="task-card" key={task._id}>
            <button
              className="check-button"
              onClick={() =>
                toggleTask(task._id, task.status)
              }
              aria-label="Toggle task status"
            >
              {task.status === "Completed" ? (
                <CheckCircle2 color="#16a36a" />
              ) : (
                <Circle color="#9ca3af" />
              )}
            </button>

            <div className="task-details">
              <h3
                className={
                  task.status === "Completed"
                    ? "completed-title"
                    : ""
                }
              >
                {task.title}
              </h3>

              <p>
                {task.description || "No description provided"}
              </p>

              {task.dueDate && (
                <small className="task-due-date">
                  <CalendarDays size={13} />
                  Due:{" "}
                  {new Date(task.dueDate).toLocaleDateString(
                    "en-IN"
                  )}
                </small>
              )}
            </div>

            <span
              className={`priority ${(task.priority || "Medium").toLowerCase()}`}
            >
              {task.priority || "Medium"}
            </span>

            <span className={`status ${task.status.toLowerCase()}`}>
              {task.status}
            </span>

            <button
              className="edit-button"
              onClick={() => handleEditTask(task)}
              aria-label="Edit task"
            >
              <Pencil size={16} />
            </button>

            <button
              className="delete-button"
              onClick={() => handleDeleteTask(task._id)}
              aria-label="Delete task"
            >
              <Trash2 size={17} />
            </button>

            <MoreHorizontal className="more-icon" />
          </div>
        ))}
    </div>
  );

  // Dashboard
  const renderDashboard = () => (
    <>
      <section className="welcome-section">
        <div>
          <h2>Manage your work efficiently.</h2>
          <p>Stay organized, focused and productive.</p>
        </div>

        <button
          className="add-button"
          onClick={() => setShowForm(true)}
        >
          <Plus size={18} /> Add New Task
        </button>
      </section>

      <section className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon purple">
            <ListTodo />
          </div>
          <p>Total Tasks</p>
          <h2>{tasks.length}</h2>
        </div>

        <div className="stat-card">
          <div className="stat-icon green">
            <CheckCircle2 />
          </div>
          <p>Completed Tasks</p>
          <h2>{completed}</h2>
        </div>

        <div className="stat-card">
          <div className="stat-icon orange">
            <Clock />
          </div>
          <p>Pending Tasks</p>
          <h2>{pending}</h2>
        </div>
      </section>

      <TaskSection
        title="My Tasks"
        subtitle="Track and manage your daily activities."
        search={search}
        setSearch={setSearch}
        filter={filter}
        setFilter={setFilter}
        tasks={visibleTasks}
        renderTaskList={renderTaskList}
      />
    </>
  );

  // My Tasks page
  const renderMyTasks = () => (
    <TaskSection
      title="All Tasks"
      subtitle="Track, update and organize all your activities."
      search={search}
      setSearch={setSearch}
      filter={filter}
      setFilter={setFilter}
      tasks={visibleTasks}
      renderTaskList={renderTaskList}
      showAddButton
      onAdd={() => setShowForm(true)}
    />
  );

  // Completed page
  const renderCompleted = () => (
    <TaskSection
      title="Completed Tasks"
      subtitle="Here are the tasks you have finished."
      search={search}
      setSearch={setSearch}
      tasks={visibleTasks}
      renderTaskList={renderTaskList}
    />
  );

  // Calendar page
  const renderCalendar = () => {
    const tasksWithDates = tasks
      .filter((task) => task.dueDate)
      .sort(
        (a, b) => new Date(a.dueDate) - new Date(b.dueDate)
      );

    return (
      <section className="task-section">
        <div className="task-header">
          <div>
            <h2>Task Calendar</h2>
            <p>Tasks organized by their due date.</p>
          </div>

          <button
            className="add-button"
            onClick={() => setShowForm(true)}
          >
            <Plus size={18} /> Add New Task
          </button>
        </div>

        {loading ? (
          <p className="empty-message">Loading tasks...</p>
        ) : tasksWithDates.length === 0 ? (
          <p className="empty-message">
            No tasks have due dates yet. Add a due date when
            creating a task.
          </p>
        ) : (
          <div className="task-list">
            {tasksWithDates.map((task) => (
              <div className="task-card" key={task._id}>
                <CalendarDays size={19} color="#7655e8" />

                <div className="task-details">
                  <h3>{task.title}</h3>
                  <p>
                    {new Date(task.dueDate).toLocaleDateString(
                      "en-IN",
                      {
                        weekday: "long",
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      }
                    )}
                  </p>
                </div>

                <span
                  className={`status ${task.status.toLowerCase()}`}
                >
                  {task.status}
                </span>

                <button
                  className="edit-button"
                  onClick={() => handleEditTask(task)}
                  aria-label="Edit task"
                >
                  <Pencil size={16} />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    );
  };

  // Settings page
  const renderSettings = () => (
    <section className="task-section">
      <div className="task-header">
        <div>
          <h2>Settings</h2>
          <p>Choose how you want TaskFlow to behave.</p>
        </div>
      </div>

      <div className="settings-row">
        <div>
          <strong>Notifications</strong>
          <p>
            Enable or disable in-app notification preference.
          </p>
        </div>

        <label className="settings-toggle">
          <input
            type="checkbox"
            checked={notificationsEnabled}
            onChange={(e) =>
              setNotificationsEnabled(e.target.checked)
            }
          />
          <span>
            {notificationsEnabled ? "On" : "Off"}
          </span>
        </label>
      </div>

      <p className="empty-message">
        This preference is currently stored in this page only.
        Account-wide settings are not configured yet.
      </p>
    </section>
  );

  // Profile page
  const renderProfile = () => (
    <section className="task-section">
      <div className="task-header">
        <div>
          <h2>User Account</h2>
          <p>Your current TaskFlow profile.</p>
        </div>
      </div>

      <div className="profile-details">
        <div className="avatar">U</div>
        <div>
          <h3>TaskFlow User</h3>
          <p>Free Account</p>
        </div>
      </div>

      <p className="empty-message">
        User registration and profile editing are not connected
        yet. This is the current demo profile.
      </p>
    </section>
  );

  // Logout page
  const renderLogout = () => (
    <section className="task-section">
      <div className="task-header">
        <div>
          <h2>Logout</h2>
          <p>You're currently signed in to TaskFlow.</p>
        </div>
      </div>

      <div className="task-card">
        <h2>Sign out of TaskFlow?</h2>
        <p>Are you sure you want to log out of your account?</p>

        <button
          type="button"
          className="cancel-button"
          onClick={handleLogout}
        >
          Yes, Logout
        </button>

        <button
          type="button"
          className="add-button"
          onClick={() => setActivePage("Dashboard")}
        >
          Return to Dashboard
        </button>
      </div>
    </section>
  );

  if (!token) {
    return authPage === "register" ? (
      <Register
        onRegister={handleRegister}
        onShowLogin={() => setAuthPage("login")}
      />
    ) : (
      <Login
        onLogin={handleLogin}
        onShowRegister={() => setAuthPage("register")}
      />
    );
  }

  return (
    <div className="app-container">
      <aside className="sidebar">
        <h2 className="logo">
          TaskFlow<span>.</span>
        </h2>

        <p className="menu-label">MENU</p>

        <nav>
          {navItems.map(({ label, icon: Icon }) => (
            <button
              key={label}
              type="button"
              className={`nav-item ${
                activePage === label ? "active" : ""
              }`}
              onClick={() => {
                setActivePage(label);
                setSearch("");
                setFilter("All");
                setShowNotifications(false);
              }}
            >
              <Icon size={19} /> {label}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <button
            type="button"
            className={`nav-item ${
              activePage === "Settings" ? "active" : ""
            }`}
            onClick={() => setActivePage("Settings")}
          >
            <Settings size={19} /> Settings
          </button>

          <button
            type="button"
            className={`nav-item ${
              activePage === "Logout" ? "active" : ""
            }`}
            onClick={() => setActivePage("Logout")}
          >
            <LogOut size={19} /> Logout
          </button>

          <button
            type="button"
            className="profile profile-button"
            onClick={() => setActivePage("Profile")}
          >
            <div className="avatar">U</div>
            <div>
              <strong>TaskFlow User</strong>
              <small>Free Account</small>
            </div>
            <UserRound size={16} />
          </button>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <h1>
              {activePage === "Profile"
                ? "User Account"
                : activePage}
            </h1>
            <p>{pageDescriptions[activePage]}</p>
          </div>

          <div className="top-actions">
            {/* Notification bell */}
            <div className="notification-wrapper">
              <button
                type="button"
                className="notification"
                onClick={() =>
                  setShowNotifications((previous) => !previous)
                }
                aria-label="View notifications"
                aria-expanded={showNotifications}
              >
                <Bell size={20} />

                {notificationCount > 0 && (
                  <span className="notification-badge">
                    {notificationCount}
                  </span>
                )}
              </button>

              {showNotifications && (
                <div className="notification-panel">
                  <h3>Notifications</h3>

                  {!notificationsEnabled ? (
                    <p>Notifications are disabled.</p>
                  ) : reminders.length === 0 ? (
                    <p>
                      No pending reminders. You're all caught up!
                    </p>
                  ) : (
                    reminders.map((task) => (
                      <div
                        className="notification-item"
                        key={task._id}
                      >
                        <strong>{task.title}</strong>

                        <span
                          className={
                            task.reminderType === "Overdue"
                              ? "overdue-text"
                              : ""
                          }
                        >
                          {task.reminderType}
                        </span>

                        <small>
                          Due:{" "}
                          {new Date(
                            String(task.dueDate).split("T")[0] +
                              "T00:00:00"
                          ).toLocaleDateString("en-IN")}
                        </small>
                      </div>
                    ))
                  )}

                  <button
                    type="button"
                    className="notification-view-all"
                    onClick={() => {
                      setActivePage("My Tasks");
                      setSearch("");
                      setFilter("All");
                      setShowNotifications(false);
                    }}
                  >
                    View My Tasks
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              className="avatar avatar-button"
              onClick={() => setActivePage("Profile")}
            >
              U
            </button>
          </div>
        </header>

        {/* Page content */}
        {activePage === "Dashboard" && renderDashboard()}
        {activePage === "My Tasks" && renderMyTasks()}
        {activePage === "Completed" && renderCompleted()}
        {activePage === "Calendar" && renderCalendar()}
        {activePage === "Settings" && renderSettings()}
        {activePage === "Profile" && renderProfile()}
        {activePage === "Logout" && renderLogout()}

        {/* Create and edit task modal */}
        {showForm && (
          <div className="modal-overlay">
            <form
              className="task-form"
              onSubmit={
                isEditMode
                  ? updateExistingTask
                  : addTask
              }
            >
              <h2>
                {isEditMode
                  ? "Edit Task"
                  : "Create New Task"}
              </h2>

              <input
                autoFocus
                placeholder="Enter task name..."
                value={
                  isEditMode
                    ? editingTask.title
                    : newTask.title
                }
                onChange={(e) => {
                  const value = e.target.value;

                  if (isEditMode) {
                    setEditingTask({
                      ...editingTask,
                      title: value,
                    });
                  } else {
                    setNewTask({
                      ...newTask,
                      title: value,
                    });
                  }
                }}
                required
              />

              <textarea
                placeholder="Enter task description..."
                value={
                  isEditMode
                    ? editingTask.description
                    : newTask.description
                }
                onChange={(e) => {
                  const value = e.target.value;

                  if (isEditMode) {
                    setEditingTask({
                      ...editingTask,
                      description: value,
                    });
                  } else {
                    setNewTask({
                      ...newTask,
                      description: value,
                    });
                  }
                }}
                rows="3"
              />

              <label>Priority</label>

              <select
                value={
                  isEditMode
                    ? editingTask.priority
                    : newTask.priority
                }
                onChange={(e) => {
                  const value = e.target.value;

                  if (isEditMode) {
                    setEditingTask({
                      ...editingTask,
                      priority: value,
                    });
                  } else {
                    setNewTask({
                      ...newTask,
                      priority: value,
                    });
                  }
                }}
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
              </select>

              <label>Due Date</label>

              <input
                type="date"
                value={
                  isEditMode
                    ? editingTask.dueDate
                    : newTask.dueDate
                }
                onChange={(e) => {
                  const value = e.target.value;

                  if (isEditMode) {
                    setEditingTask({
                      ...editingTask,
                      dueDate: value,
                    });
                  } else {
                    setNewTask({
                      ...newTask,
                      dueDate: value,
                    });
                  }
                }}
              />

              <div className="form-actions">
                <button
                  type="button"
                  className="cancel-button"
                  onClick={closeTaskForm}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="add-button"
                >
                  {isEditMode
                    ? "Save Changes"
                    : "Create Task"}
                </button>
              </div>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}

// Reusable task section
function TaskSection({
  title,
  subtitle,
  search,
  setSearch,
  filter,
  setFilter,
  tasks,
  renderTaskList,
  showAddButton = false,
  onAdd,
}) {
  return (
    <section className="task-section">
      <div className="task-header">
        <div>
          <h2>{title}</h2>
          <p>{subtitle}</p>
        </div>

        <div className="search-box">
          <Search size={18} />
          <input
            placeholder="Search tasks..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {filter !== undefined && (
        <div className="filter-tabs">
          {["All", "Pending", "Completed"].map((item) => (
            <button
              key={item}
              className={
                filter === item
                  ? "filter active-filter"
                  : "filter"
              }
              onClick={() => setFilter(item)}
            >
              {item}
            </button>
          ))}
        </div>
      )}

      {showAddButton && (
        <div style={{ marginBottom: "16px" }}>
          <button
            className="add-button"
            onClick={onAdd}
          >
            <Plus size={18} /> Add New Task
          </button>
        </div>
      )}

      {renderTaskList(tasks)}
    </section>
  );
}

export default App;