import { Link } from "react-router-dom";
import "./TheatreCard.css";
import { buildDirectionsUrl,buildAddress } from "../../../utils/theatreLocation";




const TheatreCard = ({ theatre }) => {

    const address = buildAddress(theatre);

    const isActive = theatre.status === "active";

    return (
        <article
            className={`theatre-card ${isActive ? "" : "theatre-card--off"}`}
        >

            <header className="theatre-card-header">

                <div className="theatre-card-title">

                    {theatre.city && (
                        <span className="theatre-card-city">
                            {theatre.city}
                        </span>
                    )}

                    <h3>{theatre.name}</h3>

                </div>

                <span
                    className={`theatre-status ${theatre.status}`}
                >
                    {theatre.status}
                </span>

            </header>

            <div className="theatre-card-body">

                <p className="theatre-description">
                    {theatre.description || ""}
                </p>

                <dl className="theatre-info-list">

                    <div>
                        <dt>Location</dt>
                        <dd>{address || "Address not available"}</dd>
                    </div>

                    {/* {theatre.phone && (
                        <div>
                            <dt>Contact</dt>
                            <dd>
                                <a href={`tel:${theatre.phone}`}>
                                    {theatre.phone}
                                </a>
                            </dd>
                        </div>
                    )} */}

                </dl>

            </div>

            <footer className="theatre-card-footer">

                <Link
                    to={`/theatres/${theatre.id}`}
                    className="theatre-details-btn"
                >
                    View Theatre
                </Link>

                {address && (
                    <a
                        href={buildDirectionsUrl(theatre, address)}
                        target="_blank"
                        rel="noreferrer"
                        className="theatre-directions-btn"
                    >
                        Directions
                    </a>
                )}

            </footer>

        </article>
    );
};

export default TheatreCard;