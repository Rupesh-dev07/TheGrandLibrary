import axios from "axios";

// One axios instance for the game server. VITE_BASE_URL comes from .env.
export const http = axios.create({
  baseURL: import.meta.env.VITE_BASE_URL,
  headers: { "Content-Type": "application/json" },
  timeout: 15000, // a spin that hangs longer than this is treated as failed
});
