
import * as bcrypt from "bcrypt";
import * as jwt from "jsonwebtoken";
import * as crypto from "crypto";
import config from "../config";

export class AuthUtils {
    static async hashPassword(password: string): Promise<string> {
        return await bcrypt.hash(password, 10);
    }

    static async comparePassword(password: string, hash: string): Promise<boolean> {
        return await bcrypt.compare(password, hash);
    }

    static generateAccessToken(payload: object): string {
        return jwt.sign(payload, config.jwt.secret!, { expiresIn: config.jwt.expiresIn as jwt.SignOptions["expiresIn"] });
    }

    static generateRefreshToken(payload: any): { token: string, jti: string } {
        const jti = crypto.randomUUID();
        const token = jwt.sign(
            { ...payload, jti },
            config.refreshToken.secret!,
            { expiresIn: config.refreshToken.expiresIn as jwt.SignOptions["expiresIn"] }
        );
        return { token, jti };
    }

    static verifyToken(token: string, secret: string = config.jwt.secret!): any {
        return jwt.verify(token, secret);
    }

    static generateRandomToken(length: number = 32): string {
        return crypto.randomBytes(length).toString("hex");
    }
}
