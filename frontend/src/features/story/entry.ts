// Built on its own into js/story.js, which index.html prefetches and U.need("story") runs.
import { story } from "./story";

Object.assign(window, { Story: story });
