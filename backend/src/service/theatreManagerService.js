
import crypto from "crypto";

import managerRepository from "../respositories/managerRepository.js";
import theaterRepository from "../respositories/theaterRepository.js";
import userAuthRepository from "../respositories/authRepository.js";


import { emailWork } from "../utils/normalEmail.js";
import { sendTheaterManagerInvitationEmail } from "../config/linkedEmail.js";
import AppError from "../errors/AppError.js";

import { dataHash } from "../utils/hash.js";






class theaterManagerService {


// send manager Link
async createManagerInvitation(data) {

    const {
        name,
        email,
        theatreId,
        createdBy
    } = data;

 
    //  Normalize email
    const normalizedEmail = emailWork(email);

    //  Generate secure random token
    const rawToken = crypto
        .randomBytes(32)
        .toString("hex");

    //  Hash token before storing in database
    const tokenHash = crypto
        .createHash("sha256")
        .update(rawToken)
        .digest("hex");

    //  Set expiration
    const EXPIRATION_HOURS = 24;

    const expiresAt = new Date(
        Date.now() + EXPIRATION_HOURS * 60 * 60 * 1000
    );

    // Get theatre details
    const theater = await theaterRepository.findTheaterwithId(theatreId);

    

    if (!theater) {
        throw new AppError(
            "Theatre not found",
            404,
            "THEATRE_NOT_FOUND"
        );
    }

    //  Create invitation link
    const invitationLink =
        `${process.env.FRONTEND_URL}/accept-manager-invitation?token=${encodeURIComponent(rawToken)}`;

    //  Save invitation
    const invitation =
        await managerRepository.createManagerInvitation({
            theatreId,
            name,
            email: normalizedEmail,
            tokenHash,
            expiresAt,
            createdBy
        });

    //  Send invitation email
    await sendTheaterManagerInvitationEmail({
        name,
        email: normalizedEmail,
        invitationLink,
        theatreName: theater.name,
        expiresInHours: EXPIRATION_HOURS
    });

    //  Return response
    return {
        invitationId: invitation.id,
        email: normalizedEmail,
        expiresAt
    };
}



async acceptManagerInvitation(data) {

    const {
        token,
        password
    } = data;


    //  Validate token

    if (!token) {
        throw new AppError(
            "Invitation token is required",
            400,
            "INVITATION_TOKEN_REQUIRED"
        );
    }


    //  Validate password

    if (!password) {
        throw new AppError(
            "Password is required",
            400,
            "PASSWORD_REQUIRED"
        );
    }


    //  Hash the raw invitation token

    const tokenHash = crypto
        .createHash("sha256")
        .update(token)
        .digest("hex");


    //  Find invitation

    const invitation =
        await managerRepository.findInvitationByTokenHash(
            tokenHash
        );


    if (!invitation) {
        throw new AppError(
            "Invalid invitation token",
            400,
            "INVALID_INVITATION_TOKEN"
        );
    }


    //  Check invitation status

    if (invitation.status === "accepted") {
        throw new AppError(
            "This invitation has already been accepted",
            409,
            "INVITATION_ALREADY_ACCEPTED"
        );
    }


    if (invitation.status === "revoked") {
        throw new AppError(
            "This invitation has been revoked",
            410,
            "INVITATION_REVOKED"
        );
    }


    if (invitation.status === "expired") {
        throw new AppError(
            "This invitation has expired",
            410,
            "INVITATION_EXPIRED"
        );
    }


    //  Check actual expiration time

    const currentTime = new Date();

    const expiryTime =
        new Date(invitation.expires_at);


    if (currentTime > expiryTime) {

        // Update invitation status
        await managerRepository.markInvitationExpired(
            invitation.id
        );

        throw new AppError(
            "This invitation has expired",
            410,
            "INVITATION_EXPIRED"
        );
    }


    //  Normalize email

    const normalizedEmail =
        emailWork(invitation.email);


    //  Check whether email already exists

    const existingUser =
        await userAuthRepository.findUserByEmail(
            normalizedEmail
        );


    if (existingUser) {
        throw new AppError(
            "An account already exists with this email",
            409,
            "EMAIL_ALREADY_EXISTS"
        );
    }


    //  Get theatre manager role

    const role =
        await userAuthRepository.finduserRole(
            "theatre_manager"
        );


    if (!role) {
        throw new AppError(
            "Theatre manager role not found",
            500,
            "ROLE_NOT_FOUND"
        );
    }


    //  Hash password

    const passwordHash = await dataHash(password);


    //  Create manager user

    const user =
        await managerRepository.AcceptManagerInvitation({

            name: invitation.name,

            email: normalizedEmail,

           hashedPassword:passwordHash,

            roleId: role,

            status: "active"

        });


    //  Mark invitation as accepted

    await managerRepository.markInvitationAccepted(
        invitation.id
    );

     await managerRepository.theatre_manager({
        user_id : user.id,
        theatre_id:invitation.theatre_id
     })

    // Return safe response

    return {

        userId: user.id,

        name: invitation.name,

        email: normalizedEmail,

        theatreId: invitation.theatre_id,

        role: "theatre_manager"

    };
}

async getAllManagers  () {

    const managers = await managerRepository.getAllManagers();

    return managers;
};

// get manager by ID 
async getManagerById(managerId) {

        const manager = await managerRepository.findManagerById(
            managerId
        );

        if (!manager) {
            throw new AppError(
                "Theatre manager not found",
                404,
                "MANAGER_NOT_FOUND"
            );
        }

        return manager;
    }



// UPDATE MANAGER
async updateManager(managerId, data) {

        const {
            name,
            email,
            status
        } = data;


        // 1. Check manager exists

        const manager =
            await managerRepository.findManagerById(managerId);

        if (!manager) {
            throw new AppError(
                "Theatre manager not found",
                404,
                "MANAGER_NOT_FOUND"
            );
        }


        // 2. Prepare values

        const updateData = {
            name: name ?? manager.name,
            email: manager.email,
            status: status ?? manager.status
        };


        // 3. If email is changing

        if (email && email !== manager.email) {

            const normalizedEmail =
                emailWork(email);

            const existingUser =
                await userAuthRepository.findUserByEmail(
                    normalizedEmail
                );

            if (
                existingUser &&
                Number(existingUser.id) !== Number(managerId)
            ) {
                throw new AppError(
                    "Email already exists",
                    409,
                    "EMAIL_ALREADY_EXISTS"
                );
            }

            updateData.email = normalizedEmail;
        }


        // 4. Update manager

        await managerRepository.updateManager(
            managerId,
            updateData
        );


        // 5. Return updated manager

        return await managerRepository.findManagerById(
            managerId
        );
    }


  
 // ASSIGN / CHANGE THEATRE
async updateManagerTheatre(managerId, theatreId) {

        // 1. Check manager

        const manager =
            await managerRepository.findManagerById(managerId);

        if (!manager) {
            throw new AppError(
                "Theatre manager not found",
                404,
                "MANAGER_NOT_FOUND"
            );
        }


        // 2. Check theatre

        const theatre =
            await theaterRepository.findTheaterwithId(
                theatreId
            );

        if (!theatre) {
            throw new AppError(
                "Theatre not found",
                404,
                "THEATRE_NOT_FOUND"
            );
        }


        // 3. Update relationship

        const updated =
            await managerRepository.updateManagerTheatre(
                managerId,
                theatreId
            );


        if (!updated) {
            throw new AppError(
                "Manager theatre assignment failed",
                400,
                "THEATRE_ASSIGNMENT_FAILED"
            );
        }


        // 4. Return updated manager

        return await managerRepository.findManagerById(
            managerId
        );
    }


// DEACTIVATE MANAGER
async deactivateManager(managerId) {

        // 1. Check manager

        const manager =
            await managerRepository.findManagerById(
                managerId
            );

        if (!manager) {
            throw new AppError(
                "Theatre manager not found",
                404,
                "MANAGER_NOT_FOUND"
            );
        }


        // 2. Already inactive

        if (manager.status === "inactive") {
            throw new AppError(
                "Manager is already inactive",
                409,
                "MANAGER_ALREADY_INACTIVE"
            );
        }


        // 3. Deactivate

        await managerRepository.deactivateManager(
            managerId
        );


        // 4. Return updated manager

        return await managerRepository.findManagerById(
            managerId
        );
    }


async activateManager(managerId) {

    if (
        !managerId ||
        !Number.isInteger(Number(managerId)) ||
        Number(managerId) <= 0
    ) {
        throw new AppError(
            "Valid manager ID is required",
            400,
            "INVALID_MANAGER_ID"
        );
    }

    const validManagerId = Number(managerId);

    const affectedRows =
        await managerRepository.activateManager(
            validManagerId
        );

    if (affectedRows === 0) {
        throw new AppError(
            "Theatre manager not found",
            404,
            "MANAGER_NOT_FOUND"
        );
    }

    return true;
}

 
async assignTheatreToManager({ managerId, theatreId }) {
    const manager = await managerRepository.findManagerById(managerId);

    if (!manager)
        throw new AppError(404, "Manager not found");

    const theatre = await theaterRepository.findTheaterwithId(theatreId);

    if (!theatre)
        throw new AppError(404, "Theatre not found");

    // One manager per theatre
    const existing = await managerRepository.findManagerAssignment(managerId, theatreId);

    if (existing && existing.id !== managerId) {
        throw new AppError(409, "This theatre already has a manager");
    }

    await managerRepository.assignTheatre(managerId, theatreId);

    return managerRepository.findManagerById(managerId);
}

async getMyTheatre  (managerId)  {
    const theatre = await managerRepository.findTheatreByManagerId(managerId);

    if (!theatre) {
        throw new Error("No theatre assigned to this manager");
    }

    return theatre;
};



}





export default new theaterManagerService()
