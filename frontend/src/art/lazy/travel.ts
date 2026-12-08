// Built on its own into js/travel.js, which index.html prefetches and U.need("travel") runs.
import { Travel } from "../travel";

Object.assign(window, { Travel });
