import jwt from "jsonwebtoken";
import AppError from "../errors/AppError.js";

export const authenticateAccessToken = (req, res, next) => {

    //  Get Authorization header

    const authHeader = req.headers.authorization;


    if (!authHeader) {
        throw new AppError(
            "Access token is required",
            401,
            "ACCESS_TOKEN_REQUIRED"
        );
    }



    //  Check Bearer format


const parts = authHeader.split(" "); 
if (parts.length !== 2 || parts[0] !== "Bearer" || !parts[1]) {
    throw new AppError(
        "Invalid authorization format",
        401,
        "INVALID_AUTHORIZATION"
    );
}

const token = parts[1];

  


    
    //  Verify access token
   

    try {

        const decoded = jwt.verify(
            token,
            process.env.JWT_ACCESS_SECRET
        );


        
        //  Make sure it is an access token
    

        if (decoded.tokenType !== "access") {
            throw new AppError(
                "Invalid token type",
                401,
                "INVALID_TOKEN_TYPE"
            );
        }



        //  Store user information in req.user
     

        req.user = {
            id: decoded.id,
            email: decoded.email,
            role: decoded.role,
            theatredId:decoded.theatredId,
            permissions: decoded.permissions || [],
            
        };

   
     
        // Continue to controller
    
    
        next();

    } catch (error) {

        // Don't convert our own AppError
        if (error instanceof AppError) {
            throw error;
        }

        if (error.name === "TokenExpiredError") {
            throw new AppError(
                "Access token has expired",
                401,
                "ACCESS_TOKEN_EXPIRED"
            );
        }

        if (error.name === "JsonWebTokenError") {
            throw new AppError(
                "Invalid access token",
                401,
                "INVALID_ACCESS_TOKEN"
            );
        }

        throw error;
    }
};