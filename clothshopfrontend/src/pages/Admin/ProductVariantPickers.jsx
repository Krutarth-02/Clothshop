import { useState } from "react";
import { ActionIcon, ColorInput, Group, Text, TextInput, Tooltip } from "@mantine/core";
import { Check, Plus } from "lucide-react";
import { productColor } from "../../components/product/productOptions";

const SIZES = ["XS", "S", "M", "L", "XL", "XXL", "3XL"];
const NUMBERS = ["28", "30", "32", "34", "36", "38", "40"];

const css = `
.vp-swatch{width:28px;height:28px;border-radius:50%;border:2px solid #fff;box-shadow:0 0 0 1px #d1d5db;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;padding:0;transition:transform .15s,box-shadow .15s}
.vp-swatch:hover{transform:scale(1.12)}
.vp-swatch[aria-pressed=true]{box-shadow:0 0 0 2px #111}
.vp-size{min-width:38px;height:30px;padding:0 10px;border-radius:8px;border:1px solid #d1d5db;background:#fff;color:#111;font-size:13px;cursor:pointer;transition:all .15s}
.vp-size:hover{border-color:#111}
.vp-size[aria-pressed=true]{background:#111;border-color:#111;color:#fff}
`;

const has = (list, value) => list.some((item) => item.toLowerCase() === value.toLowerCase());
const toggle = (list, value) => (has(list, value) ? list.filter((item) => item.toLowerCase() !== value.toLowerCase()) : [...list, value]);

function AddCustom({ placeholder, onAdd }) {
  const [text, setText] = useState("");
  const submit = () => { const value = text.trim(); if (value) { onAdd(value); setText(""); } };
  return <TextInput size="xs" w={150} placeholder={placeholder} value={text} onChange={(event) => setText(event.currentTarget.value)}
    onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); submit(); } }}
    rightSection={<ActionIcon size="xs" variant="subtle" color="dark" onClick={submit} aria-label="Add"><Plus size={12} /></ActionIcon>} />;
}

// Opens a full colour picker (colour area, hue slider and eyedropper); the chosen colour is added as a hex code.
function CustomColor({ onAdd }) {
  const [picked, setPicked] = useState("");
  const [error, setError] = useState("");
  const add = () => {
    const value = picked.trim().toLowerCase();
    if (!value) { setError("Pick a colour first"); return; }
    // Accept a hex code (#abc or #aabbcc) or a colour name the store knows (e.g. "navy").
    if (!productColor(value)) { setError("Not a valid colour"); return; }
    onAdd(value);
    setPicked("");
    setError("");
  };
  return <ColorInput size="xs" w={210} format="hex" value={picked} onChange={(value) => { setPicked(value); setError(""); }} error={error} withEyeDropper closeOnColorSwatchClick={false} popoverProps={{ withinPortal: true, zIndex: 400 }}
    placeholder="Pick any colour, then press +" rightSectionWidth={52}
    onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); add(); } }}
    rightSection={<ActionIcon size="sm" variant="filled" color="dark" radius="xl" onMouseDown={(event) => event.preventDefault()} onClick={add} aria-label="Add this colour"><Plus size={13} /></ActionIcon>} />;
}

// Pick any colour with the colour picker; each one is added as a chip (tap a chip to remove it). Older products keep their colour names.
export function ColorPicker({ value, onChange }) {
  const list = [].concat(value || []);
  return <div>
    <style>{css}</style>
    <Text size="sm" fw={500} mb={6}>Colors</Text>
    <Group gap={6} mt={2}>
      {list.map((name) => <Tooltip key={name} label={`${name} (tap to remove)`} withArrow><button type="button" className="vp-size" aria-pressed="true" onClick={() => onChange(toggle(list, name))}><span style={{ display: "inline-block", width: 10, height: 10, borderRadius: "50%", background: productColor(name) || "#ccc", marginRight: 6, boxShadow: "0 0 0 1px rgba(0,0,0,.2)" }} />{name} ×</button></Tooltip>)}
      <CustomColor onAdd={(name) => !has(list, name) && onChange([...list, name])} />
    </Group>
  </div>;
}

export function SizePicker({ value, onChange }) {
  const list = [].concat(value || []);
  const custom = list.filter((item) => !has(SIZES, item) && !has(NUMBERS, item));
  const chip = (name) => <button key={name} type="button" className="vp-size" aria-pressed={has(list, name)} onClick={() => onChange(toggle(list, name))}>{name}</button>;
  return <div>
    <Text size="sm" fw={500} mb={6}>Sizes</Text>
    <Group gap={6}>{SIZES.map(chip)}</Group>
    <Group gap={6} mt={6}>{NUMBERS.map(chip)}</Group>
    <Group gap={6} mt={8}>
      {custom.map((name) => <button key={name} type="button" className="vp-size" aria-pressed="true" onClick={() => onChange(toggle(list, name))}>{name} ×</button>)}
      <AddCustom placeholder="Other size" onAdd={(name) => !has(list, name) && onChange([...list, name])} />
    </Group>
  </div>;
}
