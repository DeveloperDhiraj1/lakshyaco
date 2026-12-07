const CodeLabProgress = require('../models/CodeLabProgress');
const { publicChallenges, validateChallengeSolution, validateArcadeAttempt, validateArcadeRound } = require('../data/codeLabChallenges');

const emptyProgress = () => ({ completedChallenges: [], completedIds: [], totalXp: 0 });

const serializeProgress = (progress) => {
  if (!progress) return emptyProgress();
  const completedChallenges = (progress.completedChallenges || []).map((item) => ({
    challengeId: item.challengeId,
    xp: item.xp,
    completedAt: item.completedAt
  }));
  return {
    completedChallenges,
    completedIds: completedChallenges.map((item) => item.challengeId),
    totalXp: progress.totalXp || 0,
    lastActivityAt: progress.lastActivityAt || null
  };
};

exports.listChallenges = (_req, res) => {
  res.set('Cache-Control', 'private, max-age=60');
  res.status(200).json({ success: true, data: publicChallenges() });
};

exports.getProgress = async (req, res, next) => {
  try {
    const progress = await CodeLabProgress.findOne({ user: req.user._id }).lean();
    res.set('Cache-Control', 'private, no-store');
    res.status(200).json({ success: true, data: serializeProgress(progress) });
  } catch (error) {
    next(error);
  }
};

exports.checkArcadeRound = (req, res) => {
  const challengeId = String(req.params.challengeId || '').trim();
  const { challenge, valid, correct, explanation, error } = validateArcadeRound(
    challengeId,
    req.body?.roundIndex,
    req.body?.optionIndex
  );
  if (!challenge) {
    return res.status(404).json({ success: false, message: 'CodeLab arcade level not found.' });
  }
  if (!valid) {
    return res.status(400).json({ success: false, message: error });
  }
  res.set('Cache-Control', 'private, no-store');
  return res.status(200).json({
    success: true,
    data: { correct, ...(explanation ? { explanation } : {}) }
  });
};

exports.completeChallenge = async (req, res, next) => {
  try {
    const challengeId = String(req.params.challengeId || '').trim();
    if (req.body?.mode !== undefined && req.body.mode !== 'arcade') {
      return res.status(400).json({ success: false, message: 'Unsupported CodeLab completion mode.' });
    }
    const validation = req.body?.mode === 'arcade'
      ? validateArcadeAttempt(challengeId, req.body.answers)
      : validateChallengeSolution(challengeId, req.body);
    const { challenge, valid, checks, error } = validation;
    if (!challenge) {
      return res.status(404).json({ success: false, message: 'CodeLab mission not found.' });
    }
    if (error) {
      return res.status(400).json({ success: false, message: error });
    }
    if (!valid) {
      return res.status(422).json({
        success: false,
        message: req.body?.mode === 'arcade'
          ? 'The arcade answers did not pass. Play the rounds again and try once more.'
          : 'Some mission requirements are still missing.',
        data: { checks }
      });
    }

    const userId = req.user._id;
    try {
      await CodeLabProgress.updateOne(
        { user: userId },
        { $setOnInsert: { user: userId } },
        { upsert: true, setDefaultsOnInsert: true }
      );
    } catch (createError) {
      // Two first-time completions can race to create the user's singleton progress document.
      if (createError.code !== 11000) throw createError;
    }

    const completion = {
      challengeId: challenge.id,
      xp: challenge.xp,
      completedAt: new Date()
    };
    const update = await CodeLabProgress.updateOne(
      { user: userId, 'completedChallenges.challengeId': { $ne: challenge.id } },
      {
        $push: { completedChallenges: completion },
        $inc: { totalXp: challenge.xp },
        $set: { lastActivityAt: completion.completedAt }
      }
    );

    const progress = await CodeLabProgress.findOne({ user: userId }).lean();
    res.set('Cache-Control', 'private, no-store');
    res.status(update.modifiedCount ? 201 : 200).json({
      success: true,
      message: update.modifiedCount ? 'Mission completion saved.' : 'This mission is already complete.',
      data: serializeProgress(progress)
    });
  } catch (error) {
    next(error);
  }
};
