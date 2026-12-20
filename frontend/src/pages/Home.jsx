import { Link } from "react-router-dom";
import './Home.css'

const Home = () => {
    return (
        <div className="home-page">

            {/* Hero Section */}
            <section className="home-hero">
                <div className="home-hero-content">
                    <h1>
                        Book Your Tickets
                        <br />
                        Easily & Quickly
                    </h1>

                    <p>
                        Discover movies, events, theatres and book
                        your tickets in just a few clicks.
                    </p>

                    <div className="home-hero-actions">
                        <Link to="/movies" className="home-primary-btn">
                            Browse Movies
                        </Link>

                        <Link to="/events" className="home-secondary-btn">
                            Explore Events
                        </Link>
                    </div>
                </div>
            </section>


            {/* Categories */}
            <section className="home-section">
                <div className="home-section-header">
                    <h2>Explore</h2>
                    <p>Find what you want to watch or attend.</p>
                </div>

                <div className="home-categories">

                    <Link
                        to="/movies"
                        className="home-category-card"
                    >
                        <div className="home-category-icon">
                            🎬
                        </div>

                        <h3>Movies</h3>

                        <p>
                            Browse movies and find available shows.
                        </p>
                    </Link>


                    <Link
                        to="/events"
                        className="home-category-card"
                    >
                        <div className="home-category-icon">
                            🎫
                        </div>

                        <h3>Events</h3>

                        <p>
                            Discover upcoming events and experiences.
                        </p>
                    </Link>


                    <Link
                        to="/theatres"
                        className="home-category-card"
                    >
                        <div className="home-category-icon">
                            🏢
                        </div>

                        <h3>Theatres</h3>

                        <p>
                            Find theatres and available screens.
                        </p>
                    </Link>

                </div>
            </section>


            {/* How It Works */}
            <section className="home-section home-how-section">

                <div className="home-section-header">
                    <h2>How It Works</h2>

                    <p>
                        Book your tickets in three simple steps.
                    </p>
                </div>


                <div className="home-steps">

                    <div className="home-step">
                        <span>1</span>

                        <h3>Choose</h3>

                        <p>
                            Select a movie, event or theatre.
                        </p>
                    </div>


                    <div className="home-step">
                        <span>2</span>

                        <h3>Select Seats</h3>

                        <p>
                            Choose your preferred available seats.
                        </p>
                    </div>


                    <div className="home-step">
                        <span>3</span>

                        <h3>Book</h3>

                        <p>
                            Complete your booking and get your ticket.
                        </p>
                    </div>

                </div>

            </section>


            {/* Call To Action */}
            <section className="home-cta">

                <h2>Ready to book your next experience?</h2>

                <p>
                    Explore movies and events available near you.
                </p>

                <Link
                    to="/movies"
                    className="home-primary-btn"
                >
                    Start Exploring
                </Link>

            </section>

        </div>
    );
};

export default Home;