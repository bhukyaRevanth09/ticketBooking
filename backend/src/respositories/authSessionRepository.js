import pool from "../config/db.js";


const authsessions ={


//  Create a refresh-token session
 async createAuthSession ({
    userId,
    familyId,
    token_hash,
    jti,
    expiresAt,
    ipAddress = null,
    userAgent = null
})  {



    const query = `
        INSERT INTO auth_sessions (
            user_id,
            family_id,
            token_hash,
            jti,
            expires_at,
            ip_address,
            user_agent
        )
        VALUES (?, ?, ?, ?, ?, ?, ?)
    `;

    const [result] = await pool.execute(query, [
        userId,
        familyId,
        token_hash,
        jti,
        expiresAt,
        ipAddress,
        userAgent
    ]);

    return result.insertId;
},

// Find refresh-token session by JTI

 async  findAuthSessionByJti (jti)  {

    const query = `
        SELECT
            \`id\`,
            \`user_id\`,
            \`family_id\`,
            \`token_hash\`,
            \`jti\`,
            \`expires_at\`,
            \`revoked_at\`,
            \`created_at\`,
            \`ip_address\`,
            \`user_agent\`
        FROM \`auth_sessions\`
        WHERE \`jti\` = ?
        LIMIT 1
    `;

    const [rows] = await pool.execute(query, [jti]);

    return rows[0] || null;
},


// Revoke one refresh-token session

 async revokeAuthSession (jti)  {


    const query = `
        UPDATE \`auth_sessions\`
        SET \`revoked_at\` = CURRENT_TIMESTAMP
        WHERE \`jti\` = ?
          AND \`revoked_at\` IS NULL
    `;

    const [result] = await pool.execute(query, [jti]);

    return result.affectedRows > 0;
},


// Revoke all refresh-token sessions of a user

 async revokeAllAuthSessionsByUserId (userId) {

    const query = `
        UPDATE \`auth_sessions\`
        SET \`revoked_at\` = CURRENT_TIMESTAMP
        WHERE \`user_id\` = ?
          AND \`revoked_at\` IS NULL
    `;

    const [result] = await pool.execute(query, [userId]);

    return result.affectedRows;
},


// Revoke entire refresh-token family

 async revokeAuthSessionFamily  (familyId)  {

    const query = `
        UPDATE \`auth_sessions\`
        SET \`revoked_at\` = CURRENT_TIMESTAMP
        WHERE \`family_id\` = ?
          AND \`revoked_at\` IS NULL
    `;

    const [result] = await pool.execute(query, [familyId]);

    return result.affectedRows;
},

// Delete expired sessions

  async deleteExpiredAuthSessions  () {

    const query = `
        DELETE FROM \`auth_sessions\`
        WHERE \`expires_at\` < CURRENT_TIMESTAMP
    `;

    const [result] = await pool.execute(query);

    return result.affectedRows;
}
}

export default authsessions