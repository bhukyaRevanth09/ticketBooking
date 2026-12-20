import { Link, NavLink, useNavigate } from "react-router-dom";
import { useEffect, useRef, useState } from "react";

import { ROLES, ROLE_NAMES } from "../constrants/roles";
import authApi from "../features/auth/api/authApi";

import "./Navbar.css";


//  ====
// Helpers
//  ====

const getInitials = (name, email) => {
    const source = (name || email || "").trim();

    if (!source) {
        return "?";
    }

    const parts = source.split(/\s+/);

    if (parts.length === 1) {
        return parts[0]
            .slice(0, 2)
            .toUpperCase();
    }

    return (
        parts[0][0] +
        parts[parts.length - 1][0]
    ).toUpperCase();
};


//  ====
// Navbar
//  ====

const Navbar = () => {

    const navigate = useNavigate();

    //  
    // State
    //  

    const [menuOpen, setMenuOpen] = useState(false);
    const [loggingOut, setLoggingOut] = useState(false);

    //  
    // Refs
    //  

    const navRef = useRef(null);
    const menuButtonRef = useRef(null);


    //  
    // Authentication
    //  

    const accessToken =
        localStorage.getItem("accessToken");


    //  
    // Get logged-in user
    //  

    let user = null;

    try {

        const storedUser =
            localStorage.getItem("user");

        if (storedUser) {
            user = JSON.parse(storedUser);
        }

    } catch (error) {

        console.error(
            "Failed to parse user from localStorage:",
            error
        );

        user = null;
    }


    //  
    // User role
    //  

    const role = user?.role;


    //  
    // Authentication status
    //  

    const isAuthenticated =
        Boolean(accessToken && user);



    // Role checks


    const isSuperAdmin =
        role === ROLES.SUPER_ADMIN;

    const isTheatreManager =
        role === ROLES.THEATRE_MANAGER;

    const isEventManager =
        role === ROLES.EVENT_MANAGER;

    const isUser =
        role === ROLES.USER;



    // Close mobile menu


    const closeMenu = () => {
        setMenuOpen(false);
    };



    // Toggle mobile menu


    const toggleMenu = () => {
        setMenuOpen((open) => !open);
    };



    // Close menu on outside click / Escape


    useEffect(() => {

        if (!menuOpen) {
            return;
        }


        const handleClickOutside = (event) => {

            const clickedInsideNav =
                navRef.current?.contains(event.target);

            const clickedMenuButton =
                menuButtonRef.current?.contains(event.target);


            if (
                !clickedInsideNav &&
                !clickedMenuButton
            ) {
                closeMenu();
            }
        };


        const handleKeyDown = (event) => {

            if (event.key === "Escape") {

                closeMenu();

                menuButtonRef.current?.focus();
            }
        };


        document.addEventListener(
            "mousedown",
            handleClickOutside
        );

        document.addEventListener(
            "keydown",
            handleKeyDown
        );


        return () => {

            document.removeEventListener(
                "mousedown",
                handleClickOutside
            );

            document.removeEventListener(
                "keydown",
                handleKeyDown
            );
        };

    }, [menuOpen]);



    // Lock background scroll when mobile menu is open
 

    useEffect(() => {

        document.body.style.overflow =
            menuOpen ? "hidden" : "";


        return () => {
            document.body.style.overflow = "";
        };

    }, [menuOpen]);



    // Logout
 

    const handleLogout = async () => {

        // Prevent duplicate logout requests
        if (loggingOut) {
            return;
        }


        setLoggingOut(true);


        try {

            await authApi.logout();



        } catch (error) {

            console.error(
                "Logout API failed:",
                error
            );

        } finally {

            // Remove authentication data
            localStorage.removeItem(
                "accessToken"
            );

            localStorage.removeItem(
                "user"
            );


            // Close mobile menu
            closeMenu();


            // Redirect to login
            navigate("/login", {
                replace: true,
            });


            setLoggingOut(false);
        }
    };


    //  
    // Render
    //  

    return (

        <header className="navbar">

            <div className="navbar-container">


                {/*  
                    LOGO
                  */}

                <Link
                    to="/"
                    className="navbar-logo"
                    onClick={closeMenu}
                >

                    <span
                        className="navbar-logo-mark"
                        aria-hidden="true"
                    >

                        <svg
                            viewBox="0 0 20 20"
                            width="20"
                            height="20"
                        >

                            <rect
                                x="1"
                                y="1"
                                width="18"
                                height="18"
                                rx="5"
                                fill="currentColor"
                            />

                            <circle
                                cx="10"
                                cy="10"
                                r="3.5"
                                fill="#ffffff"
                                fillOpacity="0.95"
                            />

                        </svg>

                    </span>


                    <span className="navbar-logo-text">
                        Book<span>ora</span>
                    </span>

                </Link>


                {/*  
                    MOBILE MENU BUTTON
                  */}

                <button
                    ref={menuButtonRef}
                    type="button"
                    className={`navbar-menu-button ${
                        menuOpen ? "is-open" : ""
                    }`}
                    onClick={toggleMenu}
                    aria-label={
                        menuOpen
                            ? "Close navigation menu"
                            : "Open navigation menu"
                    }
                    aria-expanded={menuOpen}
                    aria-controls="primary-navigation"
                >

                    <span className="navbar-menu-icon">

                        <span></span>
                        <span></span>
                        <span></span>

                    </span>

                </button>


                {/*  
                    NAVIGATION
                  */}

                <nav
                    id="primary-navigation"
                    ref={navRef}
                    className={`navbar-navigation ${
                        menuOpen ? "open" : ""
                    }`}
                >


                    {/*  
                        PUBLIC NAVIGATION
                      */}

                    <div className="nav-section">

                        <NavLink
                            to="/"
                            className="nav-link"
                            onClick={closeMenu}
                        >
                            Home
                        </NavLink>


                        <NavLink
                            to="/movies"
                            className="nav-link"
                            onClick={closeMenu}
                        >
                            Movies
                        </NavLink>


                        <NavLink
                            to="/events"
                            className="nav-link"
                            onClick={closeMenu}
                        >
                            Events
                        </NavLink>


                        <NavLink
                            to="/theatres"
                            className="nav-link"
                            onClick={closeMenu}
                        >
                            Theatres
                        </NavLink>

                    </div>


                    {/*  
                        USER
                      */}

                    {isAuthenticated && isUser && (

                        <div className="nav-section role-section">

                            <NavLink
                                to="/bookings"
                                className="nav-link"
                                onClick={closeMenu}
                            >
                                My Bookings
                            </NavLink>


                            <NavLink
                                to="/profile"
                                className="nav-link"
                                onClick={closeMenu}
                            >
                                Profile
                            </NavLink>

                        </div>

                    )}


                    {/*  
                        SUPER ADMIN
                      */}

                    {isAuthenticated && isSuperAdmin && (

                        <div className="nav-section role-section">

                            <NavLink
                                to="/admin"
                                className="nav-link admin-link"
                                onClick={closeMenu}
                            >
                                Admin
                            </NavLink>


                            <NavLink
                                to="/admin/users"
                                className="nav-link"
                                onClick={closeMenu}
                            >
                                Users
                            </NavLink>


                            <NavLink
                                to="/admin/theatres"
                                className="nav-link"
                                onClick={closeMenu}
                            >
                                Theatres
                            </NavLink>


                            <NavLink
                                to="/admin/managers"
                                className="nav-link"
                                onClick={closeMenu}
                            >
                                Managers
                            </NavLink>


                            <NavLink
                                to="/admin/profile"
                                className="nav-link"
                                onClick={closeMenu}
                            >
                                Profile
                            </NavLink>

                        </div>

                    )}


                    {/*  
                        THEATRE MANAGER
                      */}

                    {isAuthenticated && isTheatreManager && (

                        <div className="nav-section role-section">

                            <NavLink
                                to="/manager"
                                className="nav-link manager-link"
                                onClick={closeMenu}
                            >
                                Manager
                            </NavLink>


                            <NavLink
                                to="/manager/theatres"
                                className="nav-link"
                                onClick={closeMenu}
                            >
                                Theatres
                            </NavLink>


                            <NavLink
                                to="/manager/screens"
                                className="nav-link"
                                onClick={closeMenu}
                            >
                                Screens
                            </NavLink>


                            <NavLink
                                to="/manager/shows"
                                className="nav-link"
                                onClick={closeMenu}
                            >
                                Shows
                            </NavLink>

                        </div>

                    )}


                    {/*  
                        EVENT MANAGER
                      */}

                    {isAuthenticated && isEventManager && (

                        <div className="nav-section role-section">

                            <NavLink
                                to="/event-manager"
                                className="nav-link event-manager-link"
                                onClick={closeMenu}
                            >
                                Event Manager
                            </NavLink>


                            <NavLink
                                to="/event-manager/events"
                                className="nav-link"
                                onClick={closeMenu}
                            >
                                Events
                            </NavLink>


                            <NavLink
                                to="/event-manager/bookings"
                                className="nav-link"
                                onClick={closeMenu}
                            >
                                Bookings
                            </NavLink>

                        </div>

                    )}


                    {/*  
                        AUTH SECTION
                      */}

                    <div className="nav-auth">

                        {!isAuthenticated ? (

                            <>

                                {/* Login */}

                                <Link
                                    to="/login"
                                    className="login-button"
                                    onClick={closeMenu}
                                >
                                    Login
                                </Link>


                                {/* Register */}

                                <Link
                                    to="/register"
                                    className="register-button"
                                    onClick={closeMenu}
                                >
                                    Register
                                </Link>

                            </>

                        ) : (

                            <div className="user-menu">


                                {/*  
                                    Avatar
                                  */}

                                <div
                                    className="user-avatar"
                                    aria-hidden="true"
                                >

                                    {getInitials(
                                        user?.name,
                                        user?.email
                                    )}

                                </div>


                                {/*  
                                    User Information
                                  */}

                                <div className="user-info">

                                    <span className="user-name">

                                        {user?.name ||
                                            user?.email ||
                                            "User"}

                                    </span>


                                    <span className="user-role">

                                        {ROLE_NAMES[role] ||
                                            "USER"}

                                    </span>

                                </div>


                                {/*  
                                    Logout
                                  */}

                                <button
                                    type="button"
                                    className="logout-button"
                                    onClick={handleLogout}
                                    disabled={loggingOut}
                                >

                                    {loggingOut
                                        ? "Logging out..."
                                        : "Logout"}

                                </button>

                            </div>

                        )}

                    </div>

                </nav>

            </div>

        </header>
    );
};


export default Navbar;