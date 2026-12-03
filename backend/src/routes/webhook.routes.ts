import { Router } from "express";
import { WebhookController } from "../controllers/webhook.controller.ts";
import { WebhookService } from "../services/webhook.service.ts";

const webhookController = new WebhookController(new WebhookService());

export class WebhookRoutes {
    static get router(): Router {
        const router = Router();

        // no authenticate on purpose: Stripe has no token, the controller checks the signature instead
        router.post("/stripe", webhookController.stripe);

        return router;
    }
}
