import { useEffect } from 'react';
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import ProtectedRoute from '../components/layout/ProtectedRoute';
import AttemptResultPage from '../pages/AttemptResultPage';
import ForbiddenPage from '../pages/ForbiddenPage';
import LeaderboardPage from '../pages/LeaderboardPage';
import LoginPage from '../pages/LoginPage';
import NotFoundPage from '../pages/NotFoundPage';
import QuizAttemptPage from '../pages/QuizAttemptPage';
import RegisterPage from '../pages/RegisterPage';
import StudentQuizzesPage from '../pages/StudentQuizzesPage';
import TeacherImportPage from '../pages/TeacherImportPage';
import TeacherQuizEditorPage from '../pages/TeacherQuizEditorPage';
import TeacherQuizzesPage from '../pages/TeacherQuizzesPage';
import { registerUnauthorizedHandler, useAuthStore } from '../store/authStore';

function RootRedirect() {
  const token = useAuthStore((state) => state.token);
  const user = useAuthStore((state) => state.user);

  if (!token || !user) {
    return <Navigate to="/login" replace />;
  }
  return <Navigate to={user.role === 'ENSEIGNANT' ? '/teacher/quizzes' : '/quizzes'} replace />;
}

export default function AppRoutes() {
  const navigate = useNavigate();

  useEffect(() => {
    registerUnauthorizedHandler(() => {
      navigate('/login', { replace: true });
    });
    return () => registerUnauthorizedHandler(null);
  }, [navigate]);

  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      <Route element={<ProtectedRoute allowedRoles={['ENSEIGNANT']} />}>
        <Route path="/teacher/quizzes" element={<TeacherQuizzesPage />} />
        <Route path="/teacher/quizzes/new" element={<TeacherQuizEditorPage />} />
        <Route path="/teacher/quizzes/:id" element={<TeacherQuizEditorPage />} />
        <Route path="/teacher/quizzes/:id/import" element={<TeacherImportPage />} />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={['ETUDIANT']} />}>
        <Route path="/quizzes" element={<StudentQuizzesPage />} />
        <Route path="/quiz/:id/attempt" element={<QuizAttemptPage />} />
        <Route path="/attempt/:id/result" element={<AttemptResultPage />} />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={['ENSEIGNANT', 'ETUDIANT']} />}>
        <Route path="/quiz/:id/leaderboard" element={<LeaderboardPage />} />
      </Route>

      <Route path="/403" element={<ForbiddenPage />} />
      <Route path="/404" element={<NotFoundPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
