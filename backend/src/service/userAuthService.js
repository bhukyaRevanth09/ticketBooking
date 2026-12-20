import AppError from "../errors/AppError.js";
import jwt from 'jsonwebtoken'
import userAuthRepository from "../respositories/authRepository.js"
import { emailWork } from "../utils/normalEmail.js";
import {generateJti} from '../utils/Id.js'
import { dataHash,CompareHash, tokenHash } from "../utils/hash.js";
import {generateOTP} from '../utils/otp.js'
import  {checkOtpResendLimit}  from '../utils/rateLimitService.js'
import { sendOtpEmail } from "../config/email.js";
import {generateAccessToken,generateRefreshToken} from '../utils/token.js'
import authsessions from "../respositories/authSessionRepository.js";









const userAuthServices ={

    //  user data send to signup challenge
    async userSignupService (data) {
          const{name,email,password} = data

                 const user = await userAuthRepository.findUserByEmail(email);

        if (user) {
            throw new AppError(
                "User with this email already exists",
                400,
                "BAD_REQUEST"
            );
        }

     const  emailNormalized = emailWork(email)

          const id = generateJti()

        const hashedPassword = await dataHash(password); 

         const Otp = generateOTP()

        const hashedOtp = await dataHash(Otp)

        
         

        const storedData = {
             jti:id,
             username:name,
              email: emailNormalized,
               passwordHash:hashedPassword,
               otpHash:hashedOtp 
        }
   
        
      const userData = await userAuthRepository.createSignupChallenge(storedData)
        
      await checkOtpResendLimit({id:userData})
     await sendOtpEmail(emailNormalized,Otp)
       
     return userData
    },

    async otpResendService (data) {
         const id = data
 
       const userData = await userAuthRepository.findSignupChallengeById(id)


    if(!userData){
        throw new AppError(
            "your data not Found",
            404,
            "DATA_NOT_FOUND"
        )
    }

  const otpSendlimits =  await checkOtpResendLimit(id)


  if (!otpSendlimits.allowed) {
        return res.status(429).json({
            success: false,
            message: `Please wait ${otpSendlimits.remainingSeconds} seconds before requesting another OTP`
        });
    }

  const otp = generateOTP();

const otpHash = await dataHash(otp);

const expiresAt = new Date(
    Date.now() + 10 * 60 * 1000
);

await userAuthRepository.updateSignupChallengeOtp({
    challengeId:userData.id,
    otpHash:otpHash,
    expiresAt:expiresAt
});

await sendOtpEmail(
    userData.email,
    otp
);

         
    },

    async otpVerificationService(data) {

        const {challengeToken,otp} = data
       

         const userData = await userAuthRepository.findSignupChallengeById({challengeToken}) 
    
    if(!userData){
        throw new AppError(
            'user data not founded',
            404,
            'USER_NOT_FOUNDED'
        )
    }
    const isMatch = await CompareHash(otp,userData.otp_hash)

    if(!isMatch){
          throw new AppError(
            "Invalid OTP",
            400,
            "OTP_NOT_MATCH"
        );
    }
    const roleId = await userAuthRepository.finduserRole('user')

        if (!roleId) {
        throw new AppError(
            "User role not found",
            500,
            "USER_ROLE_NOT_FOUND"
        );
    }

    
const userDataStore = {
    roleId: roleId,
    name: userData.username,
    email: userData.email,
    hashedPassword: userData.password_hash
};

    const userId = await userAuthRepository.createUser(userDataStore)  
    await userAuthRepository.deleteSignupChallengesById({challengeToken})

     return userId 
        
    },

    async userLogin(data) {


    const {
        email,
        password,
        ipAddress,
        userAgent
    } = data;



    //  Normalize email
    const normalizedEmail = emailWork(email);
    

    // Find user
    const userData = await userAuthRepository.findUserByEmail(normalizedEmail);


    if (!userData) {
        throw new AppError(
            "User is not found",
            404,
            "USER_NOT_FOUND"
        );
    }

    if (userData.status === "suspended") {
    throw new AppError(
        "Your account has been suspended. Please contact the administrator.",
        403,
        "ACCOUNT_SUSPENDED"
    );
}


    //  Check password
    const isPasswordMatch = await CompareHash(
        password,
        userData.password_hash
    );

    if (!isPasswordMatch) {
        throw new AppError(
            "Invalid email or password",
            401,
            "INVALID_CREDENTIALS"
        );
    }

    //  Get role permissions
    const rolePermissions =
        await userAuthRepository.findRolesPermissions(
            userData.role_id
        );


    const permissions = rolePermissions.map(
        permission => permission.permission_id
    );


    //  Create refresh-token identifiers
    const jti = crypto.randomUUID();
    
    const familyId = crypto.randomUUID();


    //  Generate refresh token
    const refreshToken = generateRefreshToken({
        userId: userData.id,
        jti,
        familyId
    });
   
 
    // 7. Calculate refresh-token expiry
    const expiresAt = new Date(
        Date.now() + 7 * 24 * 60 * 60 * 1000
    );

    //  Hash refresh token
    const hashedToken = tokenHash(refreshToken);

    //  Store refresh-token session
   const userId =  await authsessions.createAuthSession({
        userId: userData.id,
        familyId,
        token_hash:hashedToken,
        jti,
        expiresAt,
        ipAddress,
        userAgent
    });


     await userAuthRepository.updateLastLoginAt(userData.id)



      const theatredId = await userAuthRepository.findTheatreIdByManagerId(userData.id)
      
    //  Generate access token
    const accessToken = generateAccessToken({
        id: userData.id,
        email: userData.email,
        role: userData.role_id,
        theatredId:theatredId,
        permissions
    });

    // Return tokens
    return {
         id: userData.id,
            userEmail: userData.email,
            role: userData.role_id,
            permissions,
        accessToken,
        refreshToken
    };
    },

    async refreshTokenRotation(data) {

    const {
        refreshToken,
        ipAddress,
        userAgent
    } = data;


     
    // 1. Verify refresh token
     

    let decoded;

    try {

        decoded = jwt.verify(
            refreshToken,
            process.env.JWT_REFRESH_SECRET
        );

    } catch (error) {

        throw new AppError(
            "Invalid or expired refresh token",
            401,
            "INVALID_REFRESH_TOKEN"
        );
    }


     
    //  Make sure this is a refresh token
     

    if (decoded.tokenType !== "refresh") {

        throw new AppError(
            "Invalid token type",
            401,
            "INVALID_TOKEN_TYPE"
        );
    }


     
    // 3. Get JTI and Family ID
     

    const jti = decoded.jti;
    const familyId = decoded.familyId;

    if (!jti || !familyId) {

        throw new AppError(
            "Invalid refresh token payload",
            401,
            "INVALID_REFRESH_PAYLOAD"
        );
    }


     
    // 4. Find refresh-token session
     

    const session =
        await authsessions.findAuthSessionByJti(jti);


    if (!session) {

        throw new AppError(
            "Refresh session not found",
            401,
            "SESSION_NOT_FOUND"
        );
    }


     
    // 5. Check token family
     

    if (session.family_id !== familyId) {

        throw new AppError(
            "Invalid refresh token family",
            401,
            "INVALID_TOKEN_FAMILY"
        );
    }


     
    // 6. Check if refresh token was already revoked
     

    if (session.revoked_at) {

        // Old refresh token is being used again.
        // Possible token reuse / token theft.

        await authsessions.revokeAuthSessionFamily(
            familyId
        );

        throw new AppError(
            "Refresh token reuse detected. Please login again.",
            401,
            "REFRESH_TOKEN_REUSE"
        );
    }


     
    // 7. Check database expiration
     

    if (new Date(session.expires_at) <= new Date()) {

        await authsessions.revokeAuthSession(jti);

        throw new AppError(
            "Refresh token has expired",
            401,
            "REFRESH_TOKEN_EXPIRED"
        );
    }


     
    //  Hash incoming refresh token
     

    const currentTokenHash =
        tokenHash(refreshToken);


     
    // Compare token hash
     

    if (currentTokenHash !== session.token_hash) {

        // Token does not match the session.
        // Possible token theft / tampering.

        await authsessions.revokeAuthSessionFamily(
            familyId
        );

        throw new AppError(
            "Invalid refresh token",
            401,
            "INVALID_REFRESH_TOKEN"
        );
    }


     
    // Find user
     

    const userData =
        await userAuthRepository.findUserById(
            session.user_id
        );

    if (!userData) {

        throw new AppError(
            "User not found",
            404,
            "USER_NOT_FOUND"
        );
    }


     
    //  Get user's role permissions
     

    const rolePermissions =
        await userAuthRepository.findRolesPermissions(
            userData.role_id
        );

    const permissions =
        rolePermissions.map(
            permission => permission.permission_id
        );


     
    // Revoke OLD refresh-token session
     

    await authsessions.revokeAuthSession(jti);


     
    //  Generate NEW JTI
     

    const newJti = crypto.randomUUID();


     
    //  Generate NEW refresh token
     

    const newRefreshToken =
        generateRefreshToken({

            userId: userData.id,

            // NEW token gets NEW JTI
            jti: newJti,

            // IMPORTANT:
            // Same family ID
            familyId
        });


     
    //  Calculate new refresh-token expiry
     

    const newExpiresAt =
        new Date(
            Date.now() +
            7 * 24 * 60 * 60 * 1000
        );


     
    //  Hash NEW refresh token
     

    const newTokenHash =
        tokenHash(newRefreshToken);


   
    //  Create NEW refresh-token session
     

    await authsessions.createAuthSession({

        userId: userData.id,
        familyId,
        token_hash: newTokenHash,
        jti: newJti,
        expiresAt: newExpiresAt,
        ipAddress,
        userAgent
    });



     const theatredId = await userAuthRepository.findTheatreIdByManagerId(userData.id)
    
    //  Generate NEW access token


    const newAccessToken =
        generateAccessToken({

            id: userData.id,

            email: userData.email,

            role: userData.role_id,

            theatreId:theatredId,

            permissions
        });



    //  Return tokens to controller
    

    return {

        accessToken: newAccessToken,

        refreshToken: newRefreshToken
    };
    },

    async revokeUser(data){

        const{refreshToken} = data
       
         let decoded;

    try {
        decoded = jwt.verify(
            refreshToken,
            process.env.JWT_REFRESH_SECRET
        );
        

    } catch (error) {
        throw new AppError(
            "Invalid or expired refresh token",
            401,
            "INVALID_REFRESH_TOKEN"
        );
    }

    if (decoded.tokenType !== "refresh") {
        throw new AppError(
            "Invalid token type",
            401,
            "INVALID_TOKEN_TYPE"
        );
    }

    const { jti } = decoded;
    

    if (!jti) {
        throw new AppError(
            "Invalid refresh token payload",
            401,
            "INVALID_REFRESH_PAYLOAD"
        );
    }

    const session =
        await authsessions.findAuthSessionByJti(jti);

    if (!session) {
        throw new AppError(
            "Session not found",
            404,
            "SESSION_NOT_FOUND"
        );
    }

    if (session.revoked_at) {
        throw new AppError(
            "Session is already revoked",
            401,
            "SESSION_ALREADY_REVOKED"
        );
    }

    await authsessions.revokeAuthSession(jti);

    return{
         success: true,
        message: "Session revoked successfully"
    }
    },

    async revokeAllUser(data){
        const { userId } = data;

  if (!userId) {
    throw new AppError(
      "User ID is required",
      400,
      "USER_ID_REQUIRED"
    );
  }

  const revokedSessions =
    await authsessions.revokeAllAuthSessionsByUserId(userId)

  return {
    success: true,
    message: "All sessions revoked successfully",
    revokedSessions
  };
    },

    async userSuspended(data){

     const {id} = data

         if(!id){
            throw new AppError(
                "user id is undefined",
                400,
                'user id is not reachered server'
            )
         }
        const userData = userAuthRepository.suspendUser(id)

        return userData

         
    },

    async userActive(data){
        const {id} = data

        if(!id){
            throw new AppError(
                "user id is undefined",
                400,
                'user id is not reachered server'
            )
         }


          const  userData = userAuthRepository.activateUser(id)

          return userData
    },

    async getUsers(userId) {

        
        const user = await userAuthRepository.findUserById(userId);
        
        if (!user) {
            throw new AppError(
                "USER_NOT_FOUND",
                "User not found",
                404
            );
        }

        return user;
    },

    async getAllUser({ page = 1, limit = 20 }) {

        page = Math.max(Number(page) || 1, 1);
        limit = Math.min(
            Math.max(Number(limit) || 20, 1),
            100
        );

        const offset = (page - 1) * limit;

     
        const result = await userAuthRepository.findAllUsers({
            limit,
            offset
        });


        return {
            users: result.users,
            pagination: {
                page,
                limit,
                total: result.total,
                totalPages: Math.ceil(result.total / limit)
            }
        };
    },

    async updateUser({ userId, name }) {

    if (!name || name.trim() === "") {
        throw new AppError("Name is required", 400);
    }

    const existingUser =
        await userAuthRepository.findUserById(userId);

    if (!existingUser) {
        throw new AppError("User not found", 404);
    }

    return await userAuthRepository.updateUser({
        userId,
        name: name.trim()
    });
}

      
}


export default userAuthServices