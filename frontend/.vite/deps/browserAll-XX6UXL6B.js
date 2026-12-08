import "./chunk-OJWGAVGN.js";
import {
  AccessibilitySystem,
  DOMPipe,
  EventSystem,
  FederatedContainer,
  accessibilityTarget
} from "./chunk-XMZLTCWU.js";
import "./chunk-AKFUZNIA.js";
import "./chunk-XMWZV7WO.js";
import "./chunk-YR2K5HHF.js";
import "./chunk-WFTXXT3R.js";
import "./chunk-AV6K535R.js";
import {
  Container
} from "./chunk-MVSYIVTZ.js";
import {
  extensions
} from "./chunk-FXOSCR33.js";
import "./chunk-5WRI5ZAA.js";

// node_modules/pixi.js/lib/accessibility/init.mjs
extensions.add(AccessibilitySystem);
extensions.mixin(Container, accessibilityTarget);

// node_modules/pixi.js/lib/dom/init.mjs
extensions.add(DOMPipe);

// node_modules/pixi.js/lib/events/init.mjs
extensions.add(EventSystem);
extensions.mixin(Container, FederatedContainer);
//# sourceMappingURL=browserAll-XX6UXL6B.js.map
