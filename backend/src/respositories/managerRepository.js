
import pool from "../config/db.js";

const managerRepository = {
    
    // Find pending invitation 
 async findPendingManagerInvitation  ( email, theatreId )  {
     const [rows] = await pool.execute(
         ` SELECT
          id,
           email, 
           theatre_id,
            expires_at,
             accepted_at FROM manager_invitations WHERE email = ? AND
              theatre_id = ? AND accepted_at IS NULL AND expires_at > NOW() LIMIT 1 `,
               [email, theatreId] ); return rows[0] || null; 
            
    },
                      
 // Create invitation 
async createManagerInvitation(data) {
    const { theatreId, name, email, tokenHash, expiresAt, createdBy } = data

    const query = `
        INSERT INTO manager_invitations (
            theatre_id,
            name,
            email,
            token_hash,
            expires_at,
            created_by
        ) VALUES (?, ?, ?, ?, ?, ?)
    `;

    const values = [
        theatreId,
        name,
        email,
        tokenHash,
        expiresAt,
        createdBy
    ];

    const [result] = await pool.execute(query, values);

    return { id: result.insertId };
   },

 async AcceptManagerInvitation(data) {

        const {
            name,
            email,
            hashedPassword,
            roleId,
            status
        } = data;


        const sql = `
            INSERT INTO users (
                role_id,
                name,
                email,
                password_hash,
                status
            )
            VALUES (?, ?, ?, ?, ?)
        `;


        const values = [
            roleId,
            name,
            email,
            hashedPassword,
            status
        ];


        const [result] =
            await pool.execute(sql, values);


        return {
            id: result.insertId,
            name,
            email,
            roleId,
            status
        };
    },


//  find invitationby token
async findInvitationByTokenHash(tokenHash) {

    const [rows] = await pool.execute(
        `
        SELECT
            id,
            theatre_id,
            name,
            email,
            token_hash,
            expires_at,
            created_by,
            status,
            created_at,
            updated_at
        FROM manager_invitations
        WHERE token_hash = ?
        LIMIT 1
        `,
        [tokenHash]
    );

    return rows[0] || null;
},

 //  mark as read
async markInvitationAccepted(invitationId) {

    const [result] = await pool.execute(
        `
        UPDATE manager_invitations
        SET
            status = 'accepted',
            updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
          AND status = 'pending'
        `,
        [invitationId]
    );

    return result.affectedRows;
},

// mark as expire 
async markInvitationExpired(invitationId) {

    const [result] = await pool.execute(
        `
        UPDATE manager_invitations
        SET
            status = 'expired',
            updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
          AND status = 'pending'
        `,
        [invitationId]
    );

    return result.affectedRows;
},

// all manager
async getAllManagers() {
    const [rows] = await pool.execute(`
        SELECT
            u.id,
            u.name,
            u.email,
            u.role_id,
            u.status,
            u.created_at,
            u.updated_at,
            tm.theatre_id,
            t.name AS theatre_name

        FROM users u

        LEFT JOIN theatre_managers tm
            ON tm.user_id = u.id

        LEFT JOIN theatres t
            ON t.id = tm.theatre_id

        WHERE u.role_id = ?

        ORDER BY u.id DESC
    `, [2]);

    return rows;
},

// Find manager
async findManagerById(managerId) {

        const [rows] = await pool.execute(
            `
            SELECT
                u.id,
                u.name,
                u.email,
                u.role_id,
                u.status,
                u.created_at,
                u.updated_at,
                tm.theatre_id

            FROM users u

            LEFT JOIN theatre_managers tm
                ON tm.user_id = u.id

            WHERE u.id = ?
              AND u.role_id = 2
            LIMIT 1
            `,
            [managerId]
        );

        return rows[0] || null;
    },

// Update manager basic information
async updateManager(managerId, data) {

        const {
            name,
            email,
            status
        } = data;

        const [result] = await pool.execute(
            `
            UPDATE users
            SET
                name = ?,
                email = ?,
                status = ?
            WHERE id = ?
              AND role_id = 2
            `,
            [
                name,
                email,
                status,
                managerId
            ]
        );

        return result.affectedRows;
    },


// Update manager's theatre
async updateManagerTheatre(managerId, theatreId) {

        const [result] = await pool.execute(
            `
            UPDATE theatre_managers
            SET
                theatre_id = ?
            WHERE user_id = ?
            `,
            [
                theatreId,
                managerId
            ]
        );

        return result.affectedRows;
    },


// Deactivate manager
async deactivateManager(managerId) {

        const [result] = await pool.execute(
            `
            UPDATE users
            SET
                status = 'inactive'
            WHERE id = ?
              AND role_id = 2
            `,
            [managerId]
        );

        return result.affectedRows;
    },

 // manager activation
 async activateManager(managerId) {

 const [result] = await pool.execute(
        `
        UPDATE users
        SET
            status = 'active'
        WHERE id = ?
          AND role_id = 2
        `,
        [managerId]
    );

    return result.affectedRows;
},


// find mnager in Theatre_manager
async findManagerAssignment(userId, theatreId) {
        const [rows] = await pool.execute(
            `
            SELECT
                id,
                user_id,
                theatre_id
            FROM theatre_managers
            WHERE user_id = ?
              AND theatre_id = ?
            LIMIT 1
            `,
            [userId, theatreId]
        );

        return rows[0] || null;
    },

// theatres assigned to manager
async assignTheatre(managerId, theatreId) {
    const [rows] = await pool.execute(
        `SELECT id
         FROM theatre_managers
         WHERE user_id = ?
         LIMIT 1`,
        [managerId]
    );

    if (rows[0]) {
        await pool.execute(
            `UPDATE theatre_managers
             SET theatre_id = ?
             WHERE user_id = ?`,
            [theatreId, managerId]
        );

        return;
    }

    await pool.execute(
        `INSERT INTO theatre_managers
         (user_id, theatre_id)
         VALUES (?, ?)`,
        [managerId, theatreId]
    );
},

// async getManagerTheatre(managerId) {
//     const [rows] = await pool.execute(
//         `
//         SELECT
//             tm.theatre_id,
//             t.name AS theatre_name
//         FROM theatre_managers tm
//         JOIN theatres t
//             ON tm.theatre_id = t.id
//         WHERE tm.user_id = ?
//         LIMIT 1
//         `,
//         [managerId]
//     );

//     return rows[0] || null;
// },






}











 

export default managerRepository