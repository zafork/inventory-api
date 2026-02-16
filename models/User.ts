import { Sequelize, Model, DataTypes } from "sequelize";

export default (sequelize: Sequelize) => {
    class User extends Model {
        public id!: number;
        public email!: string;
        public password!: string;
        public name!: string;
        public resetPasswordToken!: string | null;
        public resetPasswordExpires!: Date | null;
    }

    User.init({
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },
        email: {
            type: DataTypes.STRING,
            allowNull: true,
            unique: true,
        },
        password: {
            type: DataTypes.STRING,
            allowNull: true,
        },
        name: {
            type: DataTypes.STRING,
            allowNull: true,
        },
        resetPasswordToken: {
            type: DataTypes.STRING,
            allowNull: true,
        },
        resetPasswordExpires: {
            type: DataTypes.DATE,
            allowNull: true,
        }
    }, {
        sequelize,
        modelName: "User",
        tableName: "users",
        timestamps: true,
    });

    return User;
};
