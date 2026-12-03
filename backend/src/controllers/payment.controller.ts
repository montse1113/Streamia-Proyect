import type { Request, Response } from "express";
import { PaymentService } from "../services/payment.service.ts";
import type { TokenPayload } from "../adapters/jwt.adapter.ts";

export class PaymentController {
    constructor(private readonly paymentService: PaymentService) {}

    // the user id always comes from the token, never from the url
    public mine = async (_req: Request, res: Response) => {
        const { id } = res.locals.user as TokenPayload;
        const payments = await this.paymentService.listMine(id);
        res.json({ data: payments });
    };
}
