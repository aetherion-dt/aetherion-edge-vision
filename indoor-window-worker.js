// Scheduling this optional diagnostic off the main thread keeps the video controls responsive.
import { enumerate } from "./indoor-window-core.js";

self.onmessage = ({ data }) => {
  try {
    const hist = enumerate(data, (n) => self.postMessage({ n }));
    self.postMessage({ hist });
  } catch {
    self.postMessage({ failed: true });
  }
};
