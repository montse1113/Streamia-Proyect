import { Router } from "express";
import { PaymentController } from "../controllers/payment.controller.ts";
import { PaymentService } from "../services/payment.service.ts";
import { JwtAdapter } from "../adapters/jwt.adapter.ts";
import { authenticate } from "../middlewares/auth.ts";

const paymentController = new PaymentController(new PaymentService());

export class PaymentRoutes {
    static get router(): Router {
        const router = Router();

        router.use(authenticate(new JwtAdapter()));
        router.get("/me", paymentController.mine);

        return router;
    }
}
