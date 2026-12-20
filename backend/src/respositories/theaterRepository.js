import pool from "../config/db.js";

class theatreRepository {

//  create theatres 
  async createTheater({
    name,
    phone,
    address,
    city,
    state,
    pincode,
    latitude,
    longitude,
    createdBy
}) {

    const query = `
        INSERT INTO theatres (
            name,
            phone,
            address,
            city,
            state,
            pincode,
            latitude,
            longitude,
            status,
            created_by
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'active', ?)
    `;

    const [result] = await pool.execute(query, [
        name,
        phone,
        address,
        city,
        state,
        pincode,
        latitude,
        longitude,
        createdBy
    ]);

    return result.insertId;
}
    

// GET ALL THEATRES WITH ASSIGNED MANAGER DETAILS
async findAllTheatres() {

    const [rows] = await pool.execute(`
        SELECT
            t.id,
            t.name,
            t.phone,
            t.address,
            t.city,
            t.state,
            t.pincode,
            t.latitude,
            t.longitude,
            t.status,
            t.created_by,
            t.updated_by,
            t.created_at,
            t.updated_at,

            tm.id AS theatre_manager_id,
            tm.user_id AS manager_id,
            tm.created_at AS assigned_at,

            u.name AS manager_name,
            u.email AS manager_email

        FROM theatres t

        LEFT JOIN theatre_managers tm
            ON tm.theatre_id = t.id

        LEFT JOIN users u
            ON u.id = tm.user_id

        WHERE t.deleted_at IS NULL

        ORDER BY t.created_at DESC
    `);

    return rows;
}

 // GET THEATRE BY ID
async findTheaterwithId(theatreId) {

    const [rows] = await pool.execute(
        `
        SELECT
            t.id,
            t.name,
            t.phone,
            t.address,
            t.city,
            t.state,
            t.pincode,
            t.latitude,
            t.longitude,
            t.status,
            t.created_by,
            t.updated_by,
            t.created_at,
            t.updated_at,
            t.deleted_at,

            tm.id AS theatre_manager_id,
            tm.user_id AS manager_id,
            tm.created_at AS assigned_at,

            u.name AS manager_name,
            u.email AS manager_email

        FROM theatres t

        LEFT JOIN theatre_managers tm
            ON tm.theatre_id = t.id

        LEFT JOIN users u
            ON u.id = tm.user_id

        WHERE t.id = ?
          AND t.deleted_at IS NULL

        LIMIT 1
        `,
        [theatreId]
    );

    return rows[0] || null;
}

// UPDATE THEATRE

async updateTheatre(theatreId, data) {

    const columnMap = {
        name: "name",
        phone: "phone",
        address: "address",
        city: "city",
        state: "state",
        pincode: "pincode",
        latitude: "latitude",
        longitude: "longitude"
    };

    const fields = [];
    const values = [];

    for (const [key, column] of Object.entries(columnMap)) {
        if (data[key] !== undefined) {
            fields.push(`${column} = ?`);
            values.push(data[key]);
        }
    }

    if (data.updatedBy !== undefined) {
        fields.push("updated_by = ?");
        values.push(data.updatedBy);
    }

    fields.push("updated_at = CURRENT_TIMESTAMP");

    values.push(theatreId);

    const [result] = await pool.execute(
        `
        UPDATE theatres
        SET ${fields.join(", ")}
        WHERE id = ?
          AND deleted_at IS NULL
        `,
        values
    );

    return result;
}


// UPDATE THEATRE STATUS
async updateTheatreStatus(theatreId, status) {

        const [result] = await pool.execute(
            `
            UPDATE theatres
            SET
                status = ?,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
            `,
            [
                status,
                theatreId
            ]
        );

        return result.affectedRows;
    }


    async findTheatreByManagerId  (managerId) {
    const [rows] = await pool.execute(
        `
        SELECT
            t.id,
            t.name,
            t.phone,
            t.address,
            t.city,
            t.state,
            t.pincode,
            t.latitude,
            t.longitude,
            t.status
        FROM theatre_managers tm
        INNER JOIN theatres t
            ON t.id = tm.theatre_id
        WHERE tm.user_id = ?
          AND t.deleted_at IS NULL
        LIMIT 1
        `,
        [managerId]
    );

     

    return rows[0] || null;
}



}

export default new theatreRepository();