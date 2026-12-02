import type { Request, Response } from "express";
import { PlaybackService } from "../services/playback.service.ts";
import type { TokenPayload } from "../adapters/jwt.adapter.ts";

export class PlaybackController {
    constructor(private readonly playbackService: PlaybackService) {}

    public get = async (req: Request, res: Response) => {
        const { id } = res.locals.user as TokenPayload;
        const episodeId = req.query.episodeId ? Number(req.query.episodeId) : undefined;
        const playback = await this.playbackService.getPlayback(id, Number(req.params.titleId), episodeId);
        res.json({ data: playback });
    };

    // the user id always comes from the token, never from the body
    public saveProgress = async (req: Request, res: Response) => {
        const { id } = res.locals.user as TokenPayload;
        const progress = await this.playbackService.saveProgress(
            id,
            Number(req.params.titleId),
            req.body.episodeId ?? undefined,
            req.body.positionSec,
        );
        res.json({ data: progress });
    };
}
