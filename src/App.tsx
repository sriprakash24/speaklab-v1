import { Navigate, Route, Routes } from "react-router-dom";
import Nav from "./components/Nav";
import Speaking from "./pages/Speaking";
import Listening from "./pages/Listening";
import GroupDiscussion from "./pages/GroupDiscussion";
import PastSessions from "./pages/PastSessions";
import Admin from "./pages/Admin";

export default function App() {
  return (
    <div className="min-h-screen">
      <Nav />
      <main className="pb-16">
        <Routes>
          <Route path="/" element={<Navigate to="/speaking" replace />} />
          <Route path="/speaking" element={<Speaking />} />
          <Route path="/listening" element={<Listening />} />
          <Route path="/group-discussion" element={<GroupDiscussion />} />
          <Route path="/history" element={<PastSessions />} />
          <Route path="/admin" element={<Admin />} />
        </Routes>
      </main>
    </div>
  );
}
