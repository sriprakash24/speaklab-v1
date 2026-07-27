import { Navigate, Route, Routes } from "react-router-dom";
import Nav from "./components/Nav";
import Speaking from "./pages/Speaking";
import CopyMe from "./pages/CopyMe";
import TamilToEnglish from "./pages/TamilToEnglish";
import Listening from "./pages/Listening";
import GroupDiscussion from "./pages/GroupDiscussion";
import MockInterview1 from "./pages/MockInterview1";
import SentenceBuilder from "./pages/SentenceBuilder";
import PastSessions from "./pages/PastSessions";
import Admin from "./pages/Admin";
import { LevelProvider } from "./context/LevelContext";

export default function App() {
  return (
    <LevelProvider>
      <div className="min-h-screen">
        <Nav />
        <main className="pb-16">
          <Routes>
            <Route path="/" element={<Navigate to="/speaking" replace />} />
            <Route path="/speaking" element={<Speaking />} />
            <Route path="/copy-me" element={<CopyMe />} />
            <Route path="/tamil-to-english" element={<TamilToEnglish />} />
            <Route path="/sentence-builder" element={<SentenceBuilder />} />
            <Route path="/listening" element={<Listening />} />
            <Route path="/group-discussion" element={<GroupDiscussion />} />
            <Route path="/mock-interview-1" element={<MockInterview1 />} />
            <Route path="/history" element={<PastSessions />} />
            <Route path="/admin" element={<Admin />} />
          </Routes>
        </main>
      </div>
    </LevelProvider>
  );
}
