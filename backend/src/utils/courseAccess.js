// Course ownership check shared between course and lesson controllers.
// Admins can manage any course; teachers only courses they own.
const canManageCourse = (user, course) => {
  if (!user || !course) return false;
  if (user.role === 'admin') return true;
  return user.role === 'teacher' && String(course.teacher) === String(user._id);
};

module.exports = { canManageCourse };
