import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="/login" element={<div className="p-8 text-slate-700">CourseFlow — Scaffold Ready</div>} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
