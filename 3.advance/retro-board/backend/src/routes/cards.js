const router = require('express').Router();
const Card = require('../models/Card');

// GET /api/cards — return all cards sorted newest first
router.get('/', async (req, res) => {
  try {
    const cards = await Card.find().sort({ createdAt: -1 });
    res.json(cards);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/cards — create a new card
router.post('/', async (req, res) => {
  try {
    const card = new Card({
      content: req.body.content,
      category: req.body.category,
    });
    const saved = await card.save();
    res.status(201).json(saved);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE /api/cards/:id — delete a card by its MongoDB ObjectId
router.delete('/:id', async (req, res) => {
  try {
    const deleted = await Card.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Card not found' });
    res.json({ message: 'Card deleted', id: req.params.id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
