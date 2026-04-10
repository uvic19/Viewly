import React, { createContext, useContext, useState, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './AuthContext';

const ModalContext = createContext();

export function ModalProvider({ children }) {
    const [selectedMovie, setSelectedMovie] = useState(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [addingId, setAddingId] = useState(null);
    const [streamingMovie, setStreamingMovie] = useState(null);
    const { user } = useAuth();

    const openStreamingModal = useCallback((movie) => {
        setStreamingMovie(movie);
    }, []);

    const closeStreamingModal = useCallback(() => {
        setStreamingMovie(null);
    }, []);

    const openModal = useCallback((movie) => {
        setSelectedMovie(movie);
        setIsModalOpen(true);
    }, []);

    const closeModal = useCallback(() => {
        setIsModalOpen(false);
        // Don't nullify selectedMovie immediately to allow for exit animations
        setTimeout(() => {
            if (!isModalOpen) setSelectedMovie(null);
        }, 300);
    }, [isModalOpen]);

    const handleAddTitle = async (item, status = 'plan_to_watch', priority = 2) => {
        if (!user) return;
        setAddingId(item.id);

        try {
            // First ensure the title exists in our cache
            const { error: titleError } = await supabase
                .from('titles')
                .upsert({
                    tmdb_id: item.id,
                    title: item.title || item.name,
                    year: item.release_date ? parseInt(item.release_date.split('-')[0]) : (item.first_air_date ? parseInt(item.first_air_date.split('-')[0]) : null),
                    poster_url: item.poster_path ? `https://image.tmdb.org/t/p/w500${item.poster_path}` : null,
                    type: item.media_type || (item.title ? 'movie' : 'tv')
                }, { onConflict: 'tmdb_id' });

            if (titleError) throw titleError;

            // Get the inserted/updated title's internal ID
            const { data: titleData } = await supabase
                .from('titles')
                .select('id')
                .eq('tmdb_id', item.id)
                .single();

            // Add to user's personal library
            const { error: userTitleError } = await supabase
                .from('user_titles')
                .upsert({
                    user_id: user.id,
                    title_id: titleData.id,
                    status: status,
                    priority: priority
                }, { onConflict: 'user_id,title_id' });

            if (userTitleError) throw userTitleError;

            // Show success briefly
            setTimeout(() => setAddingId(null), 1500);

        } catch (error) {
            console.error('Error adding title:', error);
            setAddingId(null);
        }
    };

    const handleRemoveTitle = async (item) => {
        if (!user) return;
        setAddingId(item.id);

        try {
            const { data: titleData } = await supabase
                .from('titles')
                .select('id')
                .eq('tmdb_id', item.id)
                .single();

            if (titleData) {
                const { error } = await supabase
                    .from('user_titles')
                    .delete()
                    .eq('user_id', user.id)
                    .eq('title_id', titleData.id);

                if (error) throw error;
            }

            setTimeout(() => setAddingId(null), 1000);
        } catch (error) {
            console.error('Error removing title:', error);
            setAddingId(null);
        }
    };

    return (
        <ModalContext.Provider value={{
            selectedMovie,
            isModalOpen,
            addingId,
            openModal,
            closeModal,
            handleAddTitle,
            handleRemoveTitle,
            user,
            streamingMovie,
            openStreamingModal,
            closeStreamingModal
        }}>
            {children}
        </ModalContext.Provider>
    );
}

export function useModal() {
    const context = useContext(ModalContext);
    if (!context) {
        throw new Error('useModal must be used within a ModalProvider');
    }
    return context;
}
