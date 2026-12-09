import React, { lazy, Suspense } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import WhatsAppContactButton from '../components/WhatsAppContactButton';

// Layouts
import StudentLayout from '../layouts/StudentLayout';
import AdminLayout from '../layouts/AdminLayout';
import TeacherLayout from '../layouts/TeacherLayout';

// Lazy-loaded public pages. This prevents dashboard/admin/editor code from
// being downloaded by visitors opening the landing page.
const Home = lazy(() => import('../pages/Home'));
const Login = lazy(() => import('../pages/Login'));
const ForgotPassword = lazy(() => import('../pages/ForgotPassword'));
const Register = lazy(() => import('../pages/Register'));
const VerifyEmail = lazy(() => import('../pages/VerifyEmail'));
const Blogs = lazy(() => import('../pages/Blogs'));
const BlogDetail = lazy(() => import('../pages/BlogDetail'));
const Courses = lazy(() => import('../pages/Courses'));
const CourseDetail = lazy(() => import('../pages/CourseDetail'));
const LiveClasses = lazy(() => import('../pages/LiveClasses'));
const Library = lazy(() => import('../pages/Library'));
const LibraryResource = lazy(() => import('../pages/LibraryResource'));
const Scholarship = lazy(() => import('../pages/Scholarship'));
const Scholarships = lazy(() => import('../pages/Scholarships'));
const ScholarshipRegister = lazy(() => import('../pages/ScholarshipRegister'));
const ScholarshipExam = lazy(() => import('../pages/ScholarshipExam'));
const ScholarshipAdmin = lazy(() => import('../pages/ScholarshipAdmin'));
const ExamNotifications = lazy(() => import('../pages/ExamNotifications'));
const ExamNotificationDetail = lazy(() => import('../pages/ExamNotificationDetail'));
const ExamCalendar = lazy(() => import('../pages/ExamCalendar'));
const About = lazy(() => import('../pages/About'));
const PrivacyPolicy = lazy(() => import('../pages/PrivacyPolicy'));
const Terms = lazy(() => import('../pages/Terms'));
const RefundPolicy = lazy(() => import('../pages/RefundPolicy'));
const HelpCenter = lazy(() => import('../pages/HelpCenter'));
const Contact = lazy(() => import('../pages/Contact'));
const Gallery = lazy(() => import('../pages/Gallery'));
const GalleryEvent = lazy(() => import('../pages/GalleryEvent'));

const LazyFallback = () => (
  <div className="flex min-h-screen items-center justify-center bg-background text-foreground">
    <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-primary"></div>
  </div>
);

const Dashboard = lazy(() => import('../pages/Dashboard'));
const MockTests = lazy(() => import('../pages/MockTests'));
const MockTestInterface = lazy(() => import('../pages/MockTestInterface'));
const ResultPage = lazy(() => import('../pages/ResultPage'));
const Leaderboard = lazy(() => import('../pages/Leaderboard'));
const Notes = lazy(() => import('../pages/Notes'));
const CodeLab = lazy(() => import('../pages/CodeLab'));
const Subscription = lazy(() => import('../pages/Subscription'));
const Profile = lazy(() => import('../pages/Profile'));
const MyCourses = lazy(() => import('../pages/MyCourses'));
const CoursePurchase = lazy(() => import('../pages/CoursePurchase'));
const CoursePaymentResult = lazy(() => import('../pages/CoursePaymentResult'));
const CoursePlayer = lazy(() => import('../pages/CoursePlayer'));

const AdminDashboard = lazy(() => import('../pages/AdminDashboard'));
const AdminQuestions = lazy(() => import('../pages/AdminQuestions'));
const AdminAnalytics = lazy(() => import('../pages/AdminAnalytics'));
const AdminResults = lazy(() => import('../pages/AdminResults'));
const AdminSubscriptions = lazy(() => import('../pages/AdminSubscriptions'));
const AdminTestEditor = lazy(() => import('../pages/AdminTestEditor'));
const AdminBlogs = lazy(() => import('../pages/AdminBlogs'));
const AdminCourses = lazy(() => import('../pages/AdminCourses'));
const AdminLessons = lazy(() => import('../pages/AdminLessons'));
const AdminLiveClasses = lazy(() => import('../pages/AdminLiveClasses'));
const AdminPayments = lazy(() => import('../pages/AdminPayments'));
const AdminTeacherPayouts = lazy(() => import('../pages/AdminTeacherPayouts'));
const AdminPurchases = lazy(() => import('../pages/AdminPurchases'));
const AdminLibrary = lazy(() => import('../pages/AdminLibrary'));
const AdminReviews = lazy(() => import('../pages/admin/AdminReviews'));
const AdminSiteContent = lazy(() => import('../pages/AdminSiteContent'));
const AdminGallery = lazy(() => import('../pages/AdminGallery'));
const AdminExamNotifications = lazy(() => import('../pages/AdminExamNotifications'));
const AnnouncementCenter = lazy(() => import('../pages/AnnouncementCenter'));
const TeacherLibrary = lazy(() => import('../pages/TeacherLibrary'));
const TeacherDashboard = lazy(() => import('../pages/TeacherDashboard'));
const TeacherCourses = lazy(() => import('../pages/TeacherCourses'));
const TeacherMockTests = lazy(() => import('../pages/TeacherMockTests'));
const TeacherCourseCreate = lazy(() => import('../pages/TeacherCourseCreate'));

// AdminLessons is reused for the teacher lesson editor too — UI is role-aware.

// Protected Route Wrapper
const PrivateRoute = ({ children }) => {
  const { token } = useSelector((state) => state.auth);
  const location = useLocation();
  return token ? children : <Navigate to="/login" replace state={{ from: location }} />;
};

// Admin Route Wrapper
const AdminRoute = ({ children }) => {
  const { token, user } = useSelector((state) => state.auth);
  if (!token) return <Navigate to="/login" replace />;
  if (user?.role !== 'admin') return <Navigate to="/dashboard" replace />;
  return children;
};

// Teacher or Admin Route Wrapper
const TeacherRoute = ({ children }) => {
  const { token, user } = useSelector((state) => state.auth);
  if (!token) return <Navigate to="/login" replace />;
  if (!['teacher', 'admin'].includes(user?.role)) return <Navigate to="/dashboard" replace />;
  return children;
};

// Keep the same profile page, but preserve the correct dashboard chrome for
// each role. The previous route always wrapped Profile in StudentLayout.
const RoleProfileRoute = () => {
  const { token, user } = useSelector((state) => state.auth);
  if (!token) return <Navigate to="/login" replace />;
  if (user?.role === 'admin') return <AdminLayout><Profile /></AdminLayout>;
  if (user?.role === 'teacher') return <TeacherLayout><Profile /></TeacherLayout>;
  return <StudentLayout><Profile /></StudentLayout>;
};

export default function AppRoutes() {
  return (
    <>
      <Suspense fallback={<LazyFallback />}>
      <Routes>
      {/* Public */}
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/register" element={<Register />} />
      <Route path="/verify" element={<VerifyEmail />} />
      <Route path="/blogs" element={<Blogs />} />
      <Route path="/blogs/:slug" element={<BlogDetail />} />
      <Route path="/gallery" element={<Gallery />} />
      <Route path="/gallery/:slug" element={<GalleryEvent />} />
      <Route path="/scholarship" element={<Scholarship />} />
      <Route path="/scholarships" element={<Scholarships />} />
      <Route path="/scholarship/:slug" element={<Scholarship />} />
      <Route path="/scholarship/register" element={<ScholarshipRegister />} />
      <Route path="/scholarship/exam/:scholarshipId" element={<ScholarshipExam />} />
      <Route path="/courses" element={<Courses />} />
      <Route path="/courses/:slug" element={<CourseDetail />} />
      <Route path="/live-classes" element={<LiveClasses />} />
      <Route path="/library" element={<Library />} />
      <Route path="/library/:slug" element={<LibraryResource />} />
      <Route path="/exam-notifications" element={<ExamNotifications />} />
      <Route path="/exam-notifications/:id" element={<ExamNotificationDetail />} />
      <Route path="/exam-calendar" element={<ExamCalendar />} />
      <Route path="/about" element={<Suspense fallback={<LazyFallback />}><About /></Suspense>} />
      <Route path="/privacy-policy" element={<Suspense fallback={<LazyFallback />}><PrivacyPolicy /></Suspense>} />
      <Route path="/terms-and-conditions" element={<Suspense fallback={<LazyFallback />}><Terms /></Suspense>} />
      <Route path="/refund-policy" element={<Suspense fallback={<LazyFallback />}><RefundPolicy /></Suspense>} />
      <Route path="/help-center" element={<Suspense fallback={<LazyFallback />}><HelpCenter /></Suspense>} />
      <Route path="/contact" element={<Suspense fallback={<LazyFallback />}><Contact /></Suspense>} />

      {/* Course purchase + result (logged-in only, no dashboard chrome — full-screen experience) */}
      <Route
        path="/courses/:slug/purchase"
        element={<PrivateRoute><CoursePurchase /></PrivateRoute>}
      />
      <Route
        path="/courses/:slug/success"
        element={<PrivateRoute><CoursePaymentResult status="success" /></PrivateRoute>}
      />
      <Route
        path="/courses/:slug/failure"
        element={<PrivateRoute><CoursePaymentResult status="failure" /></PrivateRoute>}
      />

      {/* Course player — purchase-gated inside the page */}
      <Route
        path="/learn/:slug"
        element={<PrivateRoute><CoursePlayer /></PrivateRoute>}
      />

      {/* Student Protected (Dashboard chrome) */}
      <Route path="/dashboard" element={<PrivateRoute><StudentLayout><Dashboard /></StudentLayout></PrivateRoute>} />
      <Route path="/mock-tests" element={<PrivateRoute><StudentLayout><MockTests /></StudentLayout></PrivateRoute>} />
      <Route path="/results/:resultId" element={<PrivateRoute><StudentLayout><ResultPage /></StudentLayout></PrivateRoute>} />
      <Route path="/leaderboard" element={<PrivateRoute><StudentLayout><Leaderboard /></StudentLayout></PrivateRoute>} />
      <Route path="/notes" element={<PrivateRoute><StudentLayout><Notes /></StudentLayout></PrivateRoute>} />
      <Route path="/code-lab" element={<PrivateRoute><StudentLayout><CodeLab /></StudentLayout></PrivateRoute>} />
      <Route path="/subscription" element={<PrivateRoute><StudentLayout><Subscription /></StudentLayout></PrivateRoute>} />
      <Route path="/profile" element={<RoleProfileRoute />} />
      <Route path="/my-courses" element={<PrivateRoute><StudentLayout><MyCourses /></StudentLayout></PrivateRoute>} />

      {/* Active Exam Interface (fullscreen) */}
      <Route path="/test/attempt/:testId" element={<PrivateRoute><MockTestInterface /></PrivateRoute>} />

      {/* Admin */}
      <Route path="/admin" element={<AdminRoute><AdminLayout><AdminDashboard /></AdminLayout></AdminRoute>} />
      <Route path="/admin/questions" element={<AdminRoute><AdminLayout><AdminQuestions /></AdminLayout></AdminRoute>} />
      <Route path="/admin/analytics" element={<AdminRoute><AdminLayout><AdminAnalytics /></AdminLayout></AdminRoute>} />
      <Route path="/admin/results" element={<AdminRoute><AdminLayout><AdminResults /></AdminLayout></AdminRoute>} />
      <Route path="/admin/subscriptions" element={<AdminRoute><AdminLayout><AdminSubscriptions /></AdminLayout></AdminRoute>} />
      <Route path="/admin/tests/:testId" element={<AdminRoute><AdminLayout><AdminTestEditor /></AdminLayout></AdminRoute>} />
      <Route path="/admin/blogs" element={<AdminRoute><AdminLayout><AdminBlogs /></AdminLayout></AdminRoute>} />
      <Route path="/admin/courses" element={<AdminRoute><AdminLayout><AdminCourses /></AdminLayout></AdminRoute>} />
      <Route path="/admin/courses/:courseId/lessons" element={<AdminRoute><AdminLayout><AdminLessons /></AdminLayout></AdminRoute>} />
      <Route path="/admin/live-classes" element={<AdminRoute><AdminLayout><AdminLiveClasses /></AdminLayout></AdminRoute>} />
      <Route path="/admin/payments" element={<AdminRoute><AdminLayout><AdminPayments /></AdminLayout></AdminRoute>} />
      <Route path="/admin/teacher-payouts" element={<AdminRoute><AdminLayout><AdminTeacherPayouts /></AdminLayout></AdminRoute>} />
      <Route path="/admin/purchases" element={<AdminRoute><AdminLayout><AdminPurchases /></AdminLayout></AdminRoute>} />
      <Route path="/admin/library" element={<AdminRoute><AdminLayout><AdminLibrary /></AdminLayout></AdminRoute>} />
      <Route path="/admin/site-content" element={<AdminRoute><AdminLayout><AdminSiteContent /></AdminLayout></AdminRoute>} />
      <Route path="/admin/gallery" element={<AdminRoute><AdminLayout><AdminGallery /></AdminLayout></AdminRoute>} />
      <Route path="/admin/exam-notifications" element={<AdminRoute><AdminLayout><AdminExamNotifications /></AdminLayout></AdminRoute>} />
      <Route path="/admin/announcements" element={<AdminRoute><AdminLayout><AnnouncementCenter role="admin" /></AdminLayout></AdminRoute>} />
      <Route path="/admin/scholarships" element={<AdminRoute><AdminLayout><ScholarshipAdmin /></AdminLayout></AdminRoute>} />
      <Route path="/admin/reviews" element={<AdminRoute><AdminLayout><AdminReviews /></AdminLayout></AdminRoute>} />

      {/* Teacher (or admin) */}
      <Route path="/teacher" element={<TeacherRoute><TeacherLayout><TeacherDashboard /></TeacherLayout></TeacherRoute>} />
      <Route path="/teacher/courses" element={<TeacherRoute><TeacherLayout><TeacherCourses /></TeacherLayout></TeacherRoute>} />
      <Route path="/teacher/mock-tests" element={<TeacherRoute><TeacherLayout><TeacherMockTests /></TeacherLayout></TeacherRoute>} />
      <Route path="/teacher/courses/create" element={<TeacherRoute><TeacherLayout><TeacherCourseCreate /></TeacherLayout></TeacherRoute>} />
      <Route path="/teacher/courses/:id/edit" element={<TeacherRoute><TeacherLayout><TeacherCourseCreate /></TeacherLayout></TeacherRoute>} />
      <Route path="/teacher/courses/:courseId/lessons" element={<TeacherRoute><TeacherLayout><AdminLessons /></TeacherLayout></TeacherRoute>} />
      <Route path="/teacher/blogs" element={<TeacherRoute><TeacherLayout><AdminBlogs /></TeacherLayout></TeacherRoute>} />
      <Route path="/teacher/library" element={<TeacherRoute><TeacherLayout><TeacherLibrary /></TeacherLayout></TeacherRoute>} />
      <Route path="/teacher/announcements" element={<TeacherRoute><TeacherLayout><AnnouncementCenter role="teacher" /></TeacherLayout></TeacherRoute>} />

      <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      </Suspense>
      <WhatsAppContactButton />
    </>
  );
}
