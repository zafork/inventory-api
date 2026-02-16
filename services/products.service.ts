import { Service, ServiceBroker, Context, Errors } from "moleculer";
import DbService from "moleculer-db";
import SequelizeAdapter from "moleculer-db-adapter-sequelize";
import { Product } from "../models";
import { CreateProductDto, UpdateProductDto } from "../validators/product.dto";
import { validate } from "class-validator";
import { plainToInstance } from "class-transformer";
import { AppError } from "../utils/AppError";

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
                fields: ["id", "name", "price", "stock", "userId", "createdAt", "updatedAt"],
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
                        name: "string",
                        price: "number",
                        stock: "number",
                    },
                    async handler(ctx: Context<CreateProductDto, Meta>) {
                        const dto = plainToInstance(CreateProductDto, ctx.params);
                        const errors = await validate(dto);
                        if (errors.length > 0) {
                            throw new AppError("Validation Error", 422, "VALIDATION_ERROR", errors);
                        }

                        const { name, price, stock } = dto;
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

                list: {
                    auth: "required",
                    async handler(ctx: Context<any, Meta>) {
                        const userId = ctx.meta.user.id;
                        const params = {
                            query: {
                                userId
                            }
                        };
                        return this.adapter.find(params);
                    }
                },

                get: {
                    auth: "required",
                    async handler(ctx: Context<{ id: number }, Meta>) {
                        const product = await this.adapter.findById(ctx.params.id);
                        if (!product) {
                            throw new AppError("Product not found", 404, "NOT_FOUND");
                        }
                        if (product.userId !== ctx.meta.user.id) {
                            throw new AppError("You do not own this product", 403, "FORBIDDEN");
                        }
                        return this.transformDocuments(ctx, {}, product);
                    }
                },

                update: {
                    auth: "required",
                    async handler(ctx: Context<UpdateProductDto & { id: number }, Meta>) {
                        const product = await this.adapter.findById(ctx.params.id);
                        if (!product) {
                            throw new AppError("Product not found", 404, "NOT_FOUND");
                        }
                        if (product.userId !== ctx.meta.user.id) {
                            throw new AppError("You do not own this product", 403, "FORBIDDEN");
                        }

                        const dto = plainToInstance(UpdateProductDto, ctx.params);
                        const errors = await validate(dto);
                        if (errors.length > 0) {
                            throw new AppError("Validation Error", 422, "VALIDATION_ERROR", errors);
                        }

                        const updateData: any = {};
                        if (dto.name !== undefined) updateData.name = dto.name;
                        if (dto.price !== undefined) updateData.price = dto.price;
                        if (dto.stock !== undefined) updateData.stock = dto.stock;

                        const updatedProduct = await product.update(updateData);
                        return this.transformDocuments(ctx, {}, updatedProduct);
                    }
                },

                remove: {
                    auth: "required",
                    async handler(ctx: Context<{ id: number }, Meta>) {
                        const product = await this.adapter.findById(ctx.params.id);
                        if (!product) {
                            throw new AppError("Product not found", 404, "NOT_FOUND");
                        }
                        if (product.userId !== ctx.meta.user.id) {
                            throw new AppError("You do not own this product", 403, "FORBIDDEN");
                        }

                        await this.adapter.removeById(ctx.params.id);
                        return { message: "Product deleted" };
                    }
                }
            },

            methods: {
                async authenticate(ctx: Context<any, Meta>) {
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
