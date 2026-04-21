# Task-Manager

A simple web application for managing tasks, built with Node.js, Express, and MySQL. This project features user authentication and CRUD (Create, Read, Update, Delete) operations for tasks.

## Features

- User registration and login (using `bcryptjs` and `jsonwebtoken`).
- Create, View, and Delete tasks.
- Responsive dashboard UI.
- Secure API routes with JWT middleware.

## Prerequisites

- Node.js installed.
- MySQL server installed and running.

## Database Setup

1. Start your MySQL server.
2. Create a database named `WebDB`.
3. Use the following SQL command to create the `users` and `tasks` tables (assuming they are set up this way based on the project structure):

```sql
CREATE DATABASE WebDB;
USE WebDB;

CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL
);

CREATE TABLE tasks (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    title VARCHAR(255) NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
```

4. Update `db.js` or your `.env` file with your MySQL credentials (if they differ from the defaults in the project).

## Getting Started

1. Clone the repository:
   ```bash
   git clone https://github.com/Ommali8421/Task-Manager.git
   cd Task-Manager
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Configure environment variables:
   Create a `.env` file in the root directory and add your secret key:
   ```env
   JWT_SECRET=your_jwt_secret_here
   ```

4. Start the server:
   ```bash
   npm start
   ```

5. Open your browser and navigate to `http://localhost:5000` (or the port specified in `server.js`).

## Technologies Used

- **Backend**: Node.js, Express
- **Database**: MySQL
- **Authentication**: JWT, bcryptjs
- **Frontend**: HTML, CSS, JavaScript
