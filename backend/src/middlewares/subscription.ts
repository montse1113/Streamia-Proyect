import type { Request, Response, NextFunction } from "express";
import { Op } from "sequelize";
import type { TokenPayload } from "../adapters/jwt.adapter.ts";
import { Subscription } from "../models/index.ts";
import { HttpError } from "../errors/HttpError.ts";

// must go after authenticate, only users with an active subscription can watch
// a canceled subscription keeps access until the end of the period that was already paid
export const requireActiveSubscription = async (_req: Request, res: Response, next: NextFunction) => {
    const { id } = res.locals.user as TokenPayload;
    const now = new Date();
    const subscription = await Subscription.findOne({
        where: {
            userId: id,
            [Op.or]: [
                { status: "active", currentPeriodEnd: { [Op.or]: [{ [Op.is]: null }, { [Op.gt]: now }] } },
                { status: "canceled", currentPeriodEnd: { [Op.gt]: now } },
            ],
        },
    });
    if (!subscription) {
        throw new HttpError(403, "You need an active subscription to watch this.");
    }
    next();
};
