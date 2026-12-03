import { useEffect } from "react";
import { Navigate, Route, Routes, useLocation, useNavigate, type Location } from "react-router-dom";
import AuthDialog from "../components/auth/AuthDialog";
import type { AuthMode } from "../types/auth";
import AboutPage from "../pages/AboutPage";
import AllBlogs from "../pages/AllBlogs";
import BlogPostPage from "../pages/BlogPostPage";
import HomePage from "../pages/HomePage";
import NotFoundPage from "../pages/NotFoundPage";
import MyBlogs from "../pages/MyBlogs";
import PrivacyPage from "../pages/PrivacyPage";
import TermsPage from "../pages/TermsPage";
import CookiesPage from "../pages/CookiesPage";
import UserDashboard from "../pages/UserDashboard";
import MainLayout from "../components/layouts/MainLayout";

import AdminGuard from "../components/admin/AdminGuard";
import AdminLayout from "../components/admin/AdminLayout";
import AdminLoginPage from "../pages/admin/AdminLoginPage";
import AdminDashboardPage from "../pages/admin/AdminDashboardPage";
import AdminPostsPage from "../pages/admin/AdminPostsPage";
import AdminUsersPage from "../pages/admin/AdminUsersPage";

import UserGuard from "../components/user/UserGuard";
import UserLayout from "../components/user/UserLayout";

type AuthRouteState = { authBackground?: Location; from?: Location };

const AppRoutes = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const authPath = location.pathname.replace(/\/+$/, "").toLowerCase();
  const mode = authPath === "/signin" ? "signin" : authPath === "/signup" ? "signup" : null;
  const { authBackground, from } = (location.state ?? {}) as AuthRouteState;
  const pageLocation = mode ? authBackground ?? "/" : location;
  const pathname = typeof pageLocation === "string" ? pageLocation : pageLocation.pathname;

  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);

  const closeAuth = () => {
    if (authBackground) navigate(-1);
    else navigate("/", { replace: true });
  };

  const finishAuth = () => {
    if (from?.pathname === "/dashboard" || from?.pathname === "/myblog") {
      navigate(from, { replace: true });
    } else {
      closeAuth();
    }
  };

  const switchAuth = (nextMode: AuthMode) => {
    navigate(`/${nextMode}`, { replace: true, state: location.state });
  };

  return (
    <>
      <Routes location={pageLocation}>
        {/* Admin Login */}
        <Route path="/admin/login" element={<AdminLoginPage />} />

        {/* Admin Protected Routes */}
        <Route element={<AdminGuard />}>
          <Route element={<AdminLayout />}>
            <Route
              path="/admin" element={<Navigate to="/admin/dashboard" replace />}/>
            <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
            <Route path="/admin/posts" element={<AdminPostsPage />} />
            <Route path="/admin/users" element={<AdminUsersPage />} />
          </Route>
        </Route>

        {/* Public + User Routes */}
        <Route element={<MainLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/all-blogs" element={<AllBlogs />} />
          <Route path="/blogs" element={<AllBlogs />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/blog/:slug" element={<BlogPostPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/cookies" element={<CookiesPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>

        <Route element={<UserGuard />}>
          <Route element={<UserLayout />}>
          <Route path="/dashboard" element={<UserDashboard />} />
          <Route path="/myblog" element={<MyBlogs />} />
          </Route>
        </Route>
      </Routes>
      <AuthDialog mode={mode} onClose={closeAuth} onSuccess={finishAuth} onSwitch={switchAuth} />
    </>
  );
};

export default AppRoutes;
