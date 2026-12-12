
import axios from "axios";

const API = axios.create({
  baseURL: "http://localhost:5000/api",
  headers: {
    "Content-Type": "application/json",
  },
});

// Fetch all tasks
export const getTasks = () => API.get("/tasks");

// Create a task
export const createTask = (taskData) =>
  API.post("/tasks", taskData);

// Update a task
export const updateTask = (id, taskData) =>
  API.put(`/tasks/${id}`, taskData);

// Delete a task
export const deleteTask = (id) =>
  API.delete(`/tasks/${id}`);

export default API;
