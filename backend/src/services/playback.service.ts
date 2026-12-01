import { Episode, Season, Title, WatchProgress } from "../models/index.ts";
import { PlaybackResponseDto } from "../dtos/playback/PlaybackResponseDto.ts";
import { HttpError } from "../errors/HttpError.ts";

type Video = { titleId: number; episodeId: number | null; videoUrl: string };

export class PlaybackService {
    public async getPlayback(userId: number, titleId: number, episodeId?: number): Promise<PlaybackResponseDto> {
        const video = await this.findVideo(titleId, episodeId);
        const progress = await WatchProgress.findOne({ where: { userId, titleId, episodeId: video.episodeId } });
        return PlaybackResponseDto.create({ ...video, positionSec: progress?.positionSec ?? 0 });
    }

    public async saveProgress(userId: number, titleId: number, episodeId: number | undefined, positionSec: number) {
        const video = await this.findVideo(titleId, episodeId);
        const where = { userId, titleId, episodeId: video.episodeId };

        // MySQL allows repeated rows in a unique key when episode_id is null, so look for the row first
        const progress = await WatchProgress.findOne({ where });
        if (progress) {
            await progress.update({ positionSec });
        } else {
            await WatchProgress.create({ ...where, positionSec });
        }
        return { titleId, episodeId: video.episodeId, positionSec };
    }

    // movies use the video of the title, series need an episode of that same title
    private async findVideo(titleId: number, episodeId?: number): Promise<Video> {
        const title = await Title.findOne({ where: { id: titleId, isActive: true } });
        if (!title) {
            throw new HttpError(404, "We couldn't find this movie or series.");
        }

        if (title.type === "movie") {
            if (!title.videoUrl) {
                throw new HttpError(404, "This movie doesn't have a video yet.");
            }
            return { titleId, episodeId: null, videoUrl: title.videoUrl };
        }

        if (!episodeId) {
            throw new HttpError(400, "Please choose an episode.");
        }
        const episode = await Episode.findOne({
            where: { id: episodeId },
            include: [{ model: Season, where: { titleId }, attributes: [] }],
        });
        if (!episode) {
            throw new HttpError(404, "We couldn't find this episode.");
        }
        return { titleId, episodeId: episode.id, videoUrl: episode.videoUrl };
    }
}
