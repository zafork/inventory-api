import { Sequelize, Model, DataTypes } from "sequelize";

export default (sequelize: Sequelize) => {
    class RefreshToken extends Model {
        public id!: number;
        public token!: string;
        public userId!: number;
        public expiresAt!: Date;
        public revoked!: boolean;
        public replacedByToken!: string | null;
    }

    RefreshToken.init({
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },
        token: {
            type: DataTypes.TEXT,
            allowNull: false,
        },
        userId: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
        expiresAt: {
            type: DataTypes.DATE,
            allowNull: false,
        },
        revoked: {
            type: DataTypes.BOOLEAN,
            defaultValue: false,
        },
        replacedByToken: {
            type: DataTypes.TEXT,
            allowNull: true,
        }
    }, {
        sequelize,
        modelName: "RefreshToken",
        tableName: "refresh_tokens",
        timestamps: true,
    });

    return RefreshToken;
};
