const pageService = require('./page.service');

exports.createPage = async (req, res, next) => {
  try {
    const page = await pageService.createPage(
      req.params.journalId,
      req.userId,
      req.body
    );
    res.status(201).json(page);
  } catch (error) {
    next(error);
  }
};

exports.getPages = async (req, res, next) => {
  try {
    const { limit, offset, fromDate, toDate, pageNumber } = req.query;
    const result = await pageService.getPages(
      req.params.journalId,
      req.userId,
      { limit, offset, fromDate, toDate, pageNumber }
    );
    res.json(result);
  } catch (error) {
    next(error);
  }
};

exports.getPageById = async (req, res, next) => {
  try {
    const page = await pageService.getPageById(req.params.id, req.userId);
    res.json(page);
  } catch (error) {
    next(error);
  }
};

exports.getPageByNumber = async (req, res, next) => {
  try {
    const page = await pageService.getPageByNumber(
      req.params.journalId,
      req.params.pageNumber,
      req.userId
    );
    res.json(page);
  } catch (error) {
    next(error);
  }
};

exports.updatePageContent = async (req, res, next) => {
  try {
    const page = await pageService.updatePageContent(
      req.params.id,
      req.userId,
      req.body
    );
    res.json(page);
  } catch (error) {
    next(error);
  }
};

exports.updatePageMetadata = async (req, res, next) => {
  try {
    const page = await pageService.updatePageMetadata(
      req.params.id,
      req.userId,
      req.body
    );
    res.json(page);
  } catch (error) {
    next(error);
  }
};

exports.deletePage = async (req, res, next) => {
  try {
    await pageService.deletePage(req.params.id, req.userId);
    res.json({ message: 'Page deleted successfully' });
  } catch (error) {
    next(error);
  }
};

exports.getAdjacentPage = async (req, res, next) => {
  try {
    const { journalId, pageNumber, direction } = req.params;
    const page = await pageService.getAdjacentPage(
      journalId,
      pageNumber,
      direction,
      req.userId
    );
    res.json(page);
  } catch (error) {
    next(error);
  }
};

exports.getPagesByDate = async (req, res, next) => {
  try {
    const { journalId, date } = req.params;
    const pages = await pageService.getPagesByDate(
      journalId,
      date,
      req.userId
    );
    res.json(pages);
  } catch (error) {
    next(error);
  }
};

exports.copyPage = async (req, res, next) => {
  try {
    const { pageId, targetJournalId } = req.body;
    const page = await pageService.copyPage(
      pageId,
      targetJournalId,
      req.userId
    );
    res.status(201).json(page);
  } catch (error) {
    next(error);
  }
};