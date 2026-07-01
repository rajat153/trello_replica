import axios from 'axios';

const API_BASE_URL = 'http://localhost:5001/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

export interface User {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

export interface Card {
  id: string;
  name: string;
  description: string;
  list: string;
  board: string;
  assignedUser: User | null;
  createdAt: string;
}

export interface BoardList {
  id: string;
  name: string;
  board: string;
  cards: Card[];
  createdAt: string;
}

export interface Board {
  id: string;
  name: string;
  privacy: 'PUBLIC' | 'PRIVATE';
  url: string;
  users: User[];
  lists: BoardList[];
  createdAt: string;
}

export const userAPI = {
  getUsers: async () => {
    const response = await api.get<User[]>('/users');
    return response.data;
  },
  createUser: async (name: string, email: string) => {
    const response = await api.post<User>('/users', { name, email });
    return response.data;
  }
};

export const boardAPI = {
  getBoards: async () => {
    const response = await api.get<Board[]>('/boards');
    return response.data;
  },
  getBoardById: async (id: string) => {
    const response = await api.get<Board>(`/boards/${id}`);
    return response.data;
  },
  createBoard: async (name: string, privacy: 'PUBLIC' | 'PRIVATE' = 'PUBLIC') => {
    const response = await api.post<Board>('/boards', { name, privacy });
    return response.data;
  },
  updateBoard: async (id: string, name?: string, privacy?: 'PUBLIC' | 'PRIVATE') => {
    const response = await api.put<Board>(`/boards/${id}`, { name, privacy });
    return response.data;
  },
  deleteBoard: async (id: string) => {
    const response = await api.delete<{ message: string }>(`/boards/${id}`);
    return response.data;
  },
  addUserToBoard: async (boardId: string, userId: string) => {
    const response = await api.post<Board>(`/boards/${boardId}/users`, { userId });
    return response.data;
  }
};

export const listAPI = {
  createList: async (boardId: string, name: string) => {
    const response = await api.post<BoardList>('/lists', { boardId, name });
    return response.data;
  },
  updateList: async (listId: string, name: string) => {
    const response = await api.put<BoardList>(`/lists/${listId}`, { name });
    return response.data;
  },
  deleteList: async (listId: string) => {
    const response = await api.delete<{ message: string }>(`/lists/${listId}`);
    return response.data;
  }
};

export const cardAPI = {
  createCard: async (listId: string, name: string, description?: string) => {
    const response = await api.post<Card>('/cards', { listId, name, description });
    return response.data;
  },
  getCardById: async (id: string) => {
    const response = await api.get<Card>(`/cards/${id}`);
    return response.data;
  },
  updateCard: async (id: string, name?: string, description?: string) => {
    const response = await api.put<Card>(`/cards/${id}`, { name, description });
    return response.data;
  },
  deleteCard: async (id: string) => {
    const response = await api.delete<{ message: string }>(`/cards/${id}`);
    return response.data;
  },
  assignUser: async (cardId: string, userId: string | null) => {
    const response = await api.put<Card>(`/cards/${cardId}/assign`, { userId });
    return response.data;
  },
  moveCard: async (cardId: string, targetListId: string) => {
    const response = await api.put<Card>(`/cards/${cardId}/move`, { targetListId });
    return response.data;
  }
};
