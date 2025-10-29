const express = require('express');
const http = require('http');
const { WebSocketServer } = require('ws');
const path = require('path');
const fs = require('fs');
const url = require('url');

const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ server });

const PORT = 8080;

const clients = new Map();

wss.on('connection', (ws, req) => {
    const query = url.parse(req.url, true).query;
    const clientId = query.clientId;

    if (!clientId) {
        console.log('Connection refused: clientId not exist');
        ws.terminate();
        return;
    }

    clients.set(clientId, ws);
    console.log(`Client connected: ${clientId} (Total: ${clients.size})`);

    ws.on('message', (message) => {
        console.log(`Message from ${clientId}: ${message}`);
    });

    ws.on('close', () => {
        clients.delete(clientId);
        console.log(`Client disconnected: ${clientId} (Total: ${clients.size})`);
    });

    ws.on('error', (error) => {
        console.error(`Client ${clientId} error:`, error);
        clients.delete(clientId); 
    });
});

const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir);
}

app.post('/upload/:clientId', (req, res) => {
    const clientId = req.params.clientId;
    const fileName = `${clientId}_${Date.now()}_file.txt`;
    const fileTarget = path.join(uploadDir, fileName);

    console.log(`Receiving ${clientId}. Saving to ${fileTarget}...`);

    const fileStream = fs.createWriteStream(fileTarget);
    
    req.pipe(fileStream);

    req.on('end', () => {
        console.log(`Load from ${clientId}. Saved at ${fileTarget}.`);
        res.status(200).send('Uploaded !');
    });

    req.on('error', (err) => {
        console.error(`Failed upload from ${clientId}:`, err);
        res.status(500).send('Failed !');
    });
});

app.get('/trigger-download/:clientId', (req, res) => {
    const clientId = req.params.clientId;
    const ws = clients.get(clientId);

    if (ws && ws.readyState === ws.OPEN) {
        console.log(`Start download ${clientId}...`);
        
        ws.send(JSON.stringify({
            command: 'SEND_FILE'
        }));
        
        res.status(200).send(`Download command sent to ${clientId}.`);
    } else {
        res.status(404).send(`Client ${clientId} is not connected/found.`);
    }
});

server.listen(PORT, () => {
    console.log(`Server run at http://localhost:${PORT}`);
});