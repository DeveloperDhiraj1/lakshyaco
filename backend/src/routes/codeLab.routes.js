const express = require('express');
const { protect } = require('../middlewares/auth.middleware');
const { codeLabSubmitLimiter } = require('../middlewares/rateLimiter');
const controller = require('../controllers/codeLab.controller');

const router = express.Router();
router.use(protect);
router.get('/challenges', controller.listChallenges);
router.get('/progress', controller.getProgress);
router.post('/challenges/:challengeId/round', codeLabSubmitLimiter, controller.checkArcadeRound);
router.post('/challenges/:challengeId/complete', codeLabSubmitLimiter, controller.completeChallenge);

module.exports = router;
