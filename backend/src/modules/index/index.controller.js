const indexService = require('./index.service');

exports.generateIndex = async (req, res, next) => {
  try {
    const { journalId } = req.params;
    const entries = await indexService.generateIndex(journalId, req.userId);
    res.json({ message: 'Index generated successfully', entries });
  } catch (error) {
    next(error);
  }
};

exports.getIndex = async (req, res, next) => {
  try {
    const { journalId } = req.params;
    const entries = await indexService.getIndex(journalId, req.userId);
    res.json(entries);
  } catch (error) {
    next(error);
  }
};

exports.searchIndex = async (req, res, next) => {
  try {
    const { journalId } = req.params;
    const { q } = req.query;
    if (!q) {
      return res.status(400).json({ error: 'Search query required' });
    }
    const entries = await indexService.searchIndex(journalId, q, req.userId);
    res.json(entries);
  } catch (error) {
    next(error);
  }
};