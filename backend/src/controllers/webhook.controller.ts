import type { Request, Response } from "express";
import { WebhookService } from "../services/webhook.service.ts";

export class WebhookController {
    constructor(private readonly webhookService: WebhookService) {}

    // Stripe calls this route without a user token, the signature proves who is calling
    public stripe = async (req: Request, res: Response) => {
        const signature = req.headers["stripe-signature"] as string | undefined;
        const event = this.webhookService.verifyEvent(req.body, signature);
        await this.webhookService.handleEvent(event);
        res.json({ received: true });
    };
}
