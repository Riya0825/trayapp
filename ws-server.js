const WebSocket = require('ws');

const PORT = 8080;
const wss = new WebSocket.Server({ port: PORT });

console.log(`🚀 WebSocket server running on ws://localhost:${PORT}`);

wss.on('connection', (ws) => {
  console.log('✅ Client connected');

  // Send welcome message
  ws.send('Hello from 2b');

  // Listen for incoming messages
  ws.on('message', (message) => {
    console.log(`📩 Received: ${message}`);
    // Broadcast the message to all connected clients
    wss.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(`Echo: ${message}`);
      }
    });
  });

  ws.on('close', () => {
    console.log('❌ Client disconnected');
  });
});
