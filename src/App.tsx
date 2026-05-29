import { Switch, Route } from "wouter";
import { AuthProvider } from "@/lib/auth";
import { Layout } from "@/components/layout";
import Home from "@/pages/home";
import Login from "@/pages/login";
import Register from "@/pages/register";
import Tools from "@/pages/tools";
import ToolRunner from "@/pages/tool-runner";
import Tasks from "@/pages/tasks";
import ChatChannels from "@/pages/chat/index";
import ChatRoom from "@/pages/chat/[channelId]";
import PrivateChat from "@/pages/chat/private/[userId]";
import Support from "@/pages/support/index";
import TicketView from "@/pages/support/[id]";
import FileCreator from "@/pages/file-creator";
import CodeEditor from "@/pages/code-editor";
import Plans from "@/pages/plans";
import Contests from "@/pages/contests";
import RoulettePage from "@/pages/roulette";
import MyTools from "@/pages/my-tools";
import CommunityTools from "@/pages/community-tools";
import Profile from "@/pages/profile";
import RechargePage from "@/pages/recharge";
import AdminDashboard from "@/pages/admin/index";
import AdminTools from "@/pages/admin/tools";
import AdminCategories from "@/pages/admin/categories";
import AdminTickets from "@/pages/admin/tickets";
import AdminChat from "@/pages/admin/chat";
import AdminPlans from "@/pages/admin/plans";
import AdminPoints from "@/pages/admin/points";
import AdminUploadTool from "@/pages/admin/upload-tool";
import AdminRouletteControl from "@/pages/admin/roulette-control";
import AdminUsers from "@/pages/admin/users";
import AdminRechargeCodes from "@/pages/admin/recharge-codes";
import NotFound from "@/pages/not-found";

function App() {
  return (
    <AuthProvider>
      <Layout>
        <Switch>
          <Route path="/" component={Home} />
          <Route path="/login" component={Login} />
          <Route path="/register" component={Register} />
          <Route path="/tools" component={Tools} />
          <Route path="/tool/:slug" component={ToolRunner} />
          <Route path="/tasks" component={Tasks} />
          <Route path="/chat" component={ChatChannels} />
          <Route path="/chat/:channelId" component={ChatRoom} />
          <Route path="/chat/private/:userId" component={PrivateChat} />
          <Route path="/support" component={Support} />
          <Route path="/support/:id" component={TicketView} />
          <Route path="/file-creator" component={FileCreator} />
          <Route path="/code-editor" component={CodeEditor} />
          <Route path="/plans" component={Plans} />
          <Route path="/contests" component={Contests} />
          <Route path="/roulette" component={RoulettePage} />
          <Route path="/my-tools" component={MyTools} />
          <Route path="/community-tools" component={CommunityTools} />
          <Route path="/profile" component={Profile} />
          <Route path="/recharge" component={RechargePage} />
          <Route path="/admin" component={AdminDashboard} />
          <Route path="/admin/tools" component={AdminTools} />
          <Route path="/admin/categories" component={AdminCategories} />
          <Route path="/admin/tickets" component={AdminTickets} />
          <Route path="/admin/chat" component={AdminChat} />
          <Route path="/admin/plans" component={AdminPlans} />
          <Route path="/admin/points" component={AdminPoints} />
          <Route path="/admin/upload-tool" component={AdminUploadTool} />
          <Route path="/admin/roulette" component={AdminRouletteControl} />
          <Route path="/admin/users" component={AdminUsers} />
          <Route path="/admin/recharge-codes" component={AdminRechargeCodes} />
          <Route component={NotFound} />
        </Switch>
      </Layout>
    </AuthProvider>
  );
}

export default App;