import { useRef, useState } from "react";
import { ActionIcon, Badge, Loader, Text, TextInput, Tooltip } from "@mantine/core";
import { ImagePlus, Star, X } from "lucide-react";
import toast from "react-hot-toast";
import { useUploadProductImagesMutation } from "../../redux/auth/adminApi";

const MAX = 10;
const TYPES = ["image/jpeg", "image/png", "image/webp"];

const css = `
.pd-zone{border:1.5px dashed #c7cbd1;border-radius:12px;padding:16px;text-align:center;cursor:pointer;background:#fafafa;transition:border-color .15s,background .15s,transform .15s}
.pd-zone:hover,.pd-zone[data-over=true]{border-color:#111;background:#f3f4f6}
.pd-zone[data-over=true]{transform:scale(1.01)}
.pd-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(78px,1fr));gap:8px;margin-top:10px}
.pd-thumb{position:relative;aspect-ratio:1/1;border-radius:10px;overflow:hidden;border:1px solid #e5e7eb;background:#f3f4f6;animation:pd-in .25s ease}
.pd-thumb img{width:100%;height:100%;object-fit:cover}
.pd-thumb .pd-x{position:absolute;top:3px;right:3px}
.pd-thumb .pd-cover{position:absolute;left:3px;bottom:3px}
@keyframes pd-in{from{opacity:0;transform:scale(.9)}}
`;

// Drag photos in (or click to browse). Drop many at once: they upload together, the first is the cover photo.
export default function ProductImageDropzone({ workspaceId, images, onChange }) {
  const input = useRef(null);
  const [over, setOver] = useState(false);
  const [upload, { isLoading }] = useUploadProductImagesMutation();
  const [url, setUrl] = useState("");

  const addFiles = async (fileList) => {
    const all = [...fileList];
    const valid = all.filter((file) => TYPES.includes(file.type) && file.size <= 5 * 1024 * 1024);
    if (valid.length < all.length) toast.error("Only JPG, PNG or WEBP images up to 5 MB are accepted.");
    const room = MAX - images.length;
    if (!room) { toast.error(`You can add up to ${MAX} photos.`); return; }
    const batch = valid.slice(0, room);
    if (valid.length > room) toast.error(`Only ${room} more photo(s) fit. Extra files were skipped.`);
    if (!batch.length) return;
    const body = new FormData();
    batch.forEach((file) => body.append("images", file));
    try {
      const result = await upload({ workspaceId, body }).unwrap();
      onChange([...images, ...result.data.urls]);
      if (result.data.failed) toast.error(`${result.data.failed} photo(s) could not be uploaded.`);
    } catch (error) {
      toast.error(error?.data?.message || "The photos could not be uploaded.");
    }
  };

  const addUrl = () => {
    const value = url.trim();
    if (!/^https?:\/\//i.test(value)) { toast.error("Enter a valid image URL."); return; }
    if (images.length < MAX && !images.includes(value)) onChange([...images, value]);
    setUrl("");
  };

  return <div>
    <style>{css}</style>
    <Text size="sm" fw={500} mb={6}>Photos <Text span size="xs" c="dimmed">(first photo is the cover)</Text></Text>
    <div className="pd-zone" data-over={over} role="button" tabIndex={0} aria-label="Add product photos"
      onClick={() => input.current?.click()} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); input.current?.click(); } }}
      onDragOver={(event) => { event.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
      onDrop={(event) => { event.preventDefault(); setOver(false); addFiles(event.dataTransfer.files); }}>
      {isLoading ? <Loader size="sm" color="dark" /> : <ImagePlus size={24} strokeWidth={1.5} />}
      <Text size="sm" fw={500} mt={4}>{isLoading ? "Uploading…" : "Drag and drop photos here"}</Text>
      <Text size="xs" c="dimmed">or click to choose several at once · JPG, PNG, WEBP · up to {MAX} photos, 5 MB each</Text>
      <input ref={input} type="file" accept={TYPES.join(",")} multiple hidden onChange={(event) => { addFiles(event.target.files); event.target.value = ""; }} />
    </div>
    {images.length > 0 && <div className="pd-grid">
      {images.map((src, index) => <div className="pd-thumb" key={src}>
        <img src={src} alt={`Product photo ${index + 1}`} />
        <ActionIcon className="pd-x" size="xs" radius="xl" color="dark" variant="filled" aria-label="Remove photo" onClick={() => onChange(images.filter((item) => item !== src))}><X size={10} /></ActionIcon>
        {index === 0 ? <Badge className="pd-cover" size="xs" color="dark" leftSection={<Star size={8} />}>Cover</Badge>
          : <Tooltip label="Make cover" withArrow><ActionIcon className="pd-cover" size="xs" radius="xl" variant="white" aria-label="Make cover photo" onClick={() => onChange([src, ...images.filter((item) => item !== src)])}><Star size={10} /></ActionIcon></Tooltip>}
      </div>)}
    </div>}
    <TextInput size="xs" mt={8} placeholder="Or paste an image link and press Enter" value={url} onChange={(event) => setUrl(event.currentTarget.value)} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); addUrl(); } }} />
  </div>;
}
