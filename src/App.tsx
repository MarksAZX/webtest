import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ThemeProvider } from 'next-themes';
import HomePage from './pages/HomePage';
import ScenePage from './pages/ScenePage';
import ClapperboardPage from './pages/ClapperboardPage';

export default function App() {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/project/:id" element={<ScenePage />} />
          <Route path="/director" element={<ClapperboardPage />} />
          <Route path="/director/:projectId" element={<ClapperboardPage />} />
        </Routes>
      </BrowserRouter>
    </ThemeProvider>
  );
}

