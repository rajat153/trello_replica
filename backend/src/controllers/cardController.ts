import { Request, Response, NextFunction } from 'express';
import { Card } from '../models/Card';
import { BoardList } from '../models/BoardList';
import { Board } from '../models/Board';
import { User } from '../models/User';

export const createCard = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { listId, name, description } = req.body;
    if (!listId || !name) {
      return res.status(400).json({ error: 'listId and name are required.' });
    }

    const list = await BoardList.findById(listId);
    if (!list) {
      return res.status(404).json({ error: 'Associated BoardList not found.' });
    }

    const card = new Card({
      name,
      description: description || '',
      list: listId,
      board: list.board,
      assignedUser: null // unassigned by default
    });

    await card.save();
    res.status(201).json(card);
  } catch (error) {
    next(error);
  }
};

export const getCardById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const card = await Card.findById(id).populate('assignedUser');
    if (!card) {
      return res.status(404).json({ error: 'Card not found.' });
    }
    res.json(card);
  } catch (error) {
    next(error);
  }
};

export const updateCard = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const { name, description } = req.body;

    const card = await Card.findById(id);
    if (!card) {
      return res.status(404).json({ error: 'Card not found.' });
    }

    if (name !== undefined) card.name = name;
    if (description !== undefined) card.description = description;

    await card.save();
    res.json(card);
  } catch (error) {
    next(error);
  }
};

export const deleteCard = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const card = await Card.findByIdAndDelete(id);
    if (!card) {
      return res.status(404).json({ error: 'Card not found.' });
    }
    res.json({ message: 'Card deleted successfully.' });
  } catch (error) {
    next(error);
  }
};

export const assignUserToCard = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const { userId } = req.body; // Can be string or null

    const card = await Card.findById(id);
    if (!card) {
      return res.status(404).json({ error: 'Card not found.' });
    }

    if (userId === null || userId === undefined || userId === '') {
      card.assignedUser = null;
      await card.save();
      const updatedCard = await Card.findById(id).populate('assignedUser');
      return res.json(updatedCard);
    }

    // Verify user exists
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    // Verify user is in the board
    const board = await Board.findById(card.board);
    if (!board) {
      return res.status(404).json({ error: 'Board associated with this card not found.' });
    }

    const isMember = board.users.some((memberId) => memberId.toString() === userId.toString());
    if (!isMember) {
      return res.status(400).json({ error: 'User must be added to the Board before being assigned to this Card.' });
    }

    card.assignedUser = userId as any;
    await card.save();
    const updatedCard = await Card.findById(id).populate('assignedUser');
    res.json(updatedCard);
  } catch (error) {
    next(error);
  }
};

export const moveCard = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const { targetListId } = req.body;

    if (!targetListId) {
      return res.status(400).json({ error: 'targetListId is required.' });
    }

    const card = await Card.findById(id);
    if (!card) {
      return res.status(404).json({ error: 'Card not found.' });
    }

    const targetList = await BoardList.findById(targetListId);
    if (!targetList) {
      return res.status(404).json({ error: 'Target BoardList not found.' });
    }

    // Verify target list is in the same board
    if (targetList.board.toString() !== card.board.toString()) {
      return res.status(400).json({ error: 'Cannot move card to a list belonging to a different board.' });
    }

    card.list = targetListId;
    await card.save();
    const updatedCard = await Card.findById(id).populate('assignedUser');
    res.json(updatedCard);
  } catch (error) {
    next(error);
  }
};
