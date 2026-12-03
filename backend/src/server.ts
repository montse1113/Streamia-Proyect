import express, { type Express, type Router } from "express";
import helmet from "helmet";
import cors from "cors";
import { errorHandler } from "./middlewares/errorHandler.ts";

type ServerOptions = {
  port: number;
  routes: Router;
  frontendUrl: string;
};

export class Server {
  public readonly app: Express;
  private readonly port: number;

  constructor(options: ServerOptions) {
    this.port = options.port;
    this.app = express();
    //Railway sends the requests through a proxy, this makes req.ip the real client ip for the rate limit
    this.app.set("trust proxy", 1);

    this.app.use(helmet());
    this.app.use(cors({ origin: options.frontendUrl }));
    // the Stripe webhook needs the raw body to check the signature, so it skips express.json()
    this.app.use("/api/v1/webhooks/stripe", express.raw({ type: "application/json" }));
    this.app.use(express.json());
    this.app.use("/api", options.routes);
    //unknown API routes answer JSON instead of the default HTML page
    this.app.use("/api", (_req, res) => {
      res.status(404).json({ message: "We couldn't find what you were looking for." });
    });
    this.app.use(errorHandler);
  }

  public start() {
    this.app.listen(this.port, () => {
      console.log(`server running on port: ${this.port}`);
    });
  }
}