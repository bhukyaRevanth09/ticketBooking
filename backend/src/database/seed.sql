-- INSERT INTO  `roles` (`name`, `description`)
-- VALUES
--     ('super_admin', 'Has full access to the entire ticket management system'),

--     ('theatre_manager', 'Manages an assigned theatre, screens, shows and theatre operations'),

--     ('event_manager', 'Manages events and event-related operations'),

--     ('user', 'Customer who can browse movies/events and book tickets');

INSERT INTO `permissions`
    (`name`, `resource`, `action`, `description`)
VALUES
    -- Theatre
    ('theatre:create', 'theatre', 'create', 'Create a theatre'),
    ('theatre:read',   'theatre', 'read',   'View theatre'),
    ('theatre:update', 'theatre', 'update', 'Update theatre'),
    ('theatre:delete', 'theatre', 'delete', 'Delete theatre'),

    -- Movie
    ('movie:create', 'movie', 'create', 'Create a movie'),
    ('movie:read',   'movie', 'read',   'View movies'),
    ('movie:update', 'movie', 'update', 'Update movie'),
    ('movie:delete', 'movie', 'delete', 'Delete movie'),

    -- Screen
    ('screen:create', 'screen', 'create', 'Create a screen'),
    ('screen:read',   'screen', 'read',   'View screens'),
    ('screen:update', 'screen', 'update', 'Update screen'),
    ('screen:delete', 'screen', 'delete', 'Delete screen'),

    -- Show
    ('show:create', 'show', 'create', 'Create a show'),
    ('show:read',   'show', 'read',   'View shows'),
    ('show:update', 'show', 'update', 'Update a show'),
    ('show:delete', 'show', 'delete', 'Delete a show'),

    -- Event
    ('event:create', 'event', 'create', 'Create an event'),
    ('event:read',   'event', 'read',   'View events'),
    ('event:update', 'event', 'update', 'Update an event'),
    ('event:delete', 'event', 'delete', 'Delete an event'),

    -- Booking
    ('booking:create', 'booking', 'create', 'Create a booking'),
    ('booking:read',   'booking', 'read',   'View bookings'),
    ('booking:update', 'booking', 'update', 'Update a booking'),
    ('booking:cancel', 'booking', 'cancel', 'Cancel a booking'),

    -- User
    ('user:create', 'user', 'create', 'Create a user'),
    ('user:read',   'user', 'read',   'View users'),
    ('user:update', 'user', 'update', 'Update a user'),
    ('user:delete', 'user', 'delete', 'Delete a user'),

    -- Reports
    ('report:read',   'report', 'read',   'View reports'),
    ('report:export', 'report', 'export', 'Export reports'),

    -- Manager
    ('manager:create', 'manager', 'create', 'Create a theatre manager'),
    ('manager:read',   'manager', 'read',   'View theatre managers'),
    ('manager:update', 'manager', 'update', 'Update a theatre manager'),
    ('manager:delete', 'manager', 'delete', 'Delete a theatre manager')

ON DUPLICATE KEY UPDATE
    `description` = VALUES(`description`);

INSERT INTO `role_permissions` (`role_id`, `permission_id`)

-- Super Admin
SELECT r.id, p.id
FROM `roles` r
CROSS JOIN `permissions` p
WHERE r.name = 'super_admin'

ON DUPLICATE KEY UPDATE
    role_id = role_id; 


-- theater manager
INSERT INTO `role_permissions` (`role_id`, `permission_id`)
SELECT r.id, p.id
FROM `roles` r
JOIN `permissions` p
WHERE r.name = 'theatre_manager'
AND p.name IN (
    'theatre:read',
    'theatre:update',

    'movie:read',

    'screen:create',
    'screen:read',
    'screen:update',
    'screen:delete',

    'show:create',
    'show:read',
    'show:update',
    'show:delete'
)
ON DUPLICATE KEY UPDATE
    role_id = role_id;


INSERT INTO `role_permissions` (`role_id`, `permission_id`)
SELECT r.id, p.id
FROM `roles` r
JOIN `permissions` p
WHERE r.name = 'event_manager'
AND p.name IN (
    'event:create',
    'event:read',
    'event:update',
    'event:delete'
)
ON DUPLICATE KEY UPDATE
    role_id = role_id;

INSERT INTO `role_permissions` (`role_id`, `permission_id`)
SELECT r.id, p.id
FROM `roles` r
JOIN `permissions` p
WHERE r.name = 'user'
AND p.name IN (
    'theatre:read',
    'movie:read',
    'show:read',
    'event:read',

    'booking:create',
    'booking:read',
    'booking:cancel'
)
ON DUPLICATE KEY UPDATE
    role_id = role_id;
