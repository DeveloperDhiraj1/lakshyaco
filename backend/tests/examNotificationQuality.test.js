const { publicationReadinessIssues } = require('../src/controllers/examNotification.controller');

describe('exam notification editorial publication checks', () => {
  const readyNotice = {
    description: 'A useful summary explaining who can apply and the main application deadline for this recruitment.',
    articleContent: `<h2>Recruitment details</h2><p>${'Applicants should review the official eligibility and application instructions carefully. '.repeat(6)}</p>`,
    sourceUrl: 'https://example.gov.in/recruitment-notice',
    sourceVerifiedAt: '2026-10-12',
    vacancies: '24 posts across the published categories',
    eligibility: 'Candidates must hold the qualification named in the official notice.',
    editorialReviewed: true,
  };

  it('allows an editor-reviewed notice with useful content and verified facts', () => {
    expect(publicationReadinessIssues(readyNotice)).toEqual([]);
  });

  it('reports missing quality checks before a draft can be published', () => {
    const issues = publicationReadinessIssues({
      title: 'Short feed headline',
      articleContent: '<p>Apply now.</p>',
      editorialReviewed: false,
    });

    expect(issues).toEqual(expect.arrayContaining([
      expect.stringContaining('original summary'),
      expect.stringContaining('substantial, exam-specific article'),
      expect.stringContaining('source URL'),
      expect.stringContaining('last verified'),
      expect.stringContaining('two verified exam-specific facts'),
      expect.stringContaining('original reader-focused guidance'),
    ]));
  });
});
