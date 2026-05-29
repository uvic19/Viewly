const TMDB_API_KEY = import.meta.env.VITE_TMDB_API_KEY;
const BASE_URL = 'https://api.themoviedb.org/3';

export const TMDB_IMAGE_SIZES = {
    POSTER: 'w342', // Good balance for grid
    BACKDROP: 'w1280',
    THUMB: 'w185',
    ORIGINAL: 'original'
};

export const tmdb = {
    async searchTitles(query, page = 1) {
        if (!TMDB_API_KEY) throw new Error('TMDB API Key is missing');
        const response = await fetch(`${BASE_URL}/search/multi?api_key=${TMDB_API_KEY}&query=${encodeURIComponent(query)}&include_adult=false&page=${page}`);
        if (!response.ok) throw new Error('Failed to fetch from TMDB');
        const data = await response.json();

        let filteredResults = data.results.filter(item => (item.media_type === 'movie' || item.media_type === 'tv' || item.media_type === 'person') && !item.genre_ids?.includes(10766));

        // If no results, try fallback fuzzy matching against trending/popular
        if (filteredResults.length === 0 && page === 1 && query.length > 2) {
            try {
                // Fetch both trending and popular for a larger pool
                const [trending, popular] = await Promise.all([
                    this.getTrending(),
                    this.getPopular()
                ]);

                const pool = [...trending, ...popular];
                const bestMatches = pool
                    .filter((v, i, a) => a.findIndex(t => t.id === v.id) === i) // Deduplicate
                    .map(item => ({
                        item,
                        score: this.getSimilarity(query, item.title || item.name || '')
                    }))
                    .filter(match => match.score > 0.4) // Tolerance threshold
                    .sort((a, b) => b.score - a.score)
                    .slice(0, 5)
                    .map(match => ({ ...match.item, media_type: match.item.title ? 'movie' : 'tv' }));

                filteredResults = bestMatches;
            } catch (err) {
                console.warn('Fuzzy fallback failed:', err);
            }
        }

        return {
            results: filteredResults,
            total_pages: data.total_pages,
            total_results: data.total_results || filteredResults.length,
            isFuzzy: data.results.length === 0 && filteredResults.length > 0
        };
    },

    async searchPerson(query, page = 1) {
        if (!TMDB_API_KEY) throw new Error('TMDB API Key is missing');
        const response = await fetch(`${BASE_URL}/search/person?api_key=${TMDB_API_KEY}&query=${encodeURIComponent(query)}&include_adult=false&page=${page}`);
        if (!response.ok) throw new Error('Failed to fetch from TMDB');
        const data = await response.json();
        return {
            results: data.results,
            total_pages: data.total_pages,
            total_results: data.total_results
        };
    },

    async getPersonCombinedCredits(personId) {
        if (!TMDB_API_KEY) throw new Error('TMDB API Key is missing');
        const response = await fetch(`${BASE_URL}/person/${personId}/combined_credits?api_key=${TMDB_API_KEY}`);
        if (!response.ok) throw new Error('Failed to fetch person credits from TMDB');
        const data = await response.json();
        return data.cast.concat(data.crew).filter(item => !item.genre_ids?.includes(10766));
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
        const response = await fetch(`${BASE_URL}/${type}/${id}?api_key=${TMDB_API_KEY}&append_to_response=credits,videos,watch/providers,external_ids`);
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

    async discover(type = 'movie', params = {}) {
        if (!TMDB_API_KEY) throw new Error('TMDB API Key is missing');
        const queryParams = new URLSearchParams({
            api_key: TMDB_API_KEY,
            include_adult: 'false',
            include_video: 'false',
            ...params
        });
        const response = await fetch(`${BASE_URL}/discover/${type}?${queryParams.toString()}`);
        if (!response.ok) throw new Error(`Failed to discover ${type} from TMDB`);
        const data = await response.json();
        return {
            // Remove the genre filter from discover so we don't accidentally filter out too much content.
            // Some API integrations rely on genre filtering but since the user wants *everything* from TMDB,
            // we will bypass the 10766 (Soap) restriction specifically for the Explore page.
            results: data.results,
            total_pages: data.total_pages,
            total_results: data.total_results
        };
    },

    getImageUrl(path, size = TMDB_IMAGE_SIZES.POSTER) {
        if (!path) return '';
        if (path.startsWith('http')) return path;
        const formattedPath = path.startsWith('/') ? path : `/${path}`;
        return `https://image.tmdb.org/t/p/${size}${formattedPath}`;
    },

    // Fuzzy matching utility (Levenshtein Distance)
    getSimilarity(s1, s2) {
        let longer = s1.toLowerCase();
        let shorter = s2.toLowerCase();
        if (longer.length < shorter.length) {
            let temp = longer;
            longer = shorter;
            shorter = temp;
        }
        let longerLength = longer.length;
        if (longerLength === 0) return 1.0;
        return (longerLength - this.editDistance(longer, shorter)) / parseFloat(longerLength);
    },

    editDistance(s1, s2) {
        s1 = s1.toLowerCase();
        s2 = s2.toLowerCase();
        let costs = new Array();
        for (let i = 0; i <= s1.length; i++) {
            let lastValue = i;
            for (let j = 0; j <= s2.length; j++) {
                if (i === 0) costs[j] = j;
                else {
                    if (j > 0) {
                        let newValue = costs[j - 1];
                        if (s1.charAt(i - 1) !== s2.charAt(j - 1))
                            newValue = Math.min(Math.min(newValue, lastValue), costs[j]) + 1;
                        costs[j - 1] = lastValue;
                        lastValue = newValue;
                    }
                }
            }
            if (i > 0) costs[s2.length] = lastValue;
        }
        return costs[s2.length];
    }
};
