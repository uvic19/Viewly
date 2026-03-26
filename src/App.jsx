import { Routes, Route } from 'react-router-dom'
import Home from './pages/Home'
import Login from './pages/Login'
import Library from './pages/Library'
import ListDetails from './pages/ListDetails'
import Rooms from './pages/Rooms'
import Search from './pages/Search'
import Explore from './pages/Explore'
import NotFound from './pages/NotFound'
import Profile from './pages/Profile'
import Navbar from './components/layout/Navbar'
import BottomNav from './components/layout/BottomNav'
import { AuthProvider } from './context/AuthContext'
import { ModalProvider, useModal } from './context/ModalContext'
import MovieDetailsModal from './components/shared/MovieDetailsModal'
import PersonDetailsModal from './components/shared/PersonDetailsModal'

function ModalRoot() {
  const { isModalOpen, selectedMovie, closeModal, handleAddTitle, handleRemoveTitle, addingId, user, openModal } = useModal();

  if (!isModalOpen && !selectedMovie) return null;

  if (selectedMovie?.media_type === 'person') {
    return (
      <PersonDetailsModal
        isOpen={isModalOpen}
        onClose={closeModal}
        personData={selectedMovie}
        onMovieSelect={(movie) => {
          closeModal();
          setTimeout(() => {
            openModal(movie);
          }, 300);
        }}
      />
    );
  }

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
      <main className="w-full pb-20 lg:pb-0">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/library" element={<Library />} />
          <Route path="/library/:id" element={<ListDetails />} />
          <Route path="/rooms" element={<Rooms />} />
          <Route path="/explore" element={<Explore />} />
          <Route path="/search" element={<Search />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>

      <BottomNav />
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
