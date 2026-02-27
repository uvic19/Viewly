import { Routes, Route } from 'react-router-dom'
import Home from './pages/Home'
import Login from './pages/Login'
import Library from './pages/Library'
import ListDetails from './pages/ListDetails'
import Rooms from './pages/Rooms'
import Navbar from './components/layout/Navbar'
import { AuthProvider } from './context/AuthContext'
import { ModalProvider, useModal } from './context/ModalContext'
import MovieDetailsModal from './components/shared/MovieDetailsModal'

function ModalRoot() {
  const { isModalOpen, selectedMovie, closeModal, handleAddTitle, handleRemoveTitle, addingId, user } = useModal();

  if (!isModalOpen && !selectedMovie) return null;

  return (
    <MovieDetailsModal
      isOpen={isModalOpen}
      onClose={closeModal}
      titleData={selectedMovie}
      onAdd={handleAddTitle}
      onRemove={handleRemoveTitle}
      addingId={addingId}
      user={user}
    />
  );
}

function AppContent() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-50 font-sans selection:bg-indigo-500/30">
      <Navbar />
      <main className="w-full">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/library" element={<Library />} />
          <Route path="/library/:id" element={<ListDetails />} />
          <Route path="/rooms" element={<Rooms />} />
        </Routes>
      </main>

      <ModalRoot />
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <ModalProvider>
        <AppContent />
      </ModalProvider>
    </AuthProvider>
  )
}

export default App
