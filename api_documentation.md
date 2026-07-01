# Trello Replica API & Project Documentation

This document describes the design, implementation, setup, and endpoints of the Trello Replica project management system. The project features a Node.js/Express backend (TypeScript & Mongoose) and a React frontend (TypeScript & Vanilla CSS).

---

## Getting Started

### Prerequisites
- Node.js (v20+ recommended)
- npm (v10+ recommended)

No MongoDB installation is needed to run locally! The application automatically initializes a transient `mongodb-memory-server` in development mode.

### Installation
Run the following script at the root directory of the project to install dependencies in both the `/backend` and `/frontend` folders:

```bash
npm run install:all
```

### Running the Application
To launch both the backend API and frontend Vite server concurrently, run:

```bash
npm run dev
```

- **Frontend**: Running on `http://localhost:5173`
- **Backend API**: Running on `http://localhost:5001`

### Running Tests
To execute the automated API validation suite, run:

```bash
npm run test
```

---

## Database Design

The application uses MongoDB managed via Mongoose models. Relationships are defined below:

- **Users**: Standalone directory. Users can be added to any number of Boards.
- **Boards**: Belongs to a project. Holds a list of member `User` references.
- **BoardLists**: A sub-project column that references a parent `Board`.
- **Cards**: A task card that references both a `BoardList` (column) and a parent `Board`. Optionally references an assigned `User`.

### Schema Models

#### 1. User
- `id` (String): Unique MongoDB ID.
- `name` (String, Required): User's full name.
- `email` (String, Required, Unique): Normalized email format validation.

#### 2. Board
- `id` (String): Unique MongoDB ID.
- `name` (String, Required): Board title.
- `privacy` (String, Enum: `["PUBLIC", "PRIVATE"]`): Defaults to `PUBLIC`.
- `url` (String): Automatically populated as `/boards/:id` upon saving.
- `users` (Array of User references): Registered members authorized on this board.

#### 3. BoardList
- `id` (String): Unique MongoDB ID.
- `name` (String, Required): Column name.
- `board` (Board reference, Required): Parent board.

#### 4. Card
- `id` (String): Unique MongoDB ID.
- `name` (String, Required): Task title.
- `description` (String): Defaults to empty string.
- `board` (Board reference, Required): Synchronized parent board ID.
- `list` (BoardList reference, Required): Direct parent column list.
- `assignedUser` (User reference, Nullable): Assigned board member. Defaults to `null` (unassigned).

### Deletion Cascades
- **Delete Board**: Cascade deletes all board lists and cards belonging to that board ID.
- **Delete BoardList**: Cascade deletes all cards belonging to that board list ID.

---

## API Endpoints Catalog

All API endpoints are prefixed with `/api`.

### 1. Users

#### Create User
* **Method**: `POST`
* **Path**: `/api/users`
* **Request Body**:
  ```json
  {
    "name": "Jane Doe",
    "email": "jane@example.com"
  }
  ```
* **Response (201 Created)**:
  ```json
  {
    "id": "64a4b2c...",
    "name": "Jane Doe",
    "email": "jane@example.com",
    "createdAt": "2026-06-27T17:50:00.000Z",
    "updatedAt": "2026-06-27T17:50:00.000Z"
  }
  ```

#### Get All Users
* **Method**: `GET`
* **Path**: `/api/users`
* **Response (200 OK)**:
  ```json
  [
    {
      "id": "64a4b2c...",
      "name": "Jane Doe",
      "email": "jane@example.com"
    }
  ]
  ```

---

### 2. Boards

#### Create Board
* **Method**: `POST`
* **Path**: `/api/boards`
* **Request Body**:
  ```json
  {
    "name": "Sprint Planning Q3",
    "privacy": "PRIVATE" // Optional. Defaults to PUBLIC
  }
  ```
* **Response (201 Created)**:
  ```json
  {
    "id": "64a4c3d...",
    "name": "Sprint Planning Q3",
    "privacy": "PRIVATE",
    "url": "/boards/64a4c3d...",
    "users": [],
    "createdAt": "...",
    "updatedAt": "..."
  }
  ```

#### Get All Boards
* **Method**: `GET`
* **Path**: `/api/boards`
* **Response (200 OK)**:
  ```json
  [
    {
      "id": "64a4c3d...",
      "name": "Sprint Planning Q3",
      "privacy": "PRIVATE",
      "url": "/boards/64a4c3d...",
      "users": []
    }
  ]
  ```

#### Get Single Board Detail
Loads the complete aggregated board hierarchy, populate board users, board columns (lists), and cards in each list.
* **Method**: `GET`
* **Path**: `/api/boards/:id`
* **Response (200 OK)**:
  ```json
  {
    "id": "64a4c3d...",
    "name": "Sprint Planning Q3",
    "privacy": "PRIVATE",
    "url": "/boards/64a4c3d...",
    "users": [
      { "id": "64a4b2c...", "name": "Jane Doe", "email": "jane@example.com" }
    ],
    "lists": [
      {
        "id": "64a4d4e...",
        "name": "To Do",
        "board": "64a4c3d...",
        "cards": [
          {
            "id": "64a4e5f...",
            "name": "Setup DB Router",
            "description": "Install Mongoose schemas",
            "list": "64a4d4e...",
            "board": "64a4c3d...",
            "assignedUser": {
              "id": "64a4b2c...",
              "name": "Jane Doe",
              "email": "jane@example.com"
            }
          }
        ]
      }
    ]
  }
  ```

#### Update Board
* **Method**: `PUT`
* **Path**: `/api/boards/:id`
* **Request Body**:
  ```json
  {
    "name": "Sprint Planning Q3 - Revised",
    "privacy": "PUBLIC"
  }
  ```
* **Response (200 OK)**: Updated board metadata.

#### Add User to Board
* **Method**: `POST`
* **Path**: `/api/boards/:id/users`
* **Request Body**:
  ```json
  {
    "userId": "64a4b2c..."
  }
  ```
* **Response (200 OK)**: Board object with updated `users` array containing the new member.

#### Delete Board
* **Method**: `DELETE`
* **Path**: `/api/boards/:id`
* **Response (200 OK)**:
  ```json
  { "message": "Board and all its associated lists and cards deleted successfully." }
  ```

---

### 3. BoardLists (Columns)

#### Create List
* **Method**: `POST`
* **Path**: `/api/lists`
* **Request Body**:
  ```json
  {
    "boardId": "64a4c3d...",
    "name": "In Progress"
  }
  ```
* **Response (201 Created)**: Created BoardList object.

#### Get List by ID
* **Method**: `GET`
* **Path**: `/api/lists/:id`
* **Response (200 OK)**: BoardList object with populated array of nested `cards`.

#### Update List
* **Method**: `PUT`
* **Path**: `/api/lists/:id`
* **Request Body**:
  ```json
  {
    "name": "Doing"
  }
  ```

#### Delete List
* **Method**: `DELETE`
* **Path**: `/api/lists/:id`
* **Response (200 OK)**:
  ```json
  { "message": "BoardList and its associated cards deleted successfully." }
  ```

---

### 4. Cards (Tasks)

#### Create Card
* **Method**: `POST`
* **Path**: `/api/cards`
* **Request Body**:
  ```json
  {
    "listId": "64a4d4e...",
    "name": "Code API router",
    "description": "Write controller methods" // Optional
  }
  ```
* **Response (201 Created)**: Created Card object (unassigned/null by default, board ID derived automatically).

#### Get Card by ID
* **Method**: `GET`
* **Path**: `/api/cards/:id`
* **Response (200 OK)**: Card details with populated `assignedUser`.

#### Update Card Attributes
* **Method**: `PUT`
* **Path**: `/api/cards/:id`
* **Request Body**:
  ```json
  {
    "name": "Code API router (Part 1)",
    "description": "Complete routes, middleware remaining"
  }
  ```

#### Assign/Unassign User
Validates that the assigned user is a member of this card's board.
* **Method**: `PUT`
* **Path**: `/api/cards/:id/assign`
* **Request Body** (To Assign):
  ```json
  {
    "userId": "64a4b2c..."
  }
  ```
* **Request Body** (To Unassign):
  ```json
  {
    "userId": null
  }
  ```
* **Response (200 OK)**: Updated card object with populated `assignedUser`.
* **Errors (400 Bad Request)**: Returned if the `userId` is valid but that user has not been added to the board's member directory.

#### Move Card
Validates that the target list belongs to the same board as the card.
* **Method**: `PUT`
* **Path**: `/api/cards/:id/move`
* **Request Body**:
  ```json
  {
    "targetListId": "64a4d7z..."
  }
  ```
* **Response (200 OK)**: Updated card object.
* **Errors (400 Bad Request)**: Returned if the target list belongs to a different board.

#### Delete Card
* **Method**: `DELETE`
* **Path**: `/api/cards/:id`
* **Response (200 OK)**: Success message.

---

## Postman API Collection Testing
We have exported the API collection file:
[trello_replica.postman_collection.json](file:///Users/rajatchaurasia/Developer/My%20Projects/trello_replica/trello_replica.postman_collection.json)

1. Open Postman.
2. Click **Import** in the top navigation header.
3. Drag and drop the `trello_replica.postman_collection.json` file.
4. Set the environment variable `base_url` to `http://localhost:5001/api` (the collection includes a default collection-level variable for this).
5. Open the folder and run requests. Update path variables like `:id` or request bodies using IDs generated in your active server process.
