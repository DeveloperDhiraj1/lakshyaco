const { publicChallenges, validateChallengeSolution, validateArcadeAttempt, validateArcadeRound } = require('../src/data/codeLabChallenges');

describe('CodeLab challenge catalog and validation', () => {
  test('exposes the public catalog without server validator patterns', () => {
    const catalog = publicChallenges();
    expect(catalog).toHaveLength(6);
    expect(catalog.every((challenge) => !Object.prototype.hasOwnProperty.call(challenge, 'checks'))).toBe(true);
    expect(catalog.every((challenge) => challenge.arcade.rounds.every((round) => !Object.prototype.hasOwnProperty.call(round, 'correctIndex')))).toBe(true);
    expect(catalog.map((challenge) => challenge.id)).toContain('js-progress-calculator');
  });

  test('checks arcade moves on the server without sending the answer key to the client', () => {
    const correct = validateArcadeRound('html-profile-card', 0, 1);
    const incorrect = validateArcadeRound('html-profile-card', 0, 0);
    expect(correct.correct).toBe(true);
    expect(correct.explanation).toMatch(/primary heading/i);
    expect(incorrect.correct).toBe(false);
    expect(incorrect.explanation).toBeUndefined();
    expect(validateArcadeRound('html-profile-card', 50, 0).valid).toBe(false);
  });

  test('only awards arcade completion for the full correct answer sequence', () => {
    expect(validateArcadeAttempt('html-profile-card', [1, 0, 0]).valid).toBe(true);
    expect(validateArcadeAttempt('html-profile-card', [1, 2, 0]).valid).toBe(false);
    expect(validateArcadeAttempt('html-profile-card', [1]).error).toMatch(/every arcade round/i);
  });

  test('does not accept HTML requirements that only appear inside comments', () => {
    const result = validateChallengeSolution('html-profile-card', {
      html: '<!-- <h1>name</h1><p>bio</p><a href="/">profile</a> -->'
    });
    expect(result.valid).toBe(false);
    expect(result.checks.every((check) => !check.passed)).toBe(true);
  });

  test('accepts a completed HTML structure', () => {
    const result = validateChallengeSolution('html-page-skeleton', {
      html: '<header>LakshyaCo</header><main><h1>Study plan</h1></main><footer>Keep learning</footer>'
    });
    expect(result.valid).toBe(true);
  });

  test('does not accept CSS requirements hidden in comments', () => {
    const result = validateChallengeSolution('css-profile-polish', {
      css: '.profile-card { /* padding: 24px; border-radius: 12px; box-shadow: 0 2px 8px #ddd; */ }'
    });
    expect(result.valid).toBe(false);
  });

  test('validates the JavaScript practice structure without executing user code', () => {
    const greeting = validateChallengeSolution('js-greeting', {
      js: 'function greetStudent(name) { return `Hello, ${name}!`; }'
    });
    const progress = validateChallengeSolution('js-progress-calculator', {
      js: 'function calculateProgress(done, total) { if (total === 0) return 0; return Math.round((done / total) * 100); }'
    });
    expect(greeting.valid).toBe(true);
    expect(progress.valid).toBe(true);
  });

  test('rejects unknown missions, malformed fields and oversized code', () => {
    expect(validateChallengeSolution('not-a-mission', {}).challenge).toBeNull();
    expect(validateChallengeSolution('html-profile-card', { html: ['not text'] }).error).toMatch(/text/i);
    expect(validateChallengeSolution('html-profile-card', { html: 'x'.repeat(16001) }).error).toMatch(/16 KB/i);
  });
});
