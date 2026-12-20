

export const loginSchema = {
    email: {
        required: true,
    },

    password: {
        required: true,
        minLength: 6,
    },
};

export const registerSchema = {
    name: {
        required: true,
        minLength: 2,
    },

    email: {
        required: true,
    },

    password: {
        required: true,
        minLength: 6,
    },
};

export const validateLogin = (data) => {

    const errors = {};

    if (!data.email?.trim()) {
        errors.email = "Email is required";
    }

    if (!data.password) {
        errors.password = "Password is required";
    }

    return errors;
};

export const validateRegister = (data) => {

    const errors = {};

    if (!data.name?.trim()) {
        errors.name = "Name is required";
    }

    if (!data.email?.trim()) {
        errors.email = "Email is required";
    }

    if (!data.password) {
        errors.password = "Password is required";
    } else if (data.password.length < 6) {
        errors.password =
            "Password must contain at least 6 characters";
    }

    return errors;
};