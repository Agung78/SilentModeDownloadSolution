const WebSocket = require("ws");
const fs = require("fs");
const http = require("http");
const path = require("path");
const os = require("os");

const CLIENT_ID = "restaurant_123";
const SERVER_URL = "ws://localhost:8080";
const SERVER_HOST = "localhost";
const SERVER_PORT = 8080;

const FILE_PATH = path.join(os.homedir(), "Documents", "file_to_download.txt");

function connect() {
  const ws = new WebSocket(`${SERVER_URL}?clientId=${CLIENT_ID}`);

  ws.on("open", () => {
    console.log(
      `Connected to the server as ${CLIENT_ID}. Waiting for command...`
    );
  });

  ws.on("message", (data) => {
    try {
      const message = JSON.parse(data);
      console.log("Command received:", message);

      // Cek apakah server meminta file
      if (message.command === "SEND_FILE") {
        uploadFile();
      }
    } catch (e) {
      console.error("Message is not valid:", e);
    }
  });

  ws.on("close", () => {
    console.log("Connection is down, will try again in 5 seconds...");
    setTimeout(connect, 5000); // Coba lagi
  });

  ws.on("error", (err) => {
    console.error("Error WebSocket:", err.message);
    // 'close' akan dipanggil secara otomatis setelah 'error'
  });
}

function uploadFile() {
  console.log(`Command received, starting to upload: ${FILE_PATH}`);

  if (!fs.existsSync(FILE_PATH)) {
    console.error(`Error: file is not found at ${FILE_PATH}`);
    return;
  }

  const readStream = fs.createReadStream(FILE_PATH);

  const options = {
    hostname: SERVER_HOST,
    port: SERVER_PORT,
    path: `/upload/${CLIENT_ID}`,
    method: "POST",
    headers: {
      "Content-Type": "application/octet-stream",
    },
  };

  const req = http.request(options, (res) => {
    console.log(`Server respond status: ${res.statusCode}`);
    res.on("data", (chunk) => {
      console.log(`Server respond: ${chunk}`);
    });
  });

  req.on("error", (e) => {
    console.error(`Error while uploading the file: ${e.message}`);
  });

  readStream.pipe(req);

  readStream.on("end", () => {
    req.end();
    console.log("Upload done");
  });

  readStream.on("error", (err) => {
    console.error(`Error while reading the file: ${err.message}`);
    req.abort();
  });
}

connect();
