import { Sequelize } from "sequelize";
import UserDef from "./User";
import ProductDef from "./Product";

const sequelize = new Sequelize(process.env.DB_URI || "mysql://user:password@localhost/inventory", {
    dialect: "mysql",
    logging: false
});

const User = UserDef(sequelize);
const Product = ProductDef(sequelize);

User.hasMany(Product, { foreignKey: "userId", as: "products" });
Product.belongsTo(User, { foreignKey: "userId", as: "user" });

export { sequelize, User, Product };
