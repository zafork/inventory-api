import { Service, ServiceBroker, Context } from "moleculer";
import DbService from "moleculer-db";
import SequelizeAdapter from "moleculer-db-adapter-sequelize";
import { User, RefreshToken } from "../models";
import { RegisterDto, LoginDto, RefreshTokenDto, ForgotPasswordDto, ResetPasswordDto } from "../validators/auth.dto";
import { validate } from "class-validator";
import { plainToInstance } from "class-transformer";
import { AppError, AuthUtils } from "../utils";
import { Transaction, Op } from "sequelize";
import config from "../config";

export default class AuthService extends Service {
    public constructor(broker: ServiceBroker) {
        super(broker);

        this.parseServiceSchema({
            name: "auth",
            mixins: [DbService],
            adapter: new SequelizeAdapter(User.sequelize!),
            model: User,

            settings: {
                fields: ["id", "email", "name"],
            },

            actions: {
                register: {
                    params: {
                        email: "string",
                        password: "string",
                        name: "string"
                    },
                    async handler(ctx: Context<RegisterDto>) {
                        const dto = plainToInstance(RegisterDto, ctx.params);
                        const errors = await validate(dto);
                        if (errors.length > 0) throw new AppError("Validation Error", 422, "VALIDATION_ERROR", errors);

                        const { email, password, name } = dto;
                        const count = await this.adapter.count({ query: { email } });
                        if (count > 0) throw new AppError("Email already exists", 422, "EMAIL_EXISTS");

                        const hashedPassword = await AuthUtils.hashPassword(password);
                        await this.adapter.insert({ email, password: hashedPassword, name });

                        return {
                            success: true,
                            message: "User registered successfully. Please login."
                        };
                    }
                },

                login: {
                    params: {
                        email: "string",
                        password: "string"
                    },
                    async handler(ctx: Context<LoginDto>) {
                        const dto = plainToInstance(LoginDto, ctx.params);
                        const errors = await validate(dto);
                        if (errors.length > 0) throw new AppError("Validation Error", 422, "VALIDATION_ERROR", errors);

                        const { email, password } = dto;

                        const user = await this.adapter.findOne({ where: { email } });
                        if (!user) throw new AppError("Invalid email or password", 401, "INVALID_CREDENTIALS");

                        const isValid = await AuthUtils.comparePassword(password, user.password);
                        if (!isValid) throw new AppError("Invalid email or password", 401, "INVALID_CREDENTIALS");

                        const accessToken = AuthUtils.generateAccessToken({ id: user.id, email: user.email, name: user.name });
                        const { token: refreshTokenStr } = AuthUtils.generateRefreshToken({ id: user.id });

                        const expiresAt = new Date();
                        expiresAt.setDate(expiresAt.getDate() + 7);

                        await RefreshToken.create({
                            token: refreshTokenStr,
                            userId: user.id,
                            expiresAt
                        });

                        return {
                            accessToken,
                            refreshToken: refreshTokenStr
                        };
                    },
                },

                refreshToken: {
                    params: {
                        refreshToken: "string"
                    },
                    async handler(ctx: Context<RefreshTokenDto>) {
                        const { refreshToken } = ctx.params;
                        let decoded: any;
                        try {
                            decoded = AuthUtils.verifyToken(refreshToken, config.refreshToken.secret!);
                        } catch (err) {
                            throw new AppError("Invalid Refresh Token", 401, "INVALID_TOKEN");
                        }

                        const sequelize = this.adapter.db;

                        return await sequelize.transaction(async (t: Transaction) => {
                            const storedToken = await RefreshToken.findOne({
                                where: { token: refreshToken },
                                transaction: t,
                                lock: t.LOCK.UPDATE
                            });

                            if (!storedToken) throw new AppError("Invalid Refresh Token", 401, "INVALID_TOKEN");

                            if (storedToken.revoked) {
                                this.logger.warn(`Security Alert: Reuse triggered for user ${storedToken.userId}.`);
                                await RefreshToken.update(
                                    { revoked: true },
                                    { where: { userId: storedToken.userId }, transaction: t }
                                );
                                throw new AppError("Security Risk: Reuse detection triggered.", 403, "SECURITY_RISK");
                            }

                            const accessToken = AuthUtils.generateAccessToken({ id: decoded.id, email: decoded.email, name: decoded.name });
                            const { token: newRefreshTokenStr } = AuthUtils.generateRefreshToken({ id: decoded.id });

                            await storedToken.update({
                                revoked: true,
                                replacedByToken: newRefreshTokenStr
                            }, { transaction: t });

                            const expiresAt = new Date();
                            expiresAt.setDate(expiresAt.getDate() + 7);

                            await RefreshToken.create({
                                token: newRefreshTokenStr,
                                userId: storedToken.userId,
                                expiresAt
                            }, { transaction: t });

                            return {
                                accessToken,
                                refreshToken: newRefreshTokenStr
                            };
                        });
                    }
                },

                logout: {
                    auth: "required",
                    params: {
                        refreshToken: "string"
                    },
                    async handler(ctx: Context<RefreshTokenDto>) {
                        const { refreshToken } = ctx.params;
                        await RefreshToken.update({ revoked: true }, { where: { token: refreshToken } });
                        return { success: true, message: "Logged out successfully" };
                    }
                },

                resolveToken: {
                    cache: {
                        keys: ["token"],
                        ttl: 60 * 5
                    },
                    params: {
                        token: "string"
                    },
                    async handler(ctx: Context<{ token: string }>) {
                        try {
                            return AuthUtils.verifyToken(ctx.params.token);
                        } catch (err) {
                            return null;
                        }
                    }
                },

                forgotPassword: {
                    params: {
                        email: "string"
                    },
                    async handler(ctx: Context<ForgotPasswordDto>) {
                        const dto = plainToInstance(ForgotPasswordDto, ctx.params);
                        const errors = await validate(dto);
                        if (errors.length > 0) throw new AppError("Validation Error", 422, "VALIDATION_ERROR", errors);

                        const user = await this.adapter.findOne({ where: { email: dto.email } });
                        const responseMsg = { message: "If your email is registered, you will receive a password reset link." };
                        if (!user) return responseMsg;

                        const resetToken = AuthUtils.generateRandomToken();
                        const resetTokenExpires = new Date(Date.now() + config.security.resetTokenExpiresIn);

                        await user.update({
                            resetPasswordToken: resetToken,
                            resetPasswordExpires: resetTokenExpires
                        });

                        this.logger.info(`[MOCK EMAIL] Reset Token for ${dto.email}: ${resetToken}`);

                        return responseMsg;
                    }
                },

                resetPassword: {
                    params: {
                        token: "string",
                        newPassword: "string"
                    },
                    async handler(ctx: Context<ResetPasswordDto>) {
                        const dto = plainToInstance(ResetPasswordDto, ctx.params);
                        const errors = await validate(dto);
                        if (errors.length > 0) throw new AppError("Validation Error", 422, "VALIDATION_ERROR", errors);

                        const user = await this.adapter.findOne({
                            where: {
                                resetPasswordToken: dto.token,
                                resetPasswordExpires: { [Op.gt]: new Date() }
                            }
                        });

                        if (!user) throw new AppError("Password reset token is invalid or has expired.", 400, "INVALID_TOKEN");

                        const hashedPassword = await AuthUtils.hashPassword(dto.newPassword);

                        await user.update({
                            password: hashedPassword,
                            resetPasswordToken: null,
                            resetPasswordExpires: null
                        });

                        return { success: true, message: "Password has been reset successfully." };
                    }
                }
            },

            async started() {
            }
        });
    }
}