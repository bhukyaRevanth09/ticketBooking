import pool from "../config/db.js";
import AppError from "../errors/AppError.js";

 const userAuthRepository={

    // find user by email
 async findUserByEmail (email) {
    
    try {
        const [rows] = await pool.execute(
            "SELECT * FROM users WHERE email = ? LIMIT 1",
            [email]
        );
        
        return rows[0] || null;
    } catch (error) {

        throw new AppError(
            "Error occurred while fetching user by email",
            500,
            "INTERNAL_SERVER_ERROR"
        );
    }
},



// create user 
 async createUser (data) {

    const {
        roleId,
        name,
        email,
        hashedPassword
    } = data;

    try {
        const [result] = await pool.execute(
            `INSERT INTO users
                (role_id, name, email, password_hash, email_verified)
             VALUES (?, ?, ?, ?, ?)`,
            [
                roleId,
                name,
                email,
                hashedPassword,
                1
            ]
        );

        return result.insertId;

    } catch (error) {
        console.error("createUser error ::", error);

        if (error.code === "ER_DUP_ENTRY") {
            throw new AppError(
                "Email already exists",
                409,
                "EMAIL_ALREADY_EXISTS"
            );
        }

        throw new AppError(
            "Error occurred while creating user",
            500,
            "INTERNAL_SERVER_ERROR"
        );
    }
},

// Find signup challenge by ID
async findSignupChallengeById(data) {
    const {challengeToken} = data

    const [rows] = await pool.execute(
        `SELECT *
         FROM signup_challenges
         WHERE id = ?
         LIMIT 1`,
        [challengeToken]
    );

    return rows[0] || null;
},

// temparory store user data
 async createSignupChallenge (data) {
    try {
        const {
            jti,
            username,
            email,
            passwordHash,
            otpHash
        } = data;

        const expiresAt = new Date(
            Date.now() + 10 * 60 * 1000
        );

        await pool.execute(
            `INSERT INTO signup_challenges
            (id, username, email, password_hash, otp_hash, expires_at)
            VALUES (?, ?, ?, ?, ?, ?)`,
            [
                jti,
                username,
                email,
                passwordHash,
                otpHash,
                expiresAt
            ]
        );

        return jti;

    } catch (error) {
        console.error("createSignupChallenge:", error);

        throw new AppError(
            "Error occurred while creating signup challenge",
            500,
            "SIGNUP_CHALLENGE_CREATION_FAILED"
        );
    }
},

// update temparory store user data
 async updateSignupChallengeOtp (data)  {
   const { otpHash,expiresAt,challengeId} = data
    
    try {
        const [result] = await pool.execute(
            `UPDATE signup_challenges
             SET otp_hash = ?,
                 expires_at = ?,
                 attempts = 0,
                 verified_at = NULL
             WHERE id = ?`,
            [
                otpHash,
                expiresAt,
                challengeId
            ]
        );

        if (result.affectedRows === 0) {
            throw new AppError(
                "Signup challenge not found",
                404,
                "SIGNUP_CHALLENGE_NOT_FOUND"
            );
        }

        return true;

    } catch (error) {
        console.error("updateSignupChallengeOtp:", error);

        if (error instanceof AppError) {
            throw error;
        }

        throw new AppError(
            "Error occurred while updating signup OTP",
            500,
            "SIGNUP_OTP_UPDATE_FAILED"
        );
    }
},

// Roles_permission get
async findRolesPermissions(role_id) {

   const [result] = await pool.execute(`SELECT * FROM role_permissions where role_id = ? `,[role_id])
     return result
},

// findeing user Role number
 async finduserRole (data){
 
    const [result] = await pool.execute(
        `SELECT id From roles
        where name = ?`,
        [data]
    )

    return result[0].id
},

// delete signup challenge
 async  deleteSignupChallengesById ({challengeToken}) {
    try {
        const [result] = await pool.execute(
            "DELETE FROM signup_challenges WHERE id = ?",
            [challengeToken]
        );

        return result.affectedRows;
    } catch (error) {
        throw new AppError(
            "Error occurred while deleting user",
            500,
            "INTERNAL_SERVER_ERROR"
        );
    }
},

// store hashed refreh Token
 async storeAuthSession ({
    userId,
    familyId,
    jti,
    tokenHash,
    expiresAt,
    ipAddress,
    userAgent
}) {

    const [result] = await pool.execute(
        `
        INSERT INTO auth_sessions (
            user_id,
            family_id,
            jti,
            token_hash,
            expires_at,
            ip_address,
            user_agent
        )
        VALUES (?, ?, ?, ?, ?, ?, ?)
        `,
        [
            userId,
            familyId,
            jti,
            tokenHash,
            expiresAt,
            ipAddress || null,
            userAgent || null
        ]
    );

    return {
        id: result.insertId,
        userId,
        familyId,
        jti,
        expiresAt
    };
},

// updatind Last Login
async updateLastLoginAt(userId) {
    const query = `
        UPDATE users
        SET last_login_at = NOW()
        WHERE id = ?
    `;

    const [result] = await pool.execute(query, [userId]);

    return result.affectedRows;
},

// suspend users
async suspendUser(data) {
     const id = data



    const row = await this.findUserById(id)
    

    const query = `
        UPDATE users
        SET status = ?
        WHERE id = ?
    `;

    const [result] = await pool.execute(query, [
        "suspended",
        id
    ]);

   

    return result.affectedRows;
},

// active users
async activateUser(data) {
 const id  = data
    const query = `
        UPDATE users
        SET status = ?
        WHERE id = ?
    `;

    const [result] = await pool.execute(query, [
        "active",
        id
    ]);



    return result.affectedRows;
},

 // Find one user
async findUserById(userId) {

    const [rows] = await pool.execute(
        `
        SELECT
            u.id,
            u.role_id,
            u.name,
            u.email,
            u.status,
            u.email_verified,
            u.last_login_at,
            u.created_at,
            u.updated_at,
            r.name AS role
        FROM users u
        LEFT JOIN roles r
            ON u.role_id = r.id
        WHERE u.id = ?
        LIMIT 1
        `,
        [userId]
    );

    return rows[0] || null;
},

// Find all users
async findAllUsers({ limit, offset }) {

    const [users] = await pool.execute(
        `
        SELECT
            u.id,
            u.name,
            u.email,
            u.status,
            u.email_verified,
            u.created_at,
            r.name AS role
        FROM users u
        LEFT JOIN roles r
            ON u.role_id = r.id
        WHERE r.name != ?
        ORDER BY u.created_at DESC
        LIMIT ? OFFSET ?
        `,
        ["SUPER_ADMIN", limit, offset]
    );

    const [countRows] = await pool.execute(
        `
        SELECT COUNT(*) AS total
        FROM users u
        LEFT JOIN roles r
            ON u.role_id = r.id
        WHERE r.name != ?
        `,
        ["SUPER_ADMIN"]
    );

    return {
        users,
        total: countRows[0].total
    };
},

// update user name 
async updateUser({ userId, name }) {


    const [result] = await pool.execute(
        `UPDATE users
         SET name = ?,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [name, userId]
    );

    if (result.affectedRows === 0) {

        return null;
    }

    const user = await  this.findUserById(userId)


    return user || null;
},

//  find threatre manager assigned to theatre id
async findTheatreIdByManagerId (managerId)  {
   
    const [rows] = await pool.execute(
        `
        SELECT theatre_id
        FROM theatre_managers
        WHERE user_id = ?
        LIMIT 1
        `,
        [managerId]
    );


    return rows[0]?.theatre_id || null;
}


}

export default userAuthRepository