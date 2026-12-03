type PlaybackData = {
    titleId: number;
    episodeId: number | null;
    videoUrl: string;
    positionSec: number;
};

// the only response that includes a video url
export class PlaybackResponseDto {
    private constructor(
        public readonly titleId: number,
        public readonly episodeId: number | null,
        public readonly videoUrl: string,
        public readonly positionSec: number,
    ) {}

    public static create(playback: PlaybackData): PlaybackResponseDto {
        return new PlaybackResponseDto(playback.titleId, playback.episodeId, playback.videoUrl, playback.positionSec);
    }
}
