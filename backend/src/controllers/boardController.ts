import { Request, Response, NextFunction } from 'express';
import { Board } from '../models/Board';
import { BoardList } from '../models/BoardList';
import { Card } from '../models/Card';
import { User } from '../models/User';

export const createBoard = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name, privacy } = req.body;
    if (!name) {
      return res.status(400).json({ error: 'Board name is required.' });
    }
    const board = new Board({ name, privacy });
    await board.save();
    res.status(201).json(board);
  } catch (error) {
    next(error);
  }
};

export const getBoards = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const boards = await Board.find().populate('users').sort({ createdAt: -1 });
    res.json(boards);
  } catch (error) {
    next(error);
  }
};

export const getBoardById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const board = await Board.findById(id).populate('users');
    if (!board) {
      return res.status(404).json({ error: 'Board not found.' });
    }

    const lists = await BoardList.find({ board: id }).sort({ createdAt: 1 });
    const cards = await Card.find({ board: id }).populate('assignedUser').sort({ createdAt: 1 });

    const listsWithCards = lists.map((list) => {
      const listJson = list.toJSON();
      return {
        ...listJson,
        cards: cards.filter((card) => card.list.toString() === list._id.toString())
      };
    });

    res.json({
      ...board.toJSON(),
      lists: listsWithCards
    });
  } catch (error) {
    next(error);
  }
};

export const updateBoard = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const { name, privacy } = req.body;

    const board = await Board.findById(id);
    if (!board) {
      return res.status(404).json({ error: 'Board not found.' });
    }

    if (name !== undefined) board.name = name;
    if (privacy !== undefined) board.privacy = privacy;

    await board.save();
    res.json(board);
  } catch (error) {
    next(error);
  }
};

export const deleteBoard = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const board = await Board.findById(id);
    if (!board) {
      return res.status(404).json({ error: 'Board not found.' });
    }

    // Cascade delete: Delete all lists and cards on this board
    await Card.deleteMany({ board: id });
    await BoardList.deleteMany({ board: id });
    await Board.findByIdAndDelete(id);

    res.json({ message: 'Board and all its associated lists and cards deleted successfully.' });
  } catch (error) {
    next(error);
  }
};

export const addUserToBoard = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({ error: 'User ID is required.' });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ error: 'User to add not found.' });
    }

    const board = await Board.findById(id);
    if (!board) {
      return res.status(404).json({ error: 'Board not found.' });
    }

    // Use $addToSet to add unique element to array
    const updatedBoard = await Board.findByIdAndUpdate(
      id,
      { $addToSet: { users: userId } },
      { new: true }
    ).populate('users');

    res.json(updatedBoard);
  } catch (error) {
    next(error);
  }
};
