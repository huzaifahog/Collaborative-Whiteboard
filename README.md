# Real-Time Collaborative Whiteboard

A highly scalable, real-time collaborative whiteboard built using a robust, modern tech stack. This application allows multiple users to join a board and draw simultaneously in real-time, with all changes persistent across sessions.

## 🚀 Tech Stack

- **Frontend:** React (Vite), Fabric.js (Canvas API), `react-router-dom`, `@stomp/stompjs` (WebSockets via STOMP)
- **Backend:** Java 17+, Spring Boot, Spring WebSockets, Spring Security (JWT)
- **Database:** MongoDB (using Spring Data MongoDB)

## 📁 Project Structure

### `/backend` (Spring Boot API & WebSockets)
The backend serves as the central hub for authentication, data persistence, and real-time message broadcasting.
- **`src/main/java/com/whiteboard/config/`**
  - `SecurityConfig.java`: Configures CORS, disables CSRF for stateless JWT APIs, and protects endpoints.
  - `WebSocketConfig.java`: Enables and configures STOMP messaging over WebSockets for low-latency real-time communication.
- **`src/main/java/com/whiteboard/controllers/`**
  - `AuthController.java`: Handles `/login` and `/register` REST endpoints, verifying credentials and issuing JWTs.
  - `BoardController.java`: Handles REST endpoints for creating new boards and retrieving the massive JSON canvas payload.
  - `CanvasSocketController.java`: The heart of real-time syncing. Listens to WebSockets for `/draw` and `/save` events and broadcasts them instantly to clients in the exact same room/board.
- **`src/main/java/com/whiteboard/models/`**
  - Documents mapped exactly to MongoDB structures (`User` and `Board`). The `canvasData` holds the massive JSON output stringified from Fabric.js.
- **`src/main/java/com/whiteboard/security/`**
  - Contains JWT utility methods and the `AuthTokenFilter` to ensure APIs are shielded efficiently.
- **`src/main/java/com/whiteboard/services/`**
  - `CanvasService.java`: Saves the debounced canvas state to MongoDB.

### `/frontend` (React + Vite + Fabric.js)
The frontend handles the interactive user experience, rendering the canvas, and establishing real-time synchronization.
- **`src/api/api.js`**: An Axios interceptor setup that automatically attaches the logged-in user's JWT token to every outgoing HTTP request.
- **`src/components/Auth/`**: `Login.jsx` & `Register.jsx` to securely authenticate the user.
- **`src/components/Dashboard/`**: `Dashboard.jsx`, the landing page showing current boards and allowing users to generate a new custom whiteboard dynamically.
- **`src/components/Whiteboard/`**: `Whiteboard.jsx`
  - **The Canvas Engine**: Utilizes `Fabric.js` native HTML5 `<canvas>` wrapper for high-performance vectorized drawing.
  - **The Sync Engine**: Uses `@stomp/stompjs` to hold open a socket connection to Spring Boot. 
  - *How it works*: Every time a user draws a single stroke (`path:created` event), only that tiny mathematical stroke data is fired to Spring Boot. Spring Boot broadcasts it back. The React app catches the incoming stomp message and runs `canvas.add(stroke)` to mirror the movement.
  - *Debounced Saving*: Instead of hammering MongoDB 60 times a second, the application throttles canvas state saving to run exactly 3 seconds *after* a user completes their drawing cluster.

## 🛠️ How it works (Data Synchronization strategy)

1. **Persistent State Loading:** When opening a board, the app makes an HTTP GET request to MongoDB. It fetches the massive `canvasData` JSON.
2. **Real-time Delta Syncing:** When User A draws a line, they do NOT upload the massive JSON array. They only upload the tiny *new line* math over WebSocket STOMP.
3. **Broadcasting:** The Spring Boot controller `CanvasSocketController` turns around and blasts that tiny segment to User B.
4. **Resolution:** User B's canvas grabs the segment and draws the vector instantly.
5. **Debouncing:** When traffic dies down for 3 seconds, the Frontend forces the backend to commit the full JSON snapshot back to MongoDB.

## 🏃 Getting Started (Local Development)

### Prerequisites
- Java 17+ installed.
- Node.js (v18+) installed.
- MongoDB running locally on `localhost:27017` (default).

### 1. Start the Spring Boot Backend
```bash
cd backend
./mvnw spring-boot:run
```
*(The backend will run on `http://localhost:8080`)*

### 2. Start the React Frontend
```bash
cd frontend
npm install
npm run dev
```
*(The frontend will run on `http://localhost:5173`)*

Open your browser to `http://localhost:5173`, create an account, create a new board, and open that same board in two different browser windows to watch the real-time syncing unfold!
