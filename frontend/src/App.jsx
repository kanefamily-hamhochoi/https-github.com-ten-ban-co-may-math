import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import ChatRoom from './pages/ChatRoom';
import LessonList from './pages/LessonList';
import LessonPage from './pages/LessonPage';
import PracticePage from './pages/PracticePage';
import ParentPage from './pages/ParentPage';
import PinGate from './components/PinGate';

export default function App() {
  return (
    <PinGate>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/chat" element={<ChatRoom />} />
          <Route path="/hoc" element={<LessonList />} />
          <Route path="/hoc/:chapterId" element={<LessonPage />} />
          <Route path="/hoc/:chapterId/luyen-tap" element={<PracticePage />} />
          <Route path="/phu-huynh" element={<ParentPage />} />
        </Routes>
      </BrowserRouter>
    </PinGate>
  );
}
