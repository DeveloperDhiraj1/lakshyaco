const challenges = [
  {
    id: 'html-profile-card', track: 'HTML', level: 'Starter', duration: '8 min', xp: 40,
    title: 'Build a profile card',
    description: 'Give a study buddy a name, a short introduction and a useful link.',
    objective: 'Add a heading, a paragraph and a link inside the profile card.',
    hints: ['Use an h1 for the name and a p for the short introduction.', 'The link needs an href attribute.'],
    arcade: {
      world: 'Rescue the Study Buddy',
      rounds: [
        { prompt: 'The buddy needs a big name heading. Which HTML block creates the main heading?', options: ['<p>Aarav Kumar</p>', '<h1>Aarav Kumar</h1>', '<footer>Aarav Kumar</footer>'], correctIndex: 1, explanation: '<h1> is the page’s primary heading.' },
        { prompt: 'Add one short introduction below the name. Pick the paragraph element.', options: ['<p>Learning one concept at a time.</p>', '<title>Learning one concept at a time.</title>', '<strong>Learning one concept at a time.</strong>'], correctIndex: 0, explanation: '<p> represents a paragraph of text.' },
        { prompt: 'The buddy wants a clickable learning-path link. Which block needs href?', options: ['<a href="/path">See my path</a>', '<button>See my path</button>', '<span>See my path</span>'], correctIndex: 0, explanation: 'An anchor element with href creates a navigable link.' }
      ]
    },
    checks: [
      { target: 'html', label: 'Add a profile heading', pattern: /<h1\b/i },
      { target: 'html', label: 'Write a short introduction', pattern: /<p\b/i },
      { target: 'html', label: 'Add a link with an href', pattern: /<a\b[^>]*\bhref\s*=/i }
    ]
  },
  {
    id: 'html-page-skeleton', track: 'HTML', level: 'Starter', duration: '10 min', xp: 50,
    title: 'Lay out a study page',
    description: 'Create a page structure that is easier to read and navigate.',
    objective: 'Build a header, a main area with a heading, and a footer.',
    hints: ['Use one header, one main and one footer element.', 'Put the page title in an h1 inside the main content.'],
    arcade: {
      world: 'Repair the Lost Web Page',
      rounds: [
        { prompt: 'The page needs a top banner for its logo and navigation. Choose the semantic element.', options: ['<header>...</header>', '<main>...</main>', '<footer>...</footer>'], correctIndex: 0, explanation: '<header> introduces a page or section.' },
        { prompt: 'Where should the unique, central page content live?', options: ['<aside>...</aside>', '<main>...</main>', '<small>...</small>'], correctIndex: 1, explanation: '<main> wraps the primary content of the page.' },
        { prompt: 'Add the bottom area for copyright and closing links.', options: ['<nav>...</nav>', '<section>...</section>', '<footer>...</footer>'], correctIndex: 2, explanation: '<footer> is the semantic closing area for a page or section.' }
      ]
    },
    checks: [
      { target: 'html', label: 'Create a header', pattern: /<header\b/i },
      { target: 'html', label: 'Create the main content area', pattern: /<main\b/i },
      { target: 'html', label: 'Create a footer', pattern: /<footer\b/i },
      { target: 'html', label: 'Add a page title', pattern: /<h1\b/i }
    ]
  },
  {
    id: 'css-profile-polish', track: 'CSS', level: 'Starter', duration: '8 min', xp: 40,
    title: 'Polish the profile card',
    description: 'Turn a plain card into a friendly, readable component.',
    objective: 'Add spacing, rounded corners and a soft shadow to the card.',
    hints: ['Try padding: 24px so the content has room to breathe.', 'Use border-radius and box-shadow on .profile-card.'],
    arcade: {
      world: 'Power Up the Profile Card',
      rounds: [
        { prompt: 'The text is touching the card edges. Which CSS property adds space inside?', options: ['margin: 24px;', 'padding: 24px;', 'gap: 24px;'], correctIndex: 1, explanation: 'padding creates inner space between content and the card border.' },
        { prompt: 'Give the card soft, rounded corners.', options: ['border-radius: 16px;', 'font-size: 16px;', 'outline: 16px;'], correctIndex: 0, explanation: 'border-radius rounds an element’s corners.' },
        { prompt: 'Make the card look slightly raised from the page.', options: ['text-align: center;', 'box-shadow: 0 8px 24px #0002;', 'opacity: 0.8;'], correctIndex: 1, explanation: 'box-shadow adds a shadow around the card.' }
      ]
    },
    checks: [
      { target: 'css', label: 'Add comfortable inner spacing', pattern: /padding\s*:\s*[^;]+;/i },
      { target: 'css', label: 'Round the card corners', pattern: /border-radius\s*:\s*[^;]+;/i },
      { target: 'css', label: 'Add a soft shadow', pattern: /box-shadow\s*:\s*[^;]+;/i }
    ]
  },
  {
    id: 'css-action-button', track: 'CSS', level: 'Starter', duration: '9 min', xp: 45,
    title: 'Design a mission button',
    description: 'Make the main action feel clear, clickable and satisfying.',
    objective: 'Style the button and add a hover state with a small lift.',
    hints: ['Target .mission-btn for the base style.', 'Use .mission-btn:hover and transform: translateY(-2px).'],
    arcade: {
      world: 'Power the Launch Button',
      rounds: [
        { prompt: 'The launch button blends into the page. Add a CSS property that gives it a clear fill.', options: ['background-color: #f59e0b;', 'line-height: 1.5;', 'font-style: italic;'], correctIndex: 0, explanation: 'background-color controls the element’s fill color.' },
        { prompt: 'Give the button a friendly pill-like shape.', options: ['border-radius: 999px;', 'letter-spacing: 2px;', 'max-width: 100%;'], correctIndex: 0, explanation: 'A large border-radius rounds the button into a pill.' },
        { prompt: 'Make the button lift slightly when a player hovers over it.', options: ['.mission-btn:hover { transform: translateY(-2px); }', '.mission-btn { display: block; }', '.mission-btn:focus { color: black; }'], correctIndex: 0, explanation: 'The :hover state applies while the pointer is over the button; transform moves it.' }
      ]
    },
    checks: [
      { target: 'css', label: 'Give the button a background color', pattern: /background(?:-color)?\s*:\s*[^;]+;/i },
      { target: 'css', label: 'Round the button corners', pattern: /border-radius\s*:\s*[^;]+;/i },
      { target: 'css', label: 'Add a hover state', pattern: /\.mission-btn\s*:\s*hover\s*\{/i },
      { target: 'css', label: 'Lift it on hover', pattern: /transform\s*:\s*translateY\s*\(/i }
    ]
  },
  {
    id: 'js-greeting', track: 'JavaScript', level: 'Starter', duration: '10 min', xp: 55,
    title: 'Write a friendly greeting',
    description: 'Create a reusable function and make every test pass.',
    objective: 'Write greetStudent(name) so it returns “Hello, [name]!”',
    hints: ['The function should accept one parameter named name.', 'Return a greeting that includes the supplied name.'],
    arcade: {
      world: 'Guide the Greeting Bot',
      rounds: [
        { prompt: 'The bot must accept a student name. Which function signature gives it a name parameter?', options: ['function greetStudent(name) { }', 'function greetStudent() { }', 'const name = greetStudent;'], correctIndex: 0, explanation: 'The parameter inside parentheses receives the value passed to the function.' },
        { prompt: 'Pick the return statement that builds the requested greeting.', options: ['return "Hello, " + name + "!";', 'console.log("Hello");', 'return "Hello, name!";'], correctIndex: 0, explanation: 'The + operator joins the greeting text, the variable value, and the exclamation mark.' },
        { prompt: 'What should greetStudent("Asha") return?', options: ['Hello, name!', 'Hello, Asha!', 'undefined'], correctIndex: 1, explanation: 'The function inserts the argument “Asha” where the name variable is used.' }
      ]
    },
    checks: [
      { target: 'js', label: 'Define greetStudent(name)', pattern: /(?:function\s+greetStudent\s*\(\s*name\s*\)|(?:const|let|var)\s+greetStudent\s*=)/i },
      { target: 'js', label: 'Return a greeting using the name', pattern: /return[\s\S]{0,180}(?:hello)[\s\S]{0,180}\bname\b/i }
    ]
  },
  {
    id: 'js-progress-calculator', track: 'JavaScript', level: 'Starter', duration: '12 min', xp: 65,
    title: 'Calculate learning progress',
    description: 'Use a function to convert completed lessons into a percentage.',
    objective: 'Write calculateProgress(done, total). Return a whole-number percentage; if total is 0, return 0.',
    hints: ['Guard against total being zero before dividing.', 'Use Math.round((done / total) * 100) for a whole-number result.'],
    arcade: {
      world: 'Fix the Progress Reactor',
      rounds: [
        { prompt: 'If total is zero, prevent division by zero. Which guard belongs first?', options: ['if (total === 0) return 0;', 'if (done === 0) return total;', 'if (total) return done;'], correctIndex: 0, explanation: 'Check the denominator first and return 0 when there are no lessons.' },
        { prompt: 'Choose the formula that returns a rounded completion percentage.', options: ['Math.round((done / total) * 100)', 'Math.round(done + total)', 'Math.round(total / 100)'], correctIndex: 0, explanation: 'Divide done by total, multiply by 100, then round to a whole number.' },
        { prompt: 'Three of four lessons are complete. What percentage should the reactor show?', options: ['34%', '75%', '120%'], correctIndex: 1, explanation: '3 ÷ 4 × 100 = 75%.' }
      ]
    },
    checks: [
      { target: 'js', label: 'Define calculateProgress(done, total)', pattern: /(?:function\s+calculateProgress\s*\(\s*done\s*,\s*total\s*\)|(?:const|let|var)\s+calculateProgress\s*=)/i },
      { target: 'js', label: 'Calculate a rounded percentage', pattern: /Math\s*\.\s*round\s*\(/i },
      { target: 'js', label: 'Use completed lessons and total lessons', pattern: /\bdone\b[\s\S]{0,100}\/\s*total/i },
      { target: 'js', label: 'Handle a zero total', pattern: /if\s*\(\s*(?:!total|total\s*===?\s*0)\s*\)|total\s*\?\s*|total\s*===?\s*0\s*\?/i }
    ]
  }
];

const stripComments = (value, language) => {
  const source = String(value || '');
  if (language === 'html') return source.replace(/<!--[\s\S]*?-->/g, '');
  if (language === 'css') return source.replace(/\/\*[\s\S]*?\*\//g, '');
  return source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|\s)\/\/.*$/gm, '$1');
};

const publicChallenges = () => challenges.map(({ checks, arcade, ...challenge }) => ({
  ...challenge,
  arcade: {
    world: arcade.world,
    rounds: arcade.rounds.map(({ correctIndex, ...round }) => round)
  }
}));

const validateArcadeAttempt = (challengeId, answers) => {
  const challenge = challenges.find((item) => item.id === challengeId);
  if (!challenge) return { challenge: null, valid: false, checks: [] };
  if (!Array.isArray(answers) || answers.length !== challenge.arcade.rounds.length) {
    return { challenge, valid: false, error: 'Complete every arcade round before claiming the reward.' };
  }
  const checks = challenge.arcade.rounds.map((round, index) => ({
    label: `Round ${index + 1}`,
    passed: Number.isInteger(answers[index]) && answers[index] === round.correctIndex
  }));
  return { challenge, valid: checks.every((check) => check.passed), checks };
};

const validateArcadeRound = (challengeId, roundIndex, optionIndex) => {
  const challenge = challenges.find((item) => item.id === challengeId);
  if (!challenge) return { challenge: null, valid: false };
  if (!Number.isInteger(roundIndex) || roundIndex < 0 || roundIndex >= challenge.arcade.rounds.length) {
    return { challenge, valid: false, error: 'That arcade round is not valid.' };
  }
  if (!Number.isInteger(optionIndex) || optionIndex < 0 || optionIndex >= challenge.arcade.rounds[roundIndex].options.length) {
    return { challenge, valid: false, error: 'Choose one of the available code blocks.' };
  }
  const round = challenge.arcade.rounds[roundIndex];
  return {
    challenge,
    valid: true,
    correct: optionIndex === round.correctIndex,
    explanation: optionIndex === round.correctIndex ? round.explanation : undefined
  };
};

const validateChallengeSolution = (challengeId, submitted = {}) => {
  const challenge = challenges.find((item) => item.id === challengeId);
  if (!challenge) return { challenge: null, valid: false, checks: [] };
  if (!submitted || typeof submitted !== 'object' || Array.isArray(submitted)) {
    return { challenge, valid: false, error: 'Submit code fields as a JSON object.' };
  }

  const allowedFields = ['html', 'css', 'js'];
  const solution = {};
  let totalBytes = 0;
  for (const field of allowedFields) {
    const value = submitted[field] === undefined ? '' : submitted[field];
    if (typeof value !== 'string') {
      return { challenge, valid: false, error: 'Code fields must be text.' };
    }
    const bytes = Buffer.byteLength(value, 'utf8');
    totalBytes += bytes;
    if (bytes > 16000) {
      return { challenge, valid: false, error: 'Each code field must be 16 KB or smaller.' };
    }
    solution[field] = stripComments(value, field);
  }
  if (totalBytes > 24000) {
    return { challenge, valid: false, error: 'The combined solution must be 24 KB or smaller.' };
  }

  const checks = challenge.checks.map((check) => ({
    label: check.label,
    passed: check.pattern.test(solution[check.target] || '')
  }));
  return { challenge, valid: checks.every((check) => check.passed), checks };
};

module.exports = { publicChallenges, validateChallengeSolution, validateArcadeAttempt, validateArcadeRound };
