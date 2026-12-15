import { Router } from 'express';
import { listItems } from '../db.js';
import { answerQuestion } from '../services/answer.js';
import { ingest } from '../services/ingest.js';
import { parseIngestBody, parseQueryBody } from '../validation.js';

export const api = Router();

api.post('/ingest', async (req, res) => {
  const item = await ingest(parseIngestBody(req.body));
  res.status(201).json({ item });
});

api.get('/items', (req, res) => {
  res.json({ items: listItems() });
});

api.post('/query', async (req, res) => {
  const { question } = parseQueryBody(req.body);
  res.json(await answerQuestion(question));
});
