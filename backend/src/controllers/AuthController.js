import AppError from "../errors/AppError.js";
import asyncHandler from '../middleware/asyncHandler.js';

import userAuthServices from '../service/userAuthService.js';


// user Signup
export const userSignup =asyncHandler( async (req, res, next) => {
   

        const { name, email, password } = req.body; 
                 

        if (!name) {
            throw new AppError(
                "Username is required",
                400,
                "USERNAME_MISSING"
            );
        }
        if (!email) {
            throw new AppError(
                "email is required",
                400,
                "EMAIL_MISSING"
            );
        }
        if (!password) {
            throw new AppError(
                "password is required",
                400,
                "PASSWORD_MISSING"
            );
        }

        const userData = {
            name,
            email,
            password
        }

    const dataID = await userAuthServices.userSignupService(userData)
     

    
      res.status(201).json({
  success: true,
  message: "A verification OTP has been sent to your email address.",
  data: {
    challengeToken:dataID,
    expiresIn: 600
  }
}) 
  
       
 
})

// OTP Resend 
export const reSendUserOtp = asyncHandler(async (req,res,next) => {

   const id = req.body



    if (!id || id == null){
        throw new AppError(
            'id is required',
            409,
            "ID_ERROR_MISSING"
        )
    }
 
 const data = await userAuthServices.otpResendService(id)

 return res.status(200).json({
        success: true,
        message: "OTP resent successfully"
    })

 


})

// OTP verification
 export const verifyingOtpAndcreateUser = asyncHandler(async (req,res,next) =>{
    const {email,otp,challengeToken}=req.body


    if(!challengeToken){
        throw new AppError(
            "ID missinge ",
             401,
             "ID_MISSING"
        )
    }

    if(!email){
        throw new AppError(
            "EMAIL  missinge ",
             401,
             "EMAIL_MISSING"
        )
    }
    if(!otp){
        throw new AppError(
            'OTP missing ',
            401,
            "OTP_MISSING"
        )
    }
    const userDataStored = {email,otp,challengeToken}

  
   const userId= await userAuthServices.otpVerificationService(userDataStored)


 res.status(201).json({
    success: true,
    message: "User created successfully",
    data: {
        userId
    }
});

})

// login
export const userLogin =asyncHandler( async (req, res) => {


    const { email, password } = req.body;
   
   
        


    // 1. Validate input


    if (!email) {
        throw new AppError(
            "email is required",
            401,
            "EMAIL_REQUIRED"
        );
    }

    if (!password) {
        throw new AppError(
            "password is required",
            401,
            "PASSWORD_REQUIRED"
        );
    }

 const data = await  userAuthServices.userLogin({
    email,
    password,
    ipAddress:req.ip,
    userAgent:req.get('user-agent')})
    
    

 const {id,role,permissions,accessToken,refreshToken} = data


     //  Store refresh token in HttpOnly cookie
    res.cookie("refreshToken", refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite:
            process.env.NODE_ENV === "production"
                ? "none"
                : "lax",
        maxAge: 7 * 24 * 60 * 60 * 1000,
        path:"/api"
    }); 
  
  

   
    //Send response
    return res.status(200).json({
        success: true,
        message: "User login successfully",
        data: {
            id,
            email,
            role,
            permissions,
            accessToken
        }
    });
})

// token Rotation
export const refreshTokenController = asyncHandler(async (req, res) => {



    // Get refresh token from HttpOnly cookie
    const refreshToken = req.cookies?.refreshToken;


   
    if (!refreshToken) {

        throw new AppError(
            "Refresh token is required",
            401,
            "REFRESH_TOKEN_REQUIRED"
        );
    }


    // Data required by service
    const data = {

        refreshToken,

        ipAddress: req.ip,

        userAgent: req.get("user-agent")
    };


    // Call service
    const result =
        await userAuthServices.refreshTokenRotation(data);


    // Replace old refresh-token cookie
    res.cookie(
        "refreshToken",
        result.refreshToken,
        {
            httpOnly: true,

            secure:
                process.env.NODE_ENV === "production",

            sameSite:
                process.env.NODE_ENV === "production"
                    ? "none"
                    : "lax",

            maxAge:
                7 * 24 * 60 * 60 * 1000,

            path: "/api"
        }
    );


    // Send new access token
    return res.status(200).json({

        success: true,

        message: "Token refreshed successfully",

        data: {

            accessToken: result.accessToken
        }
    });
})

// revoke user session
export const revokeSession = asyncHandler(async (req, res) => {
    const refreshToken = req.cookies?.refreshToken;

    if (!refreshToken) {
        throw new AppError(
            "Refresh token is required",
            401,
            "REFRESH_TOKEN_REQUIRED"
        );
    }

   const result = await userAuthServices.revokeUser({refreshToken:refreshToken})

    // Clear refresh-token cookie
    res.clearCookie("refreshToken", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite:
            process.env.NODE_ENV === "production"
                ? "none"
                : "lax",
        path: "/api"
    });

    return res.status(200).json(result);
})

// revoke all user's session
export const revokeAllSessions = asyncHandler(async (req, res) => {



    const result = await userAuthServices.revokeAllUser({
        userId: req.user.id
    });

    res.clearCookie("refreshToken", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
        path: "/api"
    });

    return res.status(200).json(result);
});

// suspened user account c:admin
export const  suspendedUser = asyncHandler( async(req,res)=>{
 const id  = req?.params.userId

  const result = await userAuthServices.userSuspended({id})

   return res.status(200).json(result);
})

// active user account c:admin
export const  ActiveUser = asyncHandler( async(req,res)=>{
 const id  = req?.params.userId

  const result = await userAuthServices.userActive({id})

   return res.status(200).json(result);
})

// Get single user
export const getUsers = asyncHandler(async (req, res) => {

    const { userId } = req.params;
   

    const user = await userAuthServices.getUsers(userId);
             
    return res.status(200).json({
        success: true,
        data: user
    });
});



// Get all users
export const getAllUser = asyncHandler(async (req, res) => {

    const { page, limit } = req.query;


    const result = await userAuthServices.getAllUser({
        page,
        limit
    });

    return res.status(200).json({
        success: true,
        data: result
    });
});

// update users name
export const updateMyProfile = asyncHandler(async (req, res) => {

    const userId = req.user.id;

    const { name } = req.body;
  
    
    const user = await userAuthServices.updateUser({
        userId,
        name
    });

    return res.status(200).json({
        success: true,
        message: "Profile updated successfully",
        data: user
    });
});


//  get profile user
export const getMyProfile = asyncHandler(async (req, res) => {
   
       
    const userId = req.user.id;



    const user = await userAuthServices.getUsers(userId);

    return res.status(200).json({
        success: true,
        data: user
    });
});