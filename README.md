```markdown
# Solution to Home Assignment - Client File Download

This is an implementation of a scenario where a cloud server needs to download a 100MB file from an *on-premise* client located in a private network.

## Solution Architecture

The solution uses a **dual-channel approach** to address NAT traversal and efficient file transfer:

1.  **Control Channel (WebSocket):**
    * Each client (`client/client.js`) establishes a persistent WebSocket connection to the server (`server/server.js`).
    * The client identifies itself using a *query parameter* `?clientId=...`.
    * The server tracks all connected clients in a `Map`.
    * This allows the server to send real-time messages to the client, even if the client is behind a firewall.

2.  **Data Channel (HTTP POST):**
    * To trigger the download, the server uses an API call (e.g., `GET /trigger-download/restaurant_123`).
    * The server then sends the command `{ "command": "SEND_FILE" }` to the correct client via its WebSocket connection.
    * Upon receiving this command, the client initiates an **`HTTP POST`** to the `/upload/:clientId` endpoint on the server.
    * The client **streams** the 100MB file (using `fs.createReadStream().pipe()`). This is critical for memory efficiency, as the file is not loaded into RAM.
    * The server receives the data stream and writes it directly to disk in the `/server/uploads` directory.

## How to Run

### Prerequisites

* [Node.js](https://nodejs.org/) (v16 or newer)
* A 100MB mock file

### Step 1: Create a Mock File

You need to create a 100MB file named `file_to_download.txt` in your `HOME` directory, as required by the scenario.

**On Windows (Command Prompt):**
```cmd
cd %USERPROFILE%
fsutil file createnew file_to_download.txt 104857600
```

### Step 2: Run the Server

Open the first terminal:

```bash
# Go to the server directory
cd server

# Install dependencies
npm install

# Start the server
npm start
# Output: Server running at http://localhost:8080
```

### Step 3: Run the Client

Open a second terminal:

```bash
# Go to the client directory
cd client

# Install dependencies
npm install

# Start the client
npm start
# Output: Connected to server as restaurant_123. Waiting for commands...
```
*(Note: You can change `CLIENT_ID` in `client.js` if you want to run multiple clients.)*

### Step 4: Trigger the Download (Simulate API Call)

Open a third terminal (or use your browser):

```bash
# Use curl to call the trigger endpoint
# Replace 'restaurant_123' if you changed CLIENT_ID in client.js
curl http://localhost:8080/trigger-download/restaurant_123
```

### Verification

1.  **In the trigger terminal (Step 4)**, you will see:
    `Download command sent to restaurant_123.`

2.  **In the Client terminal (Step 3)**, you will see:
    ```
    Command received: { command: 'SEND_FILE' }
    Command received. Starting file upload: /home/user/file_to_download.txt
    ...
    File upload completed.
    ```

3.  **In the Server terminal (Step 2)**, you will see:
    ```
    Triggering download for restaurant_123...
    Receiving file upload from restaurant_123. Saving to ...
    Download completed from restaurant_123. Saved at ...
    ```

4.  Check the **`server/uploads`** directory. You should now see the newly downloaded file (e.g., `restaurant_123_1678886400000_file.txt`).
```