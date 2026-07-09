import net from 'net';

const socket = new net.Socket();
socket.setTimeout(5000);

socket.on('connect', () => {
  console.log('TCP connection to localhost:5433 SUCCEEDED');
  socket.destroy();
});

socket.on('error', (err) => {
  console.error('TCP connection FAILED:', err.message);
});

socket.on('timeout', () => {
  console.error('TCP connection TIMED OUT');
  socket.destroy();
});

socket.connect(5433, 'localhost');
