import { Router } from 'express';
import {
  createCard,
  getCardById,
  updateCard,
  deleteCard,
  assignUserToCard,
  moveCard
} from '../controllers/cardController';

const router = Router();

router.post('/', createCard);
router.get('/:id', getCardById);
router.put('/:id', updateCard);
router.delete('/:id', deleteCard);
router.put('/:id/assign', assignUserToCard);
router.put('/:id/move', moveCard);

export default router;
