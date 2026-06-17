const journalService = require('./journal.service');

exports.createJournal = async (req, res, next) => {
  try {
    const journal = await journalService.createJournal(req.userId, req.body);
    res.status(201).json(journal);
  } catch (error) {
    next(error);
  }
};

exports.getJournals = async (req, res, next) => {
  try {
    const { limit, offset, type, includeArchived } = req.query;
    const result = await journalService.getJournals(req.userId, {
      limit,
      offset,
      type,
      includeArchived: includeArchived === 'true'
    });
    res.json(result);
  } catch (error) {
    next(error);
  }
};

exports.getJournalById = async (req, res, next) => {
  try {
    const journal = await journalService.getJournalById(req.userId, req.params.id);
    res.json(journal);
  } catch (error) {
    next(error);
  }
};

exports.updateJournal = async (req, res, next) => {
  try {
    const journal = await journalService.updateJournal(req.userId, req.params.id, req.body);
    res.json(journal);
  } catch (error) {
    next(error);
  }
};

exports.deleteJournal = async (req, res, next) => {
  try {
    const { permanent } = req.query;
    await journalService.deleteJournal(req.userId, req.params.id, permanent === 'true');
    res.json({ message: 'Journal deleted successfully' });
  } catch (error) {
    next(error);
  }
};

exports.toggleFavorite = async (req, res, next) => {
  try {
    const journal = await journalService.toggleFavorite(req.userId, req.params.id);
    res.json(journal);
  } catch (error) {
    next(error);
  }
};

exports.archiveJournal = async (req, res, next) => {
  try {
    const journal = await journalService.archiveJournal(req.userId, req.params.id);
    res.json(journal);
  } catch (error) {
    next(error);
  }
};

exports.getJournalStats = async (req, res, next) => {
  try {
    const stats = await journalService.getJournalStats(req.userId);
    res.json(stats);
  } catch (error) {
    next(error);
  }
};