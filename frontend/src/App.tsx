import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import LanguageSelect from './pages/LanguageSelect';
import ProfileForm from './pages/ProfileForm';
import DeviceCheck from './pages/DeviceCheck';
import Interview from './pages/Interview';
import Completion from './pages/Completion';
import AdminLogin from './pages/AdminLogin';
import AdminDashboard from './pages/AdminDashboard';
import SessionDetail from './pages/SessionDetail';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LanguageSelect />} />
        <Route path="/profile" element={<ProfileForm />} />
        <Route path="/device-check" element={<DeviceCheck />} />
        <Route path="/interview" element={<Interview />} />
        <Route path="/done" element={<Completion />} />
        <Route path="/admin" element={<AdminLogin />} />
        <Route path="/admin/dashboard" element={<AdminDashboard />} />
        <Route path="/admin/sessions/:id" element={<SessionDetail />} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  );
}
