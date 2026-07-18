import { Switch, Route } from "wouter";
import { AuthProvider } from "@/lib/auth";
import { Layout } from "@/components/Layout";
import { ThemeProvider } from "@/context/ThemeContext";
import { ToastProvider } from "@/lib/toast";

// استيرادات الصفحات الرئيسية
import HomePage from "@/pages/home";
import LoginPage from "@/pages/login";
import RegisterPage from "@/pages/register";
import ToolsPage from "@/pages/tools";
import ToolRunnerPage from "@/pages/tool-runner";
import TasksPage from "@/pages/tasks";
import SupportPage from "@/pages/support/index";
import TicketViewPage from "@/pages/support/[id]";
import FileCreatorPage from "@/pages/file-creator";
import PlansPage from "@/pages/plans";
import MyToolsPage from "@/pages/my-tools";
import CommunityToolsPage from "@/pages/community-tools";
import ProfilePage from "@/pages/profile";
import RechargePageMain from "@/pages/recharge";
import NotFoundPage from "@/pages/not-found";
import CoursesPage from "@/pages/courses";
import PointsPage from "@/pages/points";
import GamesPage from "@/pages/games";
import CertificatePage from "@/pages/certificate";
import BlogPage from "@/pages/blog";
import ForgotPasswordPage from "@/pages/forgot-password";
import ChallengesPage from "@/pages/challenges";
import CertPathsPage from "@/pages/cert-paths";
import ChatPage from "@/pages/chat";

// الصفحات الجديدة
import Dashboard from "@/pages/dashboard";
import SearchPage from "@/pages/search";
import RoadmapPage from "@/pages/roadmap";
import LabsPage from "@/pages/labs";

// صفحة المشاركة للمستخدم
import SubmitPage from "@/pages/submit";

// استيرادات صفحات المشرف (Admin)
import AdminDashboardPage from "@/pages/admin/index";
import AdminToolsPage from "@/pages/admin/tools";
import AdminCategoriesPage from "@/pages/admin/categories";
import AdminTicketsPage from "@/pages/admin/tickets";
import AdminChatPage from "@/pages/admin/chat";
import AdminPlansPage from "@/pages/admin/plans";
import AdminPointsPage from "@/pages/admin/points";
import AdminUploadToolPage from "@/pages/admin/upload-tool";
import AdminRouletteControlPage from "@/pages/admin/roulette-control";
import AdminUsersPage from "@/pages/admin/users";
import AdminRechargeCodesPage from "@/pages/admin/recharge-codes";
import AdminBotSettings from "@/pages/admin/bot";
import AdminStatsPage from "@/pages/admin/stats";
import Admin2FAPage from "@/pages/admin/2fa";
import AdminReportsPage from "@/pages/admin/reports";
import AdminDatabasePage from "@/pages/admin/database";
import AdminSettingsPage from "@/pages/admin/settings";

// إضافة صفحة إدارة الصيانة
import AdminMaintenancePage from "@/pages/admin/maintenance";

// ✅ إضافة صفحة إدارة المشاركات
import AdminSubmissionsPage from "@/pages/admin/submissions";

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <ToastProvider>
          <Layout>
            <Switch>
              {/* الصفحات الرئيسية */}
              <Route path="/" component={HomePage} />
              <Route path="/login" component={LoginPage} />
              <Route path="/register" component={RegisterPage} />
              <Route path="/forgot-password" component={ForgotPasswordPage} />
              
              {/* أدوات وميزات */}
              <Route path="/tools" component={ToolsPage} />
              <Route path="/tool/:slug" component={ToolRunnerPage} />
              <Route path="/tasks" component={TasksPage} />
              
              {/* Chat */}
              <Route path="/chat" component={ChatPage} />
              
              {/* الدعم */}
              <Route path="/support" component={SupportPage} />
              <Route path="/support/:id" component={TicketViewPage} />
              
              {/* إبداع ومحتوى */}
              <Route path="/file-creator" component={FileCreatorPage} />
              <Route path="/plans" component={PlansPage} />
              <Route path="/blog" component={BlogPage} />
              
              {/* الألعاب والتحديات */}
              <Route path="/games" component={GamesPage} />
              <Route path="/challenges" component={ChallengesPage} />
              
              {/* الأدوات الشخصية والمجتمع */}
              <Route path="/my-tools" component={MyToolsPage} />
              <Route path="/community-tools" component={CommunityToolsPage} />
              
              {/* الملف الشخصي والشحن */}
              <Route path="/profile" component={ProfilePage} />
              <Route path="/recharge" component={RechargePageMain} />
              
              {/* الدورات والنقاط والشهادات */}
              <Route path="/courses" component={CoursesPage} />
              <Route path="/points" component={PointsPage} />
              <Route path="/certificate/:id" component={CertificatePage} />
              <Route path="/cert-paths" component={CertPathsPage} />
              
              {/* الصفحات الجديدة */}
              <Route path="/dashboard" component={Dashboard} />
              <Route path="/search" component={SearchPage} />
              <Route path="/roadmap" component={RoadmapPage} />
              <Route path="/labs" component={LabsPage} />

              {/* ✅ صفحة المشاركة للمستخدم */}
              <Route path="/submit" component={SubmitPage} />
              
              {/* ========== لوحة التحكم (Admin) ========== */}
              <Route path="/admin" component={AdminDashboardPage} />
              <Route path="/admin/tools" component={AdminToolsPage} />
              <Route path="/admin/categories" component={AdminCategoriesPage} />
              <Route path="/admin/tickets" component={AdminTicketsPage} />
              <Route path="/admin/chat" component={AdminChatPage} />
              <Route path="/admin/plans" component={AdminPlansPage} />
              <Route path="/admin/points" component={AdminPointsPage} />
              <Route path="/admin/upload-tool" component={AdminUploadToolPage} />
              <Route path="/admin/roulette" component={AdminRouletteControlPage} />
              <Route path="/admin/users" component={AdminUsersPage} />
              <Route path="/admin/recharge-codes" component={AdminRechargeCodesPage} />
              <Route path="/admin/bot" component={AdminBotSettings} />
              <Route path="/admin/stats" component={AdminStatsPage} />
              <Route path="/admin/2fa" component={Admin2FAPage} />
              <Route path="/admin/reports" component={AdminReportsPage} />
              <Route path="/admin/database" component={AdminDatabasePage} />
              <Route path="/admin/settings" component={AdminSettingsPage} />
              
              {/* ✅ إضافة مسار إدارة الصيانة */}
              <Route path="/admin/maintenance" component={AdminMaintenancePage} />
              
              {/* ✅ إضافة مسار إدارة المشاركات */}
              <Route path="/admin/submissions" component={AdminSubmissionsPage} />
              
              {/* 404 - صفحة غير موجودة */}
              <Route component={NotFoundPage} />
            </Switch>
          </Layout>
        </ToastProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;