import { useEffect, useState } from "react";

export const getPoster = (movie) =>
    movie?.poster_url || movie?.posterUrl || "";

// Backdrop / "backside" banner image
export const getBanner = (movie) =>
    movie?.banner_url || movie?.bannerUrl || "";

export const formatDuration = (minutes) => {
    const total = Number(minutes);

    if (!total || total < 1) return "—";

    const hours = Math.floor(total / 60);
    const mins = total % 60;

    if (!hours) return `${mins}m`;

    return mins ? `${hours}h ${mins}m` : `${hours}h`;
};

export const formatDate = (value) => {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleDateString(undefined, {
        day: "numeric",
        month: "short",
        year: "numeric",
    });
};

export const splitGenres = (genre) =>
    genre
        ? String(genre)
              .split(",")
              .map((item) => item.trim())
              .filter(Boolean)
        : [];

export const isValidUrl = (value) => {
    try {
        const url = new URL(value);
        return url.protocol === "http:" || url.protocol === "https:";
    } catch {
        return false;
    }
};

/**
 * Shows the image, or a dark placeholder with the title's first letter
 * when there is no URL or the image fails to load.
 */
export const MovieImage = ({ src, alt = "", label = "M" }) => {
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        setFailed(false);
    }, [src]);

    if (!src || failed) {
        return (
            <div className="mv-img-fallback" role="img" aria-label={alt}>
                <span>{label}</span>
            </div>
        );
    }

    return (
        <img
            src={src}
            alt={alt}
            loading="lazy"
            onError={() => setFailed(true)}
        />
    );
};