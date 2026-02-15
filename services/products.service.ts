import { Service, ServiceBroker, Context, Errors } from "moleculer";
import DbService from "moleculer-db";
import SequelizeAdapter from "moleculer-db-adapter-sequelize";
import { Product } from "../models";

interface Meta {
    user: any;
}

export default class ProductsService extends Service {
    public constructor(broker: ServiceBroker) {
        super(broker);

        this.parseServiceSchema({
            name: "products",
            mixins: [DbService],
            adapter: new SequelizeAdapter(Product.sequelize!),
            model: Product,

            settings: {
                fields: ["id", "name", "price", "stock", "userId"],
                entityValidator: {
                    name: { type: "string", min: 3 },
                    price: { type: "number", positive: true },
                    stock: { type: "number", integer: true, min: 0 },
                }
            },

            hooks: {
                before: {
                    "*": "authenticate",
                }
            },

            actions: {
                create: {
                    auth: "required",
                    params: {
                        name: { type: "string" },
                        price: { type: "number" },
                        stock: { type: "number" },
                    },
                    async handler(ctx: Context<any, Meta>) {
                        const { name, price, stock } = ctx.params;
                        // ctx.meta.user should be populated by the authenticate hook/gateway
                        const userId = ctx.meta.user.id;

                        const product = await this.adapter.insert({
                            name,
                            price,
                            stock,
                            userId,
                        });

                        return this.transformDocuments(ctx, {}, product);
                    }
                },

                // Override list to filter by user if needed, or just allow all
                // For now, let's allow everyone to see all products, but only modify their own?
                // The requirements didn't specify strict ownership rules for reading, assuming public read.
                // But let's protect write operations.

                update: {
                    auth: "required",
                },
                remove: {
                    auth: "required",
                }
            },

            methods: {
                async authenticate(ctx: Context<any, Meta>) {
                    // Only check for protected actions
                    if (ctx.action?.auth === "required") {
                        if (!ctx.meta.user) {
                            throw new Errors.MoleculerClientError("Unauthorized", 401, "UNAUTHORIZED");
                        }
                    }
                }
            }
        });
    }
}
