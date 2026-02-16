import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.resolve(process.cwd(), ".env") });

const config = {
    env: process.env.NODE_ENV!,
    port: parseInt(process.env.PORT!, 10),
    db: {
        uri: process.env.DB_URI!,
    },
    jwt: {
        secret: process.env.JWT_SECRET,
        expiresIn: process.env.JWT_EXPIRES_IN,
    },
    refreshToken: {
        secret: process.env.REFRESH_SECRET,
        expiresIn: process.env.REFRESH_EXPIRES_IN,
    },
    security: {
        resetTokenExpiresIn: parseInt(process.env.RESET_TOKEN_EXPIRES_IN!, 10),
    }
};

if (process.env.NODE_ENV !== "test") {
    if (!config.jwt.secret) {
        throw new Error("FATAL: JWT_SECRET is not defined.");
    }
    if (!config.refreshToken.secret) {
        throw new Error("FATAL: REFRESH_SECRET is not defined.");
    }
}

export default config;
