/** Default Indian student photos for homepage — admin can edit/replace/delete in Site Content. */
const DEFAULT_INDIAN_STUDENTS = [
  {
    name: 'Priyanshu Singh',
    role: 'PSU Engineering Aspirant',
    imageUrl: 'https://images.unsplash.com/photo-1588072432836-e10032774350?w=600&h=600&fit=crop&crop=faces',
  },
  {
    name: 'Anjali Kumari',
    role: 'GATE Engineering Candidate',
    imageUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=600&h=600&fit=crop&crop=faces',
  },
  {
    name: 'Rahul Verma',
    role: 'Placement Aptitude Prep',
    imageUrl: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=600&h=600&fit=crop&crop=faces',
  },
  {
    name: 'Sneha Patel',
    role: 'PSU Technical Aspirant',
    imageUrl: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=600&h=600&fit=crop&crop=faces',
  },
  {
    name: 'Arjun Mehta',
    role: 'GATE Aspirant',
    imageUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=600&h=600&fit=crop&crop=faces',
  },
  {
    name: 'Kavya Reddy',
    role: 'State Govt. Exams',
    imageUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=600&h=600&fit=crop&crop=faces',
  },
];

function buildDefaultStudentGallery() {
  return DEFAULT_INDIAN_STUDENTS.map((s, order) => ({
    name: s.name,
    role: s.role,
    imageUrl: s.imageUrl,
    active: true,
    order,
  }));
}

module.exports = { DEFAULT_INDIAN_STUDENTS, buildDefaultStudentGallery };
