import { lazy, Suspense, ReactNode } from "react";
import { Switch, Route, useLocation } from "wouter";
import { AuthProvider, useAuth } from "@/lib/auth";
import { canOpenAdminPath } from "@/lib/roles";
import { Layout } from "@/components/Layout";
import { ThemeProvider } from "@/context/ThemeContext";
import { ToastProvider } from "@/lib/toast";
import { ErrorBoundary } from "@/components/ErrorBoundary";

// استيرادات الصفحات الرئيسية
import HomePage from "@/pages/home";
import LoginPage from "@/pages/login";
const RegisterPage = lazy(() => import("@/pages/register"));
const ToolsPage = lazy(() => import("@/pages/tools"));
const ToolRunnerPage = lazy(() => import("@/pages/tool-runner"));
const SecurityLabPage = lazy(() => import("@/pages/security-lab"));
const SecurityScanPage = lazy(() => import("@/pages/security-scan"));
const TasksPage = lazy(() => import("@/pages/tasks"));
const ResetPasswordPage = lazy(() => import("@/pages/reset-password"));
const AuthCallbackPage = lazy(() => import("@/pages/auth-callback"));
const SupportPage = lazy(() => import("@/pages/support/index"));
const TicketViewPage = lazy(() => import("@/pages/support/[id]"));
const FileCreatorPage = lazy(() => import("@/pages/file-creator"));
const PlansPage = lazy(() => import("@/pages/plans"));
const MyToolsPage = lazy(() => import("@/pages/my-tools"));
const MyInvoicesPage = lazy(() => import("@/pages/my-invoices"));
const InvoiceViewPage = lazy(() => import("@/pages/invoice-view"));
const AdminInvoicesPage = lazy(() => import("@/pages/admin/invoices"));
const CommunityToolsPage = lazy(() => import("@/pages/community-tools"));
const ProfilePage = lazy(() => import("@/pages/profile"));
const RechargePageMain = lazy(() => import("@/pages/recharge"));
const BankTransferPage = lazy(() => import("@/pages/bank-transfer"));
const AdminBankTransfersPage = lazy(() => import("@/pages/bank-transfer").then((m) => ({ default: m.AdminBankTransfersPage })));
import NotFoundPage from "@/pages/not-found";
const CoursesPage = lazy(() => import("@/pages/courses"));
const PointsPage = lazy(() => import("@/pages/points"));
// one-time cleanup of the retired, self-awarded certificates kept in the browser
try { for (const k of Object.keys(localStorage)) if (/^(completed_certs_|cert_dates_|cert_points_|user_certificates_)/.test(k)) localStorage.removeItem(k); } catch { /* storage unavailable */ }

const CertificatePage = lazy(() => import("@/pages/certificate"));
const BlogPage = lazy(() => import("@/pages/blog"));
const ForgotPasswordPage = lazy(() => import("@/pages/forgot-password"));
const ChallengesPage = lazy(() => import("@/pages/challenges"));
const CertPathsPage = lazy(() => import("@/pages/cert-paths"));
const ChatPage = lazy(() => import("@/pages/chat"));

// ✅ الصفحات الجديدة
const Dashboard = lazy(() => import("@/pages/dashboard"));
const SearchPage = lazy(() => import("@/pages/search"));
const RoadmapPage = lazy(() => import("@/pages/roadmap"));
const SpecializationPage = lazy(() => import("@/pages/specialization"));
const PublishPage = lazy(() => import("@/pages/publish"));
const UserProfilePage = lazy(() => import("@/pages/user-profile"));
const PythonLabPage = lazy(() => import("@/pages/python-lab"));
const RoadmapTrackPage = lazy(() => import("@/pages/roadmap-track"));
const RoadmapLessonPage = lazy(() => import("@/pages/roadmap-lesson"));
const RoadmapExamPage = lazy(() => import("@/pages/roadmap-exam"));
const VerifyCertificatePage = lazy(() => import("@/pages/verify-certificate"));
const AdminLearnPage = lazy(() => import("@/pages/admin/learn"));
const CertificatesPage = lazy(() => import("@/pages/certificates"));
const LabsPage = lazy(() => import("@/pages/labs"));
const InvestigationsPage = lazy(() => import("@/pages/investigations"));
const InvestigationRoomPage = lazy(() => import("@/pages/investigation-room"));
const LabSitePage = lazy(() => import("@/pages/lab-site"));
const CasesLabList = lazy(() => import("@/pages/cases-lab/index"));
const CasesLabResults = lazy(() => import("@/pages/cases-lab/index").then((m) => ({ default: m.CasesLabResults })));
const CasesLabRoom = lazy(() => import("@/pages/cases-lab/room"));
const CasesLabSite = lazy(() => import("@/pages/cases-lab/site"));

// استيرادات صفحات المشرف (Admin)
const AdminDashboardPage = lazy(() => import("@/pages/admin/index"));
const StaffHomePage = lazy(() => import("@/pages/admin/staff-workspace"));
const AdminToolsPage = lazy(() => import("@/pages/admin/tools"));
const AdminSecurityPage = lazy(() => import("@/pages/admin/security"));
const AdminCategoriesPage = lazy(() => import("@/pages/admin/categories"));
const AdminTicketsPage = lazy(() => import("@/pages/admin/tickets"));
const AdminChatPage = lazy(() => import("@/pages/admin/chat"));
const AdminPlansPage = lazy(() => import("@/pages/admin/plans"));
const AdminPointsPage = lazy(() => import("@/pages/admin/points"));
const AdminUploadToolPage = lazy(() => import("@/pages/admin/upload-tool"));
const AdminRouletteControlPage = lazy(() => import("@/pages/admin/roulette-control"));
const AdminUsersPage = lazy(() => import("@/pages/admin/users"));
const AdminRechargeCodesPage = lazy(() => import("@/pages/admin/recharge-codes"));
const AdminToolRestoresPage = lazy(() => import("@/pages/admin/tool-restores"));
const AdminBotSettings = lazy(() => import("@/pages/admin/bot"));
const AdminStatsPage = lazy(() => import("@/pages/admin/stats"));
const Admin2FAPage = lazy(() => import("@/pages/admin/2fa"));
const AdminAuditPage = lazy(() => import("@/pages/admin/audit"));
const AdminSpecsPage = lazy(() => import("@/pages/admin/specializations"));
const AdminLearningPage = lazy(() => import("@/pages/admin/learning"));
const AdminReportsPage = lazy(() => import("@/pages/admin/reports"));
const AdminDatabasePage = lazy(() => import("@/pages/admin/database"));
const AdminSettingsPage = lazy(() => import("@/pages/admin/settings"));

const LegalPage = lazy(() => import("@/pages/legal"));
const RoulettePage = lazy(() => import("@/pages/roulette"));
const ContestsPage = lazy(() => import("@/pages/contests"));
const AiBotPage = lazy(() => import("@/pages/ai-bot"));
const SubmitPage = lazy(() => import("@/pages/submit"));
const AdminMaintenancePage = lazy(() => import("@/pages/admin/maintenance"));
const AdminSubmissionsPage = lazy(() => import("@/pages/admin/submissions"));
const AdminWeeklyEventPage = lazy(() => import("@/pages/admin/weekly-event"));

// admin gets the full dashboard; moderators and trainers get their own home screen
function AdminHome() {
  const { user } = useAuth();
  return user?.role === "admin" ? <AdminDashboardPage /> : <StaffHomePage />;
}

// admin sees every admin screen; moderators and trainers only the screens for their rank
function AdminOnly({ children }: { children: ReactNode }) {
  const { user, isLoading } = useAuth();
  const [location] = useLocation();
  if (isLoading) return null;
  if (!user || !canOpenAdminPath(user.role, location)) return <NotFoundPage />;
  return <>{children}</>;
}


function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <ToastProvider>
          <Layout>
            <ErrorBoundary>
            <Suspense fallback={<div className="py-24 text-center text-muted-foreground">جاري التحميل...</div>}>
            <Switch>
              {/* الصفحات الرئيسية */}
              <Route path="/" component={HomePage} />
              <Route path="/login" component={LoginPage} />
              <Route path="/register" component={RegisterPage} />
              <Route path="/forgot-password" component={ForgotPasswordPage} />
              
              {/* أدوات وميزات */}
              <Route path="/tools" component={ToolsPage} />
              <Route path="/tool/:slug" component={ToolRunnerPage} />
              <Route path="/security-lab" component={SecurityLabPage} />
              <Route path="/security-lab/:id" component={SecurityScanPage} />
              <Route path="/tasks" component={TasksPage} />
              
              {/* Chat */}
              <Route path="/chat" component={ChatPage} />
              
              {/* الدعم */}
              <Route path="/reset-password" component={ResetPasswordPage} />
              <Route path="/auth-callback" component={AuthCallbackPage} />
              <Route path="/support" component={SupportPage} />
              <Route path="/support/:id" component={TicketViewPage} />
              
              {/* إبداع ومحتوى */}
              <Route path="/file-creator" component={FileCreatorPage} />
              <Route path="/plans" component={PlansPage} />
              <Route path="/blog" component={BlogPage} />
              
              {/* الألعاب والتحديات */}
              <Route path="/games">{() => { window.location.replace("/roulette"); return null; }}</Route>
              <Route path="/challenges" component={ChallengesPage} />
              
              {/* الأدوات الشخصية والمجتمع */}
              <Route path="/my-tools" component={MyToolsPage} />
              <Route path="/my-invoices" component={MyInvoicesPage} />
              <Route path="/invoice/:number" component={InvoiceViewPage} />
              <Route path="/community-tools" component={CommunityToolsPage} />
              
              {/* الملف الشخصي والشحن */}
              <Route path="/profile" component={ProfilePage} />
              <Route path="/recharge" component={RechargePageMain} />
              <Route path="/bank-transfer" component={BankTransferPage} />
              
              {/* الدورات والنقاط والشهادات */}
              <Route path="/courses" component={CoursesPage} />
              <Route path="/points" component={PointsPage} />
              <Route path="/certificate/:id" component={CertificatePage} />
              <Route path="/cert-paths" component={CertPathsPage} />
              
              {/* ✅ الصفحات الجديدة */}
              <Route path="/dashboard" component={Dashboard} />
              <Route path="/search" component={SearchPage} />
              <Route path="/roadmap" component={RoadmapPage} />
              <Route path="/specialization/:id" component={SpecializationPage} />
              <Route path="/publish" component={PublishPage} />
              <Route path="/u/:username" component={UserProfilePage} />
              <Route path="/python-lab" component={PythonLabPage} />
              <Route path="/roadmap/:trackId/exam/:scope" component={RoadmapExamPage} />
              <Route path="/roadmap/:trackId/:lessonId" component={RoadmapLessonPage} />
              <Route path="/roadmap/:trackId" component={RoadmapTrackPage} />
              <Route path="/verify/:no" component={VerifyCertificatePage} />
              <Route path="/certificates" component={CertificatesPage} />
              <Route path="/labs" component={LabsPage} />
              <Route path="/investigations" component={InvestigationsPage} />
              <Route path="/investigations/:id" component={InvestigationRoomPage} />
              <Route path="/lab/:id" component={LabSitePage} />
              <Route path="/cases-lab" component={CasesLabList} />
              <Route path="/cases-lab/results" component={CasesLabResults} />
              <Route path="/cases-lab/:caseId/site" component={CasesLabSite} />
              <Route path="/cases-lab/:caseId" component={CasesLabRoom} />
              
              {/* ========== لوحة التحكم (Admin) ========== */}
              <Route path="/admin">{() => <AdminOnly><AdminHome /></AdminOnly>}</Route>
              <Route path="/admin/staff">{() => <AdminOnly><StaffHomePage /></AdminOnly>}</Route>
              <Route path="/admin/tools">{() => <AdminOnly><AdminToolsPage /></AdminOnly>}</Route>
              <Route path="/admin/security">{() => <AdminOnly><AdminSecurityPage /></AdminOnly>}</Route>
              <Route path="/admin/categories">{() => <AdminOnly><AdminCategoriesPage /></AdminOnly>}</Route>
              <Route path="/admin/tickets">{() => <AdminOnly><AdminTicketsPage /></AdminOnly>}</Route>
              <Route path="/admin/chat">{() => <AdminOnly><AdminChatPage /></AdminOnly>}</Route>
              <Route path="/admin/plans">{() => <AdminOnly><AdminPlansPage /></AdminOnly>}</Route>
              <Route path="/admin/points">{() => <AdminOnly><AdminPointsPage /></AdminOnly>}</Route>
              <Route path="/admin/upload-tool">{() => <AdminOnly><AdminUploadToolPage /></AdminOnly>}</Route>
              <Route path="/admin/roulette">{() => <AdminOnly><AdminRouletteControlPage /></AdminOnly>}</Route>
              <Route path="/admin/users">{() => <AdminOnly><AdminUsersPage /></AdminOnly>}</Route>
              <Route path="/admin/recharge-codes">{() => <AdminOnly><AdminRechargeCodesPage /></AdminOnly>}</Route>
              <Route path="/admin/tool-restores">{() => <AdminOnly><AdminToolRestoresPage /></AdminOnly>}</Route>
              <Route path="/admin/invoices">{() => <AdminOnly><AdminInvoicesPage /></AdminOnly>}</Route>
              <Route path="/admin/bank-transfers">{() => <AdminOnly><AdminBankTransfersPage /></AdminOnly>}</Route>
              <Route path="/admin/bot">{() => <AdminOnly><AdminBotSettings /></AdminOnly>}</Route>
              <Route path="/admin/stats">{() => <AdminOnly><AdminStatsPage /></AdminOnly>}</Route>
              <Route path="/admin/2fa">{() => <AdminOnly><Admin2FAPage /></AdminOnly>}</Route>
              <Route path="/admin/audit">{() => <AdminOnly><AdminAuditPage /></AdminOnly>}</Route>
              <Route path="/admin/specializations">{() => <AdminOnly><AdminSpecsPage /></AdminOnly>}</Route>
              <Route path="/admin/learning">{() => <AdminOnly><AdminLearningPage /></AdminOnly>}</Route>
              <Route path="/admin/reports">{() => <AdminOnly><AdminReportsPage /></AdminOnly>}</Route>
              <Route path="/admin/database">{() => <AdminOnly><AdminDatabasePage /></AdminOnly>}</Route>
              <Route path="/admin/settings">{() => <AdminOnly><AdminSettingsPage /></AdminOnly>}</Route>
              
              {/* 404 - صفحة غير موجودة */}
              <Route path="/about">{() => <LegalPage kind="about" />}</Route>
              <Route path="/privacy">{() => <LegalPage kind="privacy" />}</Route>
              <Route path="/terms">{() => <LegalPage kind="terms" />}</Route>
              <Route path="/roulette" component={RoulettePage} />
              <Route path="/contests" component={ContestsPage} />
              <Route path="/ai-bot" component={AiBotPage} />
              <Route path="/submit" component={SubmitPage} />
              <Route path="/admin/learn">{() => <AdminOnly><AdminLearnPage /></AdminOnly>}</Route>
              <Route path="/admin/maintenance">{() => <AdminOnly><AdminMaintenancePage /></AdminOnly>}</Route>
              <Route path="/admin/submissions">{() => <AdminOnly><AdminSubmissionsPage /></AdminOnly>}</Route>
              <Route path="/admin/weekly-event">{() => <AdminOnly><AdminWeeklyEventPage /></AdminOnly>}</Route>
              <Route component={NotFoundPage} />
            </Switch>
            </Suspense>
            </ErrorBoundary>
          </Layout>
        </ToastProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
" " 
