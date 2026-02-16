import { Sequelize } from "sequelize";
import UserDef from "./User";
import ProductDef from "./Product";
import RefreshTokenDef from "./RefreshToken";

const sequelize = new Sequelize(process.env.DB_URI || "mysql://user:password@localhost/inventory", {
    dialect: "mysql",
    logging: false
});

const User = UserDef(sequelize);
const Product = ProductDef(sequelize);
const RefreshToken = RefreshTokenDef(sequelize);

User.hasMany(Product, { foreignKey: "userId", as: "products" });
Product.belongsTo(User, { foreignKey: "userId", as: "user" });

User.hasMany(RefreshToken, { foreignKey: "userId", as: "refreshTokens" });
RefreshToken.belongsTo(User, { foreignKey: "userId", as: "user" });

export { sequelize, User, Product, RefreshToken };
