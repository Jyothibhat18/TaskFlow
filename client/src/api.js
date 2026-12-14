
import axios from "axios";

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  headers: {
    "Content-Type": "application/json",
  },
});

// Automatically attach the login token to every request
API.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("taskflow_token");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Task APIs
export const getTasks = () => API.get("/tasks");

export const createTask = (taskData) =>
  API.post("/tasks", taskData);

export const updateTask = (id, taskData) =>
  API.put(`/tasks/${id}`, taskData);

export const deleteTask = (id) =>
  API.delete(`/tasks/${id}`);

// Authentication APIs
export const registerUser = (userData) =>
  API.post("/auth/register", userData);

export const loginUser = (credentials) =>
  API.post("/auth/login", credentials);

export default API;
