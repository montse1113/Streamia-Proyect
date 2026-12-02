import { DataTypes, Model } from "sequelize";
import sequelizeConnection from "../conf/sequelize.connection.ts";

const sequelize = sequelizeConnection.getSequelize();

export interface IWatchProgress extends Model {
    id: number;
    userId: number;
    titleId: number;
    episodeId: number | null;
    positionSec: number;
    updatedAt: Date;
}

const WatchProgress = sequelize.define<IWatchProgress>(
    "WatchProgress",
    {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
        },
        userId: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
        titleId: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
        // null for movies, series save the progress of each episode
        episodeId: {
            type: DataTypes.INTEGER,
            allowNull: true,
        },
        // seconds where the user stopped watching
        positionSec: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0,
        },
    },
    {
        tableName: "watch_progress",
        underscored: true,
        timestamps: true,
        createdAt: false,
    },
);

export default WatchProgress;
