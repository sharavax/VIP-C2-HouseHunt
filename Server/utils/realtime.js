let ioInstance = null;

const setSocketServer = (io) => {
  ioInstance = io;
};

const getSocketServer = () => ioInstance;

const emitRealtime = (event, payload = {}, room = null) => {
  if (!ioInstance) return;

  if (room) {
    ioInstance.to(room).emit(event, payload);
    return;
  }

  ioInstance.emit(event, payload);
};

const userRoom = (userId) => `user:${userId}`;
const roleRoom = (role) => `role:${role}`;
const propertyRoom = (propertyId) => `property:${propertyId}`;

module.exports = {
  setSocketServer,
  getSocketServer,
  emitRealtime,
  userRoom,
  roleRoom,
  propertyRoom,
};
