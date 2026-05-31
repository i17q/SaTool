import { Switch, Route } from "wouter";
import { AuthProvider } from "@/lib/auth";
import { Layout } from "@/components/layout";

// استيرادات الصفحات مع أسماء مختلفة لضمان عدم التعارض
import HomePage from "@/pages/home";
import LoginPage from "@/pages/login";
import RegisterPage from "@/pages/register";
import ToolsPage from "@/pages/tools";
import ToolRunnerPage from "@/pages/tool-runner";
import TasksPage from "@/pages/tasks";
import ChatChannelsPage from "@/pages/chat/index";
import ChatRoomPage from "@/pages/chat/[channelId]";
import PrivateChatPage from "@/pages/chat/private/[userId]";
import SupportPage from "@/pages/support/index";
import TicketViewPage from "@/pages/support/[id]";
import FileCreatorPage from "@/pages/file-creator";
import CodeEditorPage from "@/pages/code-editor";
import PlansPage from "@/pages/plans";
import ContestsPage from "@/pages/contests";
import RoulettePageMain from "@/pages/roulette";
import MyToolsPage from "@/pages/my-tools";
import CommunityToolsPage from "@/pages/community-tools";
import ProfilePage from "@/pages/profile";
import RechargePageMain from "@/pages/recharge";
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
import NotFoundPage from "@/pages/not-found";

function App() {
  return (
    <AuthProvider>
      <Layout>
        <Switch>
          {/* الصفحات الرئيسية */}
          <Route path="/" component={HomePage} />
          <Route path="/login" component={LoginPage} />
          <Route path="/register" component={RegisterPage} />
          
          {/* أدوات وميزات */}
          <Route path="/tools" component={ToolsPage} />
          <Route path="/tool/:slug" component={ToolRunnerPage} />
          <Route path="/tasks" component={TasksPage} />
          
          {/* الدردشة */}
          <Route path="/chat" component={ChatChannelsPage} />
          <Route path="/chat/:channelId" component={ChatRoomPage} />
          <Route path="/chat/private/:userId" component={PrivateChatPage} />
          
          {/* الدعم */}
          <Route path="/support" component={SupportPage} />
          <Route path="/support/:id" component={TicketViewPage} />
          
          {/* إبداع ومحتوى */}
          <Route path="/file-creator" component={FileCreatorPage} />
          <Route path="/code-editor" component={CodeEditorPage} />
          <Route path="/plans" component={PlansPage} />
          <Route path="/contests" component={ContestsPage} />
          <Route path="/roulette" component={RoulettePageMain} />
          
          {/* الأدوات الشخصية والمجتمع */}
          <Route path="/my-tools" component={MyToolsPage} />
          <Route path="/community-tools" component={CommunityToolsPage} />
          
          {/* الملف الشخصي والشحن */}
          <Route path="/profile" component={ProfilePage} />
          <Route path="/recharge" component={RechargePageMain} />
          
          {/* لوحة التحكم الإدارية */}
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
          
          {/* 404 - صفحة غير موجودة */}
          <Route component={NotFoundPage} />
        </Switch>
      </Layout>
    </AuthProvider>
  );
}

export default App;