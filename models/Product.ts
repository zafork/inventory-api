import { Sequelize, Model, DataTypes } from "sequelize";

export default (sequelize: Sequelize) => {
    class Product extends Model {
        public id!: number;
        public name!: string;
        public price!: number;
        public stock!: number;
        public userId!: number;
    }

    Product.init({
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },
        name: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        price: {
            type: DataTypes.DECIMAL(10, 2),
            allowNull: false,
        },
        stock: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0
        },
        userId: {
            type: DataTypes.INTEGER,
            allowNull: false
        }
    }, {
        sequelize,
        modelName: "Product",
        tableName: "products",
        timestamps: true,
    });

    return Product;
};
