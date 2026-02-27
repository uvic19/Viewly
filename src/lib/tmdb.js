const TMDB_API_KEY = import.meta.env.VITE_TMDB_API_KEY;
const BASE_URL = 'https://api.themoviedb.org/3';

export const TMDB_IMAGE_SIZES = {
    POSTER: 'w342', // Good balance for grid
    BACKDROP: 'w1280',
    THUMB: 'w185',
    ORIGINAL: 'original'
};

export const tmdb = {
    async searchTitles(query) {
        if (!TMDB_API_KEY) throw new Error('TMDB API Key is missing');
        const response = await fetch(`${BASE_URL}/search/multi?api_key=${TMDB_API_KEY}&query=${encodeURIComponent(query)}&include_adult=false`);
        if (!response.ok) throw new Error('Failed to fetch from TMDB');
        const data = await response.json();
        return data.results.filter(item => (item.media_type === 'movie' || item.media_type === 'tv') && !item.genre_ids?.includes(10766));
    },

    async getTrending(type = 'all') {
        if (!TMDB_API_KEY) throw new Error('TMDB API Key is missing');
        const response = await fetch(`${BASE_URL}/trending/${type}/day?api_key=${TMDB_API_KEY}`);
        if (!response.ok) throw new Error('Failed to fetch trending from TMDB');
        const data = await response.json();
        return data.results.filter(item => !item.genre_ids?.includes(10766));
    },

    async getPopular(type = 'movie') {
        if (!TMDB_API_KEY) throw new Error('TMDB API Key is missing');
        const response = await fetch(`${BASE_URL}/${type}/popular?api_key=${TMDB_API_KEY}`);
        if (!response.ok) throw new Error('Failed to fetch popular from TMDB');
        const data = await response.json();
        return data.results.filter(item => !item.genre_ids?.includes(10766));
    },

    async getTopRated(type = 'movie') {
        if (!TMDB_API_KEY) throw new Error('TMDB API Key is missing');
        const response = await fetch(`${BASE_URL}/${type}/top_rated?api_key=${TMDB_API_KEY}`);
        if (!response.ok) throw new Error('Failed to fetch top rated from TMDB');
        const data = await response.json();
        return data.results.filter(item => !item.genre_ids?.includes(10766));
    },

    async getUpcoming() {
        if (!TMDB_API_KEY) throw new Error('TMDB API Key is missing');
        const response = await fetch(`${BASE_URL}/movie/upcoming?api_key=${TMDB_API_KEY}`);
        if (!response.ok) throw new Error('Failed to fetch upcoming from TMDB');
        const data = await response.json();
        return data.results.filter(item => !item.genre_ids?.includes(10766));
    },

    async getDetails(id, type) {
        if (!TMDB_API_KEY) throw new Error('TMDB API Key is missing');
        const response = await fetch(`${BASE_URL}/${type}/${id}?api_key=${TMDB_API_KEY}&append_to_response=credits,videos`);
        if (!response.ok) throw new Error('Failed to fetch details from TMDB');
        const data = await response.json();
        return data;
    },

    async getIndianMovies() {
        if (!TMDB_API_KEY) throw new Error('TMDB API Key is missing');
        // Get from year 2023 onwards to ensure "trending" feel
        const response = await fetch(`${BASE_URL}/discover/movie?api_key=${TMDB_API_KEY}&with_origin_country=IN&sort_by=popularity.desc&primary_release_date.gte=2023-01-01`);
        if (!response.ok) throw new Error('Failed to fetch Indian movies from TMDB');
        const data = await response.json();
        return data.results.filter(item => !item.genre_ids?.includes(10766));
    },

    async getIndianShows() {
        if (!TMDB_API_KEY) throw new Error('TMDB API Key is missing');
        // Get from year 2022 onwards to capture ongoing popular web series
        const response = await fetch(`${BASE_URL}/discover/tv?api_key=${TMDB_API_KEY}&with_origin_country=IN&sort_by=popularity.desc&first_air_date.gte=2022-01-01`);
        if (!response.ok) throw new Error('Failed to fetch Indian shows from TMDB');
        const data = await response.json();
        return data.results.filter(item => !item.genre_ids?.includes(10766));
    },

    getImageUrl(path, size = TMDB_IMAGE_SIZES.POSTER) {
        if (!path) return '';
        if (path.startsWith('http')) return path;
        const formattedPath = path.startsWith('/') ? path : `/${path}`;
        return `https://image.tmdb.org/t/p/${size}${formattedPath}`;
    }
};
