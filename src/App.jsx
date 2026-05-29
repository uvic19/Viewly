import { Routes, Route, useLocation } from 'react-router-dom'
import Home from './pages/Home'
import Login from './pages/Login'
import Library from './pages/Library'
import ListDetails from './pages/ListDetails'
import Rooms from './pages/Rooms'
import Search from './pages/Search'
import Explore from './pages/Explore'
import NotFound from './pages/NotFound'
import Profile from './pages/Profile'
import DownloadApp from './pages/DownloadApp'
import Studio from './pages/Studio'
import Navbar from './components/layout/Navbar'
import BottomNav from './components/layout/BottomNav'
import { AuthProvider } from './context/AuthContext'
import { ModalProvider, useModal } from './context/ModalContext'
import MovieDetailsModal from './components/shared/MovieDetailsModal'
import PersonDetailsModal from './components/shared/PersonDetailsModal'
import StreamingModal from './components/shared/StreamingModal'

function ModalRoot() {
  const { 
    isModalOpen, 
    selectedMovie, 
    closeModal, 
    handleAddTitle, 
    handleRemoveTitle, 
    addingId, 
    user, 
    openModal,
    streamingMovie,
    closeStreamingModal 
  } = useModal();

  return (
    <>
      {(isModalOpen || selectedMovie) && (
        selectedMovie?.media_type === 'person' ? (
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
        ) : (
          <MovieDetailsModal
            isOpen={isModalOpen}
            onClose={closeModal}
            titleData={selectedMovie}
            onAdd={handleAddTitle}
            onRemove={handleRemoveTitle}
            addingId={addingId}
            user={user}
          />
        )
      )}
      
      {streamingMovie && (
        <StreamingModal 
          isOpen={!!streamingMovie}
          onClose={closeStreamingModal}
          movie={streamingMovie}
        />
      )}
    </>
  );
}

function AppContent() {
  const location = useLocation()
  const isStudioRoute = location.pathname.startsWith('/studio')

  if (isStudioRoute) {
    return (
      <Routes>
        <Route path="/studio/*" element={<Studio />} />
      </Routes>
    )
  }

  return (
    <div className="min-h-screen bg-background-dark text-text-primary font-sans selection:bg-primary selection:text-primary-content">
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
          <Route path="/download" element={<DownloadApp />} />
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
