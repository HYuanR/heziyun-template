import { createRoot } from "react-dom/client";
import App from "./App";

const host = document.getElementById("example")!;
createRoot(host).render(<App />);
let value = "medium";
const status = document.querySelector("output")!;
let revision = 0;
host.addEventListener("thinking-change", event => {
  revision++;
  value = (event as CustomEvent).detail.value;
  status.textContent = value;
});
document.querySelector<HTMLButtonElement>("button#copy")!.onclick = async () => {
  const task = ++revision;
  try {
    await navigator.clipboard.writeText(value);
    if (task === revision) status.textContent = "已复制 " + value;
  } catch {
    if (task === revision) status.textContent = "复制失败，请手动复制 " + value;
  }
};
