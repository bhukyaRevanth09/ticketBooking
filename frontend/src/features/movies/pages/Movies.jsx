import { useEffect, useMemo, useState } from "react";

import movieApi from "../api/movieApi";
import MovieCard from "../components/MovieCard";

import "./Movie.css";

const LANGUAGES = ["All", "Telugu", "Hindi", "English", "Tamil","Kanada","Malayalam"];


// Convert movie.language into a clean array of lowercase languages
// Works for: "Telugu, Tamil, English"  |  "Telugu/Hindi"  |  ["Telugu", "Tamil"]

const getMovieLanguages = (language) => {

    if (!language) return [];

    const list = Array.isArray(language)
        ? language
        : String(language).split(/[,/|&]+/);

    return list
        .map((lang) => String(lang).trim().toLowerCase())
        .filter(Boolean);
};


const formatReleaseDate = (value) => {

    if (!value) return "";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "";

    return date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
    });
};


const dateValue = (value) => {

    const time = new Date(value).getTime();

    return Number.isNaN(time) ? 0 : time;
};


// One section of the page (Now Showing / Coming Soon)

const MovieSection = ({ title, subtitle, movies, upcoming = false }) => (

    <section className="movies-section">

        <div className="movies-section-head">

            <div>
                <h2>{title}</h2>
                <p>{subtitle}</p>
            </div>

            <span className="movies-section-count">
                {movies.length}
            </span>

        </div>

        <div className="movies-grid">

            {movies.map((movie) => (

                <div className="movies-item" key={movie.id}>

                    <MovieCard movie={movie} />

                    {upcoming && formatReleaseDate(movie.release_date) && (
                        <p className="movies-release">
                            Releases{" "}
                            {formatReleaseDate(movie.release_date)}
                        </p>
                    )}

                </div>

            ))}

        </div>

    </section>
);


const Movies = () => {

    const [movies, setMovies] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [selectedLanguage, setSelectedLanguage] = useState("All");
    const [searchTerm, setSearchTerm] = useState("");


    const fetchMovies = async () => {

        try {

            setLoading(true);
            setError("");

            const response =
                await movieApi.getAllMovies();

            setMovies(response.data || []);

        } catch (error) {

            console.error(
                "Failed to fetch movies:",
                error
            );

            setError(
                error.response?.data?.error?.message ||
                "Failed to load movies"
            );

        } finally {

            setLoading(false);

        }
    };


    useEffect(() => {
        fetchMovies();
    }, []);


    // Customers only see released + upcoming movies (stopped / archived are hidden)

    const visibleMovies = useMemo(
        () =>
            movies.filter(
                (movie) =>
                    movie.status === "released" ||
                    movie.status === "upcoming"
            ),
        [movies]
    );


    // Language (multi-language aware) + search filter

    const filteredMovies = useMemo(() => {

        const term = searchTerm.trim().toLowerCase();

        return visibleMovies.filter((movie) => {

            const matchesLanguage =
                selectedLanguage === "All" ||
                getMovieLanguages(movie.language).includes(
                    selectedLanguage.toLowerCase()
                );

            const matchesSearch =
                !term ||
                movie.title?.toLowerCase().includes(term);

            return matchesLanguage && matchesSearch;
        });

    }, [visibleMovies, selectedLanguage, searchTerm]);


    // Now showing: newest release first
    const nowShowing = useMemo(
        () =>
            filteredMovies
                .filter((movie) => movie.status === "released")
                .sort(
                    (a, b) =>
                        dateValue(b.release_date) -
                        dateValue(a.release_date)
                ),
        [filteredMovies]
    );


    // Coming soon: soonest release first
    const comingSoon = useMemo(
        () =>
            filteredMovies
                .filter((movie) => movie.status === "upcoming")
                .sort(
                    (a, b) =>
                        dateValue(a.release_date) -
                        dateValue(b.release_date)
                ),
        [filteredMovies]
    );


    if (loading) {

        return (
            <div className="movies-state">
                <p>Loading movies...</p>
            </div>
        );
    }


    if (error) {

        return (
            <div className="movies-state movies-error">

                <p>{error}</p>

                <button
                    onClick={fetchMovies}
                    className="movies-retry-button"
                >
                    Try Again
                </button>

            </div>
        );
    }


    return (
        <div className="movies-page">

            {/* Header */}

            <section className="movies-header">

                <div>
                    <h1>Movies</h1>

                    <p>
                        Explore movies and find available
                        shows.
                    </p>
                </div>


                <div className="movies-search">

                    <input
                        type="text"
                        placeholder="Search movies..."
                        value={searchTerm}
                        onChange={(e) =>
                            setSearchTerm(e.target.value)
                        }
                    />

                </div>

            </section>


            {/* Filters */}

            <section className="movies-filters">

                {LANGUAGES.map((language) => (
                    <button
                        key={language}
                        className={`filter-button ${
                            selectedLanguage === language
                                ? "active"
                                : ""
                        }`}
                        onClick={() =>
                            setSelectedLanguage(language)
                        }
                    >
                        {language}
                    </button>
                ))}

            </section>


            {/* Movies */}

            {filteredMovies.length === 0 ? (

                <div className="movies-state">
                    <h2>No movies found</h2>

                    <p>
                        {visibleMovies.length === 0
                            ? "There are no movies available right now."
                            : "No movies match your selection."}
                    </p>
                </div>

            ) : (

                <>
                    {nowShowing.length > 0 && (
                        <MovieSection
                            title="Now Showing"
                            subtitle="Book tickets for movies playing now."
                            movies={nowShowing}
                        />
                    )}

                    {comingSoon.length > 0 && (
                        <MovieSection
                            title="Coming Soon"
                            subtitle="Releasing soon. Shows open on the release date."
                            movies={comingSoon}
                            upcoming
                        />
                    )}
                </>

            )}

        </div>
    );
};

export default Movies;