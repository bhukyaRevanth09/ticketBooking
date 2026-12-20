
use ticket_booking;

-- payment
CREATE TABLE IF NOT EXISTS payments (
    id                   BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    booking_id           BIGINT UNSIGNED NOT NULL,
    razorpay_order_id    VARCHAR(64)     NOT NULL,
    razorpay_payment_id  VARCHAR(64)     NULL,
    razorpay_signature   VARCHAR(255)    NULL,
    amount               DECIMAL(10,2)   NOT NULL,
    currency             CHAR(3)         NOT NULL DEFAULT 'INR',
    status               ENUM('created','authorized','captured','failed','refunded') NOT NULL DEFAULT 'created',
    method               VARCHAR(30)     NULL,
    failure_reason       VARCHAR(255)    NULL,
    paid_at              DATETIME        NULL,
    refunded_at          DATETIME        NULL,
    created_at           TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at           TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    UNIQUE KEY uq_payments_order   (razorpay_order_id),
    UNIQUE KEY uq_payments_payment (razorpay_payment_id),
    KEY idx_payments_booking (booking_id, status),

    CONSTRAINT fk_payments_booking FOREIGN KEY (booking_id) REFERENCES bookings (id)
);


-- 1) bookings
CREATE TABLE IF NOT EXISTS bookings (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT UNSIGNED NOT NULL,
    show_id BIGINT UNSIGNED NOT NULL,
    status ENUM('pending','confirmed','cancelled','expired') NOT NULL DEFAULT 'pending',
    total_amount DECIMAL(10,2) NOT NULL,
    expires_at DATETIME NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT fk_bookings_user FOREIGN KEY (user_id) REFERENCES users(id),
    CONSTRAINT fk_bookings_show FOREIGN KEY (show_id) REFERENCES shows(id),

    UNIQUE KEY uq_bookings_id_show (id, show_id),
    INDEX idx_bookings_show_status (show_id, status),

    CONSTRAINT chk_bookings_total CHECK (total_amount >= 0)
);

-- 2) booking_seats
CREATE TABLE IF NOT EXISTS booking_seats (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    booking_id BIGINT UNSIGNED NOT NULL,
    show_id BIGINT UNSIGNED NOT NULL,
    seat_id BIGINT UNSIGNED NOT NULL,
    price DECIMAL(10,2) NOT NULL,
    seat_status ENUM('held','booked','released') NOT NULL DEFAULT 'held',

    active_seat_id BIGINT UNSIGNED
        GENERATED ALWAYS AS (
            CASE
                WHEN seat_status IN ('held','booked')
                THEN seat_id
                ELSE NULL
            END
        ) STORED,

    released_at DATETIME NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_bs_booking_show
        FOREIGN KEY (booking_id, show_id)
        REFERENCES bookings(id, show_id)
        ON DELETE CASCADE,

    CONSTRAINT fk_bs_seat
        FOREIGN KEY (seat_id) REFERENCES seats(id),

    UNIQUE KEY uq_show_active_seat (show_id, active_seat_id),
    INDEX idx_bs_show_status (show_id, seat_status),

    CONSTRAINT chk_bs_price CHECK (price >= 0)
);

CREATE TABLE IF NOT EXISTS `roles` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(50) NOT NULL,
    `description` VARCHAR(255) NULL,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uk_roles_name` (`name`)
);

CREATE TABLE show_category_prices (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  show_id     BIGINT UNSIGNED NOT NULL,
  seat_type   ENUM('regular','premium','recliner') NOT NULL,
  price       DECIMAL(10,2) NOT NULL,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_show_seat_type (show_id, seat_type),
  CONSTRAINT fk_scp_show FOREIGN KEY (show_id) REFERENCES shows(id) ON DELETE CASCADE,
  CONSTRAINT chk_scp_price CHECK (price > 0)
) ENGINE=InnoDB;
 
CREATE TABLE IF NOT EXISTS `permissions` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(100) NOT NULL,
    `resource` VARCHAR(50) NOT NULL,
    `action` VARCHAR(50) NOT NULL,
    `description` VARCHAR(255) NULL,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (`id`),
    UNIQUE KEY `uk_permissions_name` (`name`),
    UNIQUE KEY `uk_permissions_resource_action` (`resource`, `action`)
);


CREATE TABLE IF NOT EXISTS `role_permissions` (
    `role_id` BIGINT UNSIGNED NOT NULL,
    `permission_id` BIGINT UNSIGNED NOT NULL,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (`role_id`, `permission_id`),

    CONSTRAINT `fk_role_permissions_role`
        FOREIGN KEY (`role_id`)
        REFERENCES `roles` (`id`)
        ON DELETE CASCADE,

    CONSTRAINT `fk_role_permissions_permission`
        FOREIGN KEY (`permission_id`)
        REFERENCES `permissions` (`id`)
        ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS `users` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,

    `role_id` BIGINT UNSIGNED NOT NULL,

    `name` VARCHAR(100) NOT NULL,
    `email` VARCHAR(255) NOT NULL,
    `password_hash` VARCHAR(255) NOT NULL,

   `status` ENUM('active', 'inactive', 'suspended')
       NOT NULL DEFAULT 'active',

    `email_verified` TINYINT(1) NOT NULL DEFAULT 0,

    `last_login_at` DATETIME NULL,

    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    PRIMARY KEY (`id`),

    UNIQUE KEY `uk_users_email` (`email`),
    KEY `idx_users_role_id` (`role_id`),

    CONSTRAINT `fk_users_role`
        FOREIGN KEY (`role_id`)
        REFERENCES `roles` (`id`)
        ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS `theatre_managers` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `user_id` BIGINT UNSIGNED NOT NULL,
    `theatre_id` BIGINT UNSIGNED NOT NULL,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (`id`),

    -- Changed from UNIQUE KEY to KEY/INDEX to allow 1 manager -> multiple theatres
    KEY `idx_tm_user` (`user_id`),
    KEY `idx_tm_theatre` (`theatre_id`),

    CONSTRAINT `fk_tm_user`
        FOREIGN KEY (`user_id`)
        REFERENCES `users` (`id`)
        ON DELETE CASCADE,

    CONSTRAINT `fk_tm_theatre`
        FOREIGN KEY (`theatre_id`)
        REFERENCES `theatres` (`id`)
        ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS `signup_challenges` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,

    `username` VARCHAR(100) NOT NULL,
    `email` VARCHAR(255) NOT NULL,
    `password_hash` VARCHAR(255) NOT NULL,

    `otp_hash` VARCHAR(255) NOT NULL,
    `expires_at` DATETIME NOT NULL,
    `attempts` INT NOT NULL DEFAULT 0,

    `verified_at` DATETIME NULL,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (`id`),

    INDEX `idx_signup_challenges_email` (`email`),
    INDEX `idx_signup_challenges_expires_at` (`expires_at`)
);

CREATE TABLE IF NOT EXISTS `auth_sessions` (
    `id` BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,

    `user_id` BIGINT UNSIGNED NOT NULL,

    `family_id` CHAR(36) NOT NULL,

    `jti` CHAR(36) NOT NULL,

    `token_hash` VARCHAR(255) NOT NULL,

    `expires_at` DATETIME NOT NULL,

    `revoked_at` DATETIME NULL,

    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    `ip_address` VARCHAR(45) NULL,

    `user_agent` TEXT NULL,

    CONSTRAINT `fk_auth_sessions_user`
        FOREIGN KEY (`user_id`)
        REFERENCES `users`(`id`)
        ON DELETE CASCADE,

    CONSTRAINT `uk_auth_sessions_jti`
        UNIQUE (`jti`),

    INDEX `idx_auth_sessions_user_id` (`user_id`),

    INDEX `idx_auth_sessions_family_id` (`family_id`),

    INDEX `idx_auth_sessions_expires_at` (`expires_at`)
);

CREATE TABLE IF NOT EXISTS theatres (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,

    name VARCHAR(150) NOT NULL,
    phone VARCHAR(20) NULL,

    address VARCHAR(255) NOT NULL,
    city VARCHAR(100) NOT NULL,
    state VARCHAR(100) NOT NULL,
    pincode VARCHAR(10) NOT NULL,

    latitude DECIMAL(10, 8) NOT NULL,
    longitude DECIMAL(11, 8) NOT NULL,

    status ENUM('active', 'inactive') NOT NULL DEFAULT 'active',

    created_by BIGINT UNSIGNED NOT NULL,
    updated_by BIGINT UNSIGNED NULL,

    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    deleted_at TIMESTAMP NULL DEFAULT NULL,

    CONSTRAINT fk_theatres_created_by
        FOREIGN KEY (created_by)
        REFERENCES users(id),

    CONSTRAINT fk_theatres_updated_by
        FOREIGN KEY (updated_by)
        REFERENCES users(id),

    UNIQUE KEY uq_theatre_location (name, address, pincode),

    INDEX idx_city_status (city, status),
    INDEX idx_pincode (pincode),
    INDEX idx_latitude_longitude (latitude, longitude)

) ENGINE=InnoDB
DEFAULT CHARSET=utf8mb4
COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS manager_invitations (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    theatre_id BIGINT UNSIGNED NOT NULL,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL,
    token_hash VARCHAR(255) NOT NULL UNIQUE,
    expires_at DATETIME NOT NULL,
    created_by BIGINT UNSIGNED NOT NULL,
    status ENUM('pending', 'accepted', 'expired', 'revoked') NOT NULL DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT fk_manager_invitations_theatre 
        FOREIGN KEY (theatre_id) REFERENCES theatres(id) ON DELETE CASCADE,
    CONSTRAINT fk_manager_invitations_creator 
        FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE,

    INDEX idx_email (email),
    INDEX idx_theatre_id (theatre_id)
);

CREATE TABLE IF NOT EXISTS seats (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,

    screen_id BIGINT UNSIGNED NOT NULL,

    seat_row VARCHAR(10) NOT NULL,

    seat_number SMALLINT UNSIGNED NOT NULL,

    seat_label VARCHAR(20) NOT NULL,

    seat_type ENUM(
        'regular',
        'premium',
        'recliner'
    ) NOT NULL DEFAULT 'regular',

    status ENUM(
        'active',
        'inactive'
    ) NOT NULL DEFAULT 'active',

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    FOREIGN KEY (screen_id)
        REFERENCES screens(id)
        ON DELETE CASCADE,

    UNIQUE KEY unique_screen_seat (
        screen_id,
        seat_row,
        seat_number
    ),

    INDEX idx_seats_screen_id (screen_id),

    INDEX idx_seats_status (status)
);

CREATE TABLE movies (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,

    title VARCHAR(255) NOT NULL,

    description TEXT NULL,

    duration INT NULL,

    language VARCHAR(100) NOT NULL,

    genre VARCHAR(100) NULL,

    release_date DATE NULL,

    certificate VARCHAR(20) NULL,

    poster_url VARCHAR(500) NULL,

    banner_url VARCHAR(500) NULL,

    trailer_url VARCHAR(500) NULL,

    status ENUM(
        'upcoming',
        'released',
        'inactive'
    ) DEFAULT 'upcoming',

    created_by BIGINT UNSIGNED NULL,

    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT fk_movies_created_by
        FOREIGN KEY (created_by)
        REFERENCES users(id)
);

CREATE TABLE  IF NOT EXISTS shows (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,

    movie_id BIGINT UNSIGNED NOT NULL,

    theatre_id BIGINT UNSIGNED NOT NULL,

    screen_id BIGINT UNSIGNED NOT NULL,

    start_time DATETIME NOT NULL,

    end_time DATETIME NOT NULL,

    status ENUM(
        'scheduled',
        'running',
        'completed',
        'cancelled'
    ) NOT NULL DEFAULT 'scheduled',

    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT fk_shows_movie
        FOREIGN KEY (movie_id)
        REFERENCES movies(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    CONSTRAINT fk_shows_theatre
        FOREIGN KEY (theatre_id)
        REFERENCES theatres(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    CONSTRAINT fk_shows_screen
        FOREIGN KEY (screen_id)
        REFERENCES screens(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    INDEX idx_shows_movie (movie_id),
    INDEX idx_shows_theatre (theatre_id),
    INDEX idx_shows_screen (screen_id),
    INDEX idx_shows_start_time (start_time),
    INDEX idx_shows_status (status)
);