import { Server } from 'socket.io';
import cookie from 'cookie';
import { env } from '../config/env.js';
import { COOKIE, STAFF, userFromToken } from '../middleware/auth.js';

let io = null;

export function initSockets(httpServer) {
  io = new Server(httpServer, { cors: { origin: env.CLIENT_ORIGIN, credentials: true } });
  io.use(async (socket, next) => {
    const cookies = cookie.parse(socket.handshake.headers.cookie || '');
    const user = await userFromToken(cookies[COOKIE]);
    if (!user) return next(new Error('unauthorized'));
    socket.data.user = user;
    next();
  });
  io.on('connection', (socket) => {
    const u = socket.data.user;
    socket.join(`user:${u.id}`);
    if (STAFF.includes(u.role)) socket.join('staff');
  });
  return io;
}

export const emitToUser = (userId, event, payload) => io?.to(`user:${userId}`).emit(event, payload);
export const emitToStaff = (event, payload) => io?.to('staff').emit(event, payload);
export const closeSockets = () => io?.close();
