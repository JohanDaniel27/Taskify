import { io, Socket } from "socket.io-client";

let socket: Socket | null = null;

// Socket.IO server origin:
// 1. VITE_SOCKET_URL if set explicitly
// 2. otherwise derived from VITE_API_URL (e.g. https://x.onrender.com/api -> https://x.onrender.com)
// 3. otherwise same origin (local dev, where Vite proxies /socket.io to the backend)
function resolveSocketUrl(): string | undefined {
  const explicit = import.meta.env.VITE_SOCKET_URL as string | undefined;
  if (explicit) return explicit;

  const apiUrl = import.meta.env.VITE_API_URL as string | undefined;
  if (apiUrl && /^https?:\/\//.test(apiUrl)) {
    return new URL(apiUrl).origin;
  }
  return undefined;
}

export function getSocket(token: string): Socket {
  if (!socket) {
    socket = io(new URL(import.meta.env.VITE_API_URL || "/api", window.location.origin).origin, {
      auth: { token },
    });
  }
  return socket;
}

export function disconnectSocket() {
  socket?.disconnect();
  socket = null;
}
