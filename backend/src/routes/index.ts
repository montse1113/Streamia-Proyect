import { Router } from "express";
import { AuthRoutes } from "./auth.routes.ts";
import { TitleRoutes } from "./title.routes.ts";
import { GenreRoutes } from "./genre.routes.ts";
import { UserRoutes } from "./user.routes.ts";
import { AdminRoutes } from "./admin.routes.ts";
import { PlanRoutes } from "./plan.routes.ts";
import { SubscriptionRoutes } from "./subscription.routes.ts";
import { PlaybackRoutes } from "./playback.routes.ts";
import { WebhookRoutes } from "./webhook.routes.ts";
import { PaymentRoutes } from "./payment.routes.ts";

export class AppRoutes {
    static get router(): Router {
        const router = Router();

        router.get("/v1/health", (_req, res) => {
            res.json({ status: "ok" });
        });
        router.use("/v1/auth", AuthRoutes.router);
        router.use("/v1/titles", TitleRoutes.router);
        router.use("/v1/genres", GenreRoutes.router);
        router.use("/v1/users", UserRoutes.router);
        router.use("/v1/admin", AdminRoutes.router);
        router.use("/v1/plans", PlanRoutes.router);
        router.use("/v1/subscriptions", SubscriptionRoutes.router);
        router.use("/v1/playback", PlaybackRoutes.router);
        router.use("/v1/webhooks", WebhookRoutes.router);
        router.use("/v1/payments", PaymentRoutes.router);


        return router;
    }
}
