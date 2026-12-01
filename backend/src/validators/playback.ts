import { body, param, query } from "express-validator";

const titleIdRule = param("titleId").isInt({ min: 1 }).withMessage("Please choose a valid movie or series.").toInt();

export const playbackValidator = [
    titleIdRule,
    // only needed for series
    query("episodeId").optional().isInt({ min: 1 }).withMessage("Please choose a valid episode.").toInt(),
];

// the user is taken from the token, the body only has where the video stopped
export const progressValidator = [
    titleIdRule,
    body("episodeId").optional({ values: "null" }).isInt({ min: 1 }).withMessage("Please choose a valid episode.").toInt(),
    body("positionSec").isInt({ min: 0 }).withMessage("The video position must be 0 seconds or more.").toInt(),
];
