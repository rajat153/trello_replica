import { Request, Response, NextFunction } from 'express';
import { BoardList } from '../models/BoardList';
import { Board } from '../models/Board';
import { Card } from '../models/Card';

export const createList = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { boardId, name } = req.body;
    if (!boardId || !name) {
      return res.status(400).json({ error: 'boardId and name are required.' });
    }

    const board = await Board.findById(boardId);
    if (!board) {
      return res.status(404).json({ error: 'Associated Board not found.' });
    }

    const list = new BoardList({ name, board: boardId });
    await list.save();
    res.status(201).json(list);
  } catch (error) {
    next(error);
  }
};

export const getListById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const list = await BoardList.findById(id);
    if (!list) {
      return res.status(404).json({ error: 'BoardList not found.' });
    }

    const cards = await Card.find({ list: id }).populate('assignedUser').sort({ createdAt: 1 });
    res.json({
      ...list.toJSON(),
      cards
    });
  } catch (error) {
    next(error);
  }
};

export const updateList = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const { name } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'BoardList name is required.' });
    }

    const list = await BoardList.findById(id);
    if (!list) {
      return res.status(404).json({ error: 'BoardList not found.' });
    }

    list.name = name;
    await list.save();
    res.json(list);
  } catch (error) {
    next(error);
  }
};

export const deleteList = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const list = await BoardList.findById(id);
    if (!list) {
      return res.status(404).json({ error: 'BoardList not found.' });
    }

    // Cascade delete: delete all cards in this list
    await Card.deleteMany({ list: id });
    await BoardList.findByIdAndDelete(id);

    res.json({ message: 'BoardList and its associated cards deleted successfully.' });
  } catch (error) {
    next(error);
  }
};
