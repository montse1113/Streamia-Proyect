import type { Request, Response, NextFunction } from "express";
import type { TokenPayload } from "../adapters/jwt.adapter.ts";
import { Subscription } from "../models/index.ts";
import { HttpError } from "../errors/HttpError.ts";

// must go after authenticate, only users with an active subscription can watch
export const requireActiveSubscription = async (_req: Request, res: Response, next: NextFunction) => {
    const { id } = res.locals.user as TokenPayload;
    const subscription = await Subscription.findOne({ where: { userId: id, status: "active" } });
    if (!subscription) {
        throw new HttpError(403, "You need an active subscription to watch this.");
    }
    next();
};