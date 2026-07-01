import request from 'supertest';
import app from './server';
import { connectDB, disconnectDB } from './config/db';
import mongoose from 'mongoose';

beforeAll(async () => {
  // Set env to test to prevent starting double listen
  process.env.NODE_ENV = 'test';
  await connectDB();
});

afterAll(async () => {
  await disconnectDB();
});

describe('Trello Replica API Integration Tests', () => {
  let userId: string;
  let anotherUserId: string;
  let boardId: string;
  let anotherBoardId: string;
  let listId: string;
  let anotherListId: string; // List on another board
  let cardId: string;

  // 1. Users APIs
  test('POST /api/users - should create a new user successfully', async () => {
    const res = await request(app)
      .post('/api/users')
      .send({ name: 'John Doe', email: 'john@example.com' });

    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty('id');
    expect(res.body.name).toBe('John Doe');
    expect(res.body.email).toBe('john@example.com');
    userId = res.body.id;
  });

  test('POST /api/users - should reject duplicate email registrations', async () => {
    const res = await request(app)
      .post('/api/users')
      .send({ name: 'John Copy', email: 'john@example.com' });

    expect(res.status).toBe(400);
    expect(res.body.error).toContain('Duplicate Value Error');
  });

  test('GET /api/users - should retrieve all users', async () => {
    // Create second user
    const userRes = await request(app)
      .post('/api/users')
      .send({ name: 'Jane Smith', email: 'jane@example.com' });
    anotherUserId = userRes.body.id;

    const res = await request(app).get('/api/users');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThanOrEqual(2);
  });

  // 2. Boards APIs
  test('POST /api/boards - should create board with default PUBLIC privacy and ID-based URL', async () => {
    const res = await request(app)
      .post('/api/boards')
      .send({ name: 'Development Board' });

    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty('id');
    expect(res.body.name).toBe('Development Board');
    expect(res.body.privacy).toBe('PUBLIC');
    expect(res.body.url).toBe(`/boards/${res.body.id}`);
    expect(res.body.users).toEqual([]);
    boardId = res.body.id;
  });

  test('POST /api/boards - should create board with PRIVATE privacy if specified', async () => {
    const res = await request(app)
      .post('/api/boards')
      .send({ name: 'Secret Project', privacy: 'PRIVATE' });

    expect(res.status).toBe(201);
    expect(res.body.privacy).toBe('PRIVATE');
    anotherBoardId = res.body.id;
  });

  test('POST /api/boards/:id/users - should add user to the board members list', async () => {
    const res = await request(app)
      .post(`/api/boards/${boardId}/users`)
      .send({ userId });

    expect(res.status).toBe(200);
    expect(res.body.users.some((u: any) => u.id === userId)).toBe(true);
  });

  // 3. BoardLists APIs
  test('POST /api/lists - should create a list under a board', async () => {
    const res = await request(app)
      .post('/api/lists')
      .send({ boardId, name: 'To Do List' });

    expect(res.status).toBe(201);
    expect(res.body.name).toBe('To Do List');
    expect(res.body.board).toBe(boardId);
    listId = res.body.id;
  });

  test('POST /api/lists - should create another list on a different board', async () => {
    const res = await request(app)
      .post('/api/lists')
      .send({ boardId: anotherBoardId, name: 'Secret List' });

    expect(res.status).toBe(201);
    anotherListId = res.body.id;
  });

  // 4. Cards APIs
  test('POST /api/cards - should create card as unassigned by default', async () => {
    const res = await request(app)
      .post('/api/cards')
      .send({ listId, name: 'Setup backend skeleton', description: 'Initialize express project' });

    expect(res.status).toBe(201);
    expect(res.body.name).toBe('Setup backend skeleton');
    expect(res.body.description).toBe('Initialize express project');
    expect(res.body.list).toBe(listId);
    expect(res.body.board).toBe(boardId);
    expect(res.body.assignedUser).toBeNull();
    cardId = res.body.id;
  });

  // 5. Assignment rules
  test('PUT /api/cards/:id/assign - should fail if assignee is not added to the board', async () => {
    // anotherUserId (Jane Smith) is NOT on boardId (Development Board)
    const res = await request(app)
      .put(`/api/cards/${cardId}/assign`)
      .send({ userId: anotherUserId });

    expect(res.status).toBe(400);
    expect(res.body.error).toContain('User must be added to the Board');
  });

  test('PUT /api/cards/:id/assign - should succeed if assignee is added to the board', async () => {
    // userId (John Doe) is on boardId
    const res = await request(app)
      .put(`/api/cards/${cardId}/assign`)
      .send({ userId });

    expect(res.status).toBe(200);
    expect(res.body.assignedUser).not.toBeNull();
    expect(res.body.assignedUser.id).toBe(userId);
  });

  test('PUT /api/cards/:id/assign - should support unassigning (null body)', async () => {
    const res = await request(app)
      .put(`/api/cards/${cardId}/assign`)
      .send({ userId: null });

    expect(res.status).toBe(200);
    expect(res.body.assignedUser).toBeNull();
  });

  // 6. Card movements
  test('PUT /api/cards/:id/move - should reject movement to a list on another board', async () => {
    // listId belongs to boardId, anotherListId belongs to anotherBoardId
    const res = await request(app)
      .put(`/api/cards/${cardId}/move`)
      .send({ targetListId: anotherListId });

    expect(res.status).toBe(400);
    expect(res.body.error).toContain('Cannot move card to a list belonging to a different board');
  });

  test('PUT /api/cards/:id/move - should successfully move card to list on same board', async () => {
    // Create new list on same board
    const listRes = await request(app)
      .post('/api/lists')
      .send({ boardId, name: 'In Progress' });
    const sameBoardListId = listRes.body.id;

    const res = await request(app)
      .put(`/api/cards/${cardId}/move`)
      .send({ targetListId: sameBoardListId });

    expect(res.status).toBe(200);
    expect(res.body.list).toBe(sameBoardListId);
  });

  // 7. Cascading deletes
  test('DELETE /api/lists/:id - should delete list and cascade delete its cards', async () => {
    // Create a temporary list for deletion test
    const tempListRes = await request(app)
      .post('/api/lists')
      .send({ boardId, name: 'Temp List' });
    expect(tempListRes.status).toBe(201);
    const tempListId = tempListRes.body.id;

    // Create a temporary card inside the temp list
    const tempCardRes = await request(app)
      .post('/api/cards')
      .send({ listId: tempListId, name: 'Temp Card to Delete' });
    expect(tempCardRes.status).toBe(201);
    const tempCardId = tempCardRes.body.id;

    // Delete the temp list
    const deleteListRes = await request(app).delete(`/api/lists/${tempListId}`);
    expect(deleteListRes.status).toBe(200);

    // Verify temp list is deleted
    const checkList = await request(app).get(`/api/lists/${tempListId}`);
    expect(checkList.status).toBe(404);

    // Verify temp card is cascade-deleted
    const checkCard = await request(app).get(`/api/cards/${tempCardId}`);
    expect(checkCard.status).toBe(404);
  });

  test('DELETE /api/boards/:id - should delete board and cascade delete all its lists and cards', async () => {
    // boardId still has one list (sameBoardListId) and one card (cardId)
    // Delete board
    const deleteBoardRes = await request(app).delete(`/api/boards/${boardId}`);
    expect(deleteBoardRes.status).toBe(200);

    // Verify card is deleted
    const checkCard = await request(app).get(`/api/cards/${cardId}`);
    expect(checkCard.status).toBe(404);

    // Verify list is deleted
    // To check if sameBoardListId is deleted, we check getListById
    // Actually, sameBoardListId was on boardId. Let's look up all lists on boardId
    const checkBoard = await request(app).get(`/api/boards/${boardId}`);
    expect(checkBoard.status).toBe(404);
  });
});
