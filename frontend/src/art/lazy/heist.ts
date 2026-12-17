// Built on its own into js/heist.js, which index.html prefetches and U.need("heist") runs.
import { Heist } from "../heist";

Object.assign(window, { Heist });
