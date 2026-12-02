import { Router } from "express";
import { PlaybackController } from "../controllers/playback.controller.ts";
import { PlaybackService } from "../services/playback.service.ts";
import { JwtAdapter } from "../adapters/jwt.adapter.ts";
import { authenticate } from "../middlewares/auth.ts";
import { requireActiveSubscription } from "../middlewares/subscription.ts";
import { validate } from "../middlewares/validateData.ts";
import { playbackValidator, progressValidator } from "../validators/playback.ts";

const playbackController = new PlaybackController(new PlaybackService());

export class PlaybackRoutes {
    static get router(): Router {
        const router = Router();

        // first the token (401), then the subscription (403)
        router.use(authenticate(new JwtAdapter()), requireActiveSubscription);
        router.get("/:titleId", playbackValidator, validate, playbackController.get);
        router.put("/:titleId/progress", progressValidator, validate, playbackController.saveProgress);

        return router;
    }
}
