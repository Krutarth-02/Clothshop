import { createElement } from "react";
import { assetUrl, iconFor } from "./assistantLook";

// The assistant's face: the workspace's own uploaded image if it has one, otherwise the chosen icon.
export default function AssistantMark({ settings, size = 18 }) {
  if (settings?.logoUrl) {
    return <img src={assetUrl(settings.logoUrl)} alt="" draggable={false} style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "inherit", display: "block" }} />;
  }
  return createElement(iconFor(settings?.icon), { size });
}
