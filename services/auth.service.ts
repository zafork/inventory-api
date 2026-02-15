import { Service, ServiceBroker, Context } from "moleculer";
import DbService from "moleculer-db";
import SequelizeAdapter from "moleculer-db-adapter-sequelize";
import * as bcrypt from "bcrypt";
import * as jwt from "jsonwebtoken";
import { User } from "../models";

const JWT_SECRET = process.env.JWT_SECRET || "secret_key";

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
                entityValidator: {
                    email: { type: "email" },
                    password: { type: "string", min: 6 },
                    name: { type: "string" },
                }
            },

            actions: {
                register: {
                    params: {
                        email: { type: "email" },
                        password: { type: "string", min: 6 },
                        name: { type: "string" },
                    },
                    async handler(ctx: Context<any>) {
                        const { email, password, name } = ctx.params;

                        // Check if user exists
                        const count = await this.adapter.count({ query: { email } });
                        if (count > 0) {
                            throw new Error("Email already exists");
                        }

                        const hashedPassword = await bcrypt.hash(password, 10);

                        const user = await this.adapter.insert({
                            email,
                            password: hashedPassword,
                            name,
                        });

                        return this.transformDocuments(ctx, {}, user);
                    },
                },

                login: {
                    params: {
                        email: { type: "email" },
                        password: { type: "string" },
                    },
                    async handler(ctx: Context<any>) {
                        const { email, password } = ctx.params;

                        const user = await this.adapter.findOne({ where: { email } });
                        if (!user) {
                            throw new Error("Invalid email or password");
                        }

                        const isValid = await bcrypt.compare(password, user.password);
                        if (!isValid) {
                            throw new Error("Invalid email or password");
                        }

                        const token = jwt.sign(
                            { id: user.id, email: user.email, name: user.name },
                            JWT_SECRET,
                            { expiresIn: "10h" }
                        );

                        return {
                            user: this.transformDocuments(ctx, {}, user),
                            token,
                        };
                    },
                },

                resolveToken: {
                    cache: {
                        keys: ["token"],
                        ttl: 60 * 60 // 1 hour
                    },
                    params: {
                        token: "string"
                    },
                    async handler(ctx: Context<any>) {
                        const { token } = ctx.params;
                        try {
                            const decoded = jwt.verify(token, JWT_SECRET);
                            return decoded;
                        } catch (err) {
                            return null;
                        }
                    }
                }
            },

            async started() {
                try {
                    await User.sequelize!.sync({ alter: true });
                    this.logger.info("Database synced successfully");
                } catch (err) {
                    this.logger.error("Database sync failed", err);
                }
            }
        });
    }
}
