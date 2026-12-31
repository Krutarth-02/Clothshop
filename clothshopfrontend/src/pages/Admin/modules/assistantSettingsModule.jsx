import { createElement, useEffect, useMemo, useRef, useState } from "react";
import { ActionIcon, Alert, FileButton, Badge, Button, Group, ScrollArea, SegmentedControl, Select, Slider, Stack, Switch, Text, TextInput, Tooltip } from "@mantine/core";
import { Check, CircleCheck, ImagePlus, Mic, Play, RotateCcw, Save, Sparkles, Square, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import { useGetAssistantSettingsQuery, useRemoveAssistantLogoMutation, useResetAssistantSettingsMutation, useUpdateAssistantSettingsMutation, useUploadAssistantLogoMutation } from "../../../redux/auth/assistantApi";
import { listenOnce, makeWakeFinder } from "../../../hooks/useVoiceAssistant";
import { ModuleBoundary, ModuleHeader, Panel } from "./ui";
import { ACCENT_SWATCHES, ASSISTANT_ICONS, lookVars } from "../../../features/components/assistantLook";
import AssistantMark from "../../../features/components/AssistantMark";

const TRAIN_TIMES = 3; // the phrase has to be heard this many times, like setting up "Hey Siri"
const LANGUAGES = [{ value: "en-IN", label: "English (India)" }, { value: "en-US", label: "English (US)" }, { value: "en-GB", label: "English (UK)" }, { value: "hi-IN", label: "हिन्दी (Hindi)" }];
const STYLES = [
  { id: "siri", title: "Siri style", greeting: "Hey", hint: "“Hey Kiku”" },
  { id: "google", title: "Google style", greeting: "Ok", hint: "“Ok Kiku”" },
  { id: "bixby", title: "Bixby style", greeting: "Hi", hint: "“Hi Kiku”" },
  { id: "custom", title: "My own phrase", greeting: "", hint: "Any 1–4 words" },
];
const cleanPhrase = (value) => String(value || "").toLowerCase().replace(/[^\p{L}\p{M}\s']/gu, " ").replace(/\s+/g, " ").trim();
const wordCount = (value) => cleanPhrase(value).split(" ").filter(Boolean).length;
const speechSupported = typeof window !== "undefined" && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

// Browsers don't say whether a voice is a woman's or a man's, so go by the voice's name.
const FEMALE = /female|woman|zira|heera|hazel|susan|eva\b|samantha|victoria|karen|moira|tessa|fiona|veena|kalpana|neerja|aria|jenny|sonia|libby|natasha|clara|emma|ava\b|michelle|catherine|linda|sara|zoe|joanna|salli|kendra|kimberly|ivy|amy|nicole|raveena|priya|google us english|google \u0939\u093f\u0928\u094d\u0926\u0940|google hindi/i;
const MALE = /\bmale\b|david|mark\b|ravi|prabhat|hemant|george|james|daniel|alex\b|fred\b|guy\b|ryan|thomas|richard|rishi|sean|brian|christopher|eric|roger|steffan|matthew|joey|justin|kevin|aditi_?m|google uk english male/i;
const genderOf = (name) => (FEMALE.test(name) ? "female" : MALE.test(name) ? "male" : "other");

function useVoices(language) {
  const [voices, setVoices] = useState([]);
  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return undefined;
    const load = () => setVoices(window.speechSynthesis.getVoices());
    load();
    window.speechSynthesis.addEventListener?.("voiceschanged", load);
    return () => window.speechSynthesis.removeEventListener?.("voiceschanged", load);
  }, []);
  return useMemo(() => {
    const base = language.split("-")[0];
    const matching = voices.filter((voice) => voice.lang?.toLowerCase().startsWith(base));
    return (matching.length ? matching : voices).map((voice) => ({ value: voice.name, label: `${voice.name} (${voice.lang})`, gender: genderOf(voice.name) }));
  }, [voices, language]);
}

function SetupForm({ workspace, settings }) {
  const [form, setForm] = useState(settings);
  const [phraseSource, setPhraseSource] = useState(settings.style);
  const [save, { isLoading: saving }] = useUpdateAssistantSettingsMutation();
  const [reset, { isLoading: resetting }] = useResetAssistantSettingsMutation();
  const [uploadLogo, { isLoading: uploading }] = useUploadAssistantLogoMutation();
  const [removeLogo, { isLoading: removingLogo }] = useRemoveAssistantLogoMutation();
  const chooseLogo = async (file) => {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) { toast.error("Choose a JPG, PNG or WEBP image."); return; }
    if (file.size > 1024 * 1024) { toast.error("The image must be 1 MB or smaller."); return; }
    const body = new FormData();
    body.append("logo", file);
    try { await uploadLogo({ workspaceId: workspace._id, body }).unwrap(); toast.success("Your design is live."); } catch (error) { toast.error(error?.data?.message || "Could not upload the image."); }
  };
  const clearLogo = async () => { try { await removeLogo(workspace._id).unwrap(); toast.success("Image removed."); } catch (error) { toast.error(error?.data?.message || "Could not remove the image."); } };
  const allVoices = useVoices(form.language);
  const [filter, setFilter] = useState("all"); // all | female | male
  const voices = filter === "all" ? allVoices : allVoices.filter((voice) => voice.gender === filter);
  const [capture, setCapture] = useState({ active: false, heard: "" }); // "say your phrase"
  const [training, setTraining] = useState({ active: false, done: 0, heard: "", message: "" }); // "say it 3 times"
  const stopRef = useRef(null);
  useEffect(() => () => stopRef.current?.(), []);

  const set = (patch) => setForm((previous) => ({ ...previous, ...patch }));
  const name = form.assistantName.trim() || "Kiku";
  const phrase = cleanPhrase(form.wakePhrase);
  const words = wordCount(phrase);
  const phraseError = !words ? "Enter a wake phrase." : words > 4 ? "Use at most 4 words." : phrase.length < 4 ? "A little longer, please." : "";
  const dirty = JSON.stringify({ ...form, wakePhrase: phrase }) !== JSON.stringify({ ...settings, wakePhrase: cleanPhrase(settings.wakePhrase) });

  const pickStyle = (style) => {
    setPhraseSource(style.id);
    setTraining({ active: false, done: 0, heard: "", message: "" });
    set({ style: style.id, ...(style.greeting ? { wakePhrase: `${style.greeting.toLowerCase()} ${name.toLowerCase()}` } : {}) });
  };
  const rename = (value) => {
    const style = STYLES.find((item) => item.id === phraseSource);
    set({ assistantName: value, ...(style?.greeting && value.trim() ? { wakePhrase: `${style.greeting.toLowerCase()} ${value.trim().toLowerCase()}` } : {}) });
  };

  // Step: say the phrase out loud and we write it down
  const startCapture = () => {
    if (capture.active) { stopRef.current?.(); return; }
    setCapture({ active: true, heard: "" });
    stopRef.current = listenOnce({
      lang: form.language,
      onInterim: (text) => setCapture({ active: true, heard: text }),
      onFinal: ([best]) => {
        const spoken = cleanPhrase(best).split(" ").filter(Boolean).slice(0, 4).join(" ");
        if (spoken) { set({ wakePhrase: spoken, style: "custom" }); setPhraseSource("custom"); setTraining({ active: false, done: 0, heard: "", message: "" }); toast.success(`Wake phrase set to “${spoken}”.`); }
      },
      onEnd: () => setCapture((previous) => ({ ...previous, active: false })),
      onError: (message) => toast.error(message),
    });
  };

  // Step: say it 3 times so you know the browser really hears it
  const startTraining = () => {
    if (training.active) { stopRef.current?.(); return; }
    if (phraseError) { toast.error(phraseError); return; }
    const find = makeWakeFinder(phrase);
    let done = training.done >= TRAIN_TIMES ? 0 : training.done;
    setTraining({ active: true, done, heard: "", message: "" });
    const round = () => {
      stopRef.current = listenOnce({
        lang: form.language,
        onInterim: (text) => setTraining((previous) => ({ ...previous, heard: text })),
        onFinal: (alternatives) => {
          const matched = alternatives.find((text) => find(text));
          done = matched ? done + 1 : done;
          setTraining({ active: done < TRAIN_TIMES, done, heard: alternatives[0] || "", message: matched ? "" : `I heard “${alternatives[0] || "…"}”. Say “${phrase}” again.` });
        },
        onEnd: () => { if (done < TRAIN_TIMES && stopRef.current) setTimeout(() => { if (stopRef.current) round(); }, 250); else { stopRef.current = null; setTraining((previous) => ({ ...previous, active: false })); } },
        onError: (message) => { stopRef.current = null; setTraining((previous) => ({ ...previous, active: false, message })); },
      });
    };
    round();
  };
  const stopAll = () => { const stop = stopRef.current; stopRef.current = null; stop?.(); };

  // Plays a sample sentence in a voice. `over` lets a control preview the value it is about to set (before state updates).
  const [playing, setPlaying] = useState("");
  const preview = (over = {}) => {
    if (!("speechSynthesis" in window)) { toast.error("This browser can't speak."); return; }
    const settingsNow = { ...form, ...over };
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(`Hi, I'm ${name}. How can I help with ${workspace.name || "your store"} today?`);
    utterance.lang = settingsNow.language;
    utterance.rate = settingsNow.rate;
    utterance.pitch = settingsNow.pitch;
    const voice = window.speechSynthesis.getVoices().find((item) => item.name === settingsNow.voiceName);
    if (voice) utterance.voice = voice;
    const key = settingsNow.voiceName || "__default";
    utterance.onstart = () => setPlaying(key);
    utterance.onend = () => setPlaying((current) => (current === key ? "" : current));
    utterance.onerror = utterance.onend;
    window.speechSynthesis.speak(utterance);
  };
  useEffect(() => () => { if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel(); }, []);
  const chooseVoice = (voiceName) => { set({ voiceName }); preview({ voiceName }); };
  const pickFilter = (value) => {
    setFilter(value);
    if (value === "all") return;
    const options = allVoices.filter((voice) => voice.gender === value);
    if (options.length && !options.some((voice) => voice.value === form.voiceName)) chooseVoice(options[0].value);
  };
  const girlish = () => { set({ voiceName: "", pitch: 1.4, rate: 1 }); preview({ voiceName: "", pitch: 1.4, rate: 1 }); };

  const submit = async () => {
    if (phraseError) { toast.error(phraseError); return; }
    stopAll();
    try {
      const body = { workspaceId: workspace._id, assistantName: name, style: form.style, wakePhrase: phrase, voiceName: form.voiceName, language: form.language, rate: form.rate, pitch: form.pitch, speakReplies: form.speakReplies, handsFree: form.handsFree, icon: form.icon, accentColor: form.accentColor, position: form.position, welcomeMessage: form.welcomeMessage.trim() };
      const result = await save(body).unwrap();
      toast.success(result.message || "Saved. Your assistant is ready.");
    } catch (error) { toast.error(error?.data?.message || "Could not save the settings."); }
  };
  const restoreDefaults = async () => {
    stopAll();
    try { await reset(workspace._id).unwrap(); toast.success("Assistant removed. Set it up again any time."); } catch (error) { toast.error(error?.data?.message || "Could not reset."); }
  };

  return <Stack gap="lg">
    {!speechSupported && <Alert color="yellow" title="Voice setup needs Chrome or Edge">You can still type a wake phrase below, but speaking it to set it up works only in Chrome or Edge.</Alert>}

    <Panel title="1. Name your assistant and pick how it wakes up" subtitle="This only changes the assistant of this store. Other stores keep their own."
      right={<Badge color={settings.setupCompleted ? "teal" : "gray"} variant="light">{settings.setupCompleted ? "Set up" : "Not set up yet"}</Badge>}>
      <Stack gap="md">
        <TextInput label="Assistant name" description="What you call it, e.g. Kiku, Jarvis, Luna" value={form.assistantName} maxLength={30} onChange={(event) => rename(event.currentTarget.value)} />
        <div>
          <Text size="sm" fw={600} mb={6}>Wake-up style</Text>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: 10 }}>
            {STYLES.map((style) => {
              const selected = phraseSource === style.id;
              return <button key={style.id} type="button" onClick={() => pickStyle(style)} aria-pressed={selected}
                style={{ textAlign: "left", padding: "10px 12px", borderRadius: 10, border: `1.5px solid ${selected ? "#111111" : "#e8e8e8"}`, background: selected ? "#f6f6f6" : "transparent", color: "inherit", font: "inherit", cursor: "pointer" }}>
                <Text size="sm" fw={700}>{style.title}</Text>
                <Text size="xs" c="dimmed">{style.greeting ? `“${style.greeting} ${name}”` : style.hint}</Text>
              </button>;
            })}
          </div>
        </div>
        <TextInput label="Wake phrase (1 to 4 words)" description={`Say this on any page and ${name} wakes up.`} value={form.wakePhrase} error={phraseError || undefined}
          onChange={(event) => { set({ wakePhrase: event.currentTarget.value, style: "custom" }); setPhraseSource("custom"); setTraining({ active: false, done: 0, heard: "", message: "" }); }}
          rightSectionWidth={90} rightSection={<Text size="xs" c={words > 4 ? "red" : "dimmed"}>{words}/4 words</Text>} />
        <Group>
          <Button variant="default" leftSection={capture.active ? <Square size={15} /> : <Mic size={15} />} onClick={startCapture} disabled={!speechSupported || training.active}>
            {capture.active ? "Listening… (click to stop)" : "Say my phrase instead of typing"}
          </Button>
          {capture.active && <Text size="sm" c="dimmed">{capture.heard ? `Heard: “${capture.heard}”` : "Speak now…"}</Text>}
        </Group>
      </Stack>
    </Panel>

    <Panel title="2. Teach it your voice" subtitle={`Say “${phrase || "your phrase"}” ${TRAIN_TIMES} times so you know it hears you, just like setting up Hey Siri.`}>
      <Stack gap="sm">
        <Group gap="xs">
          {Array.from({ length: TRAIN_TIMES }, (_, index) => <div key={index} style={{ display: "grid", placeItems: "center", width: 30, height: 30, borderRadius: "50%", background: index < training.done ? "#16a34a" : "#f1f1f1", color: index < training.done ? "#fff" : "#111111" }}>{index < training.done ? <Check size={16} /> : index + 1}</div>)}
          <Button ml="sm" leftSection={training.active ? <Square size={15} /> : <Mic size={15} />} onClick={startTraining} disabled={!speechSupported || capture.active || Boolean(phraseError)}>
            {training.active ? "Listening… (click to stop)" : training.done >= TRAIN_TIMES ? "Train again" : training.done ? "Continue" : "Start"}
          </Button>
        </Group>
        {training.active && <Text size="sm" c="dimmed">{training.heard ? `Heard: “${training.heard}”` : `Say “${phrase}” now…`}</Text>}
        {training.message && <Text size="sm" c="orange.8">{training.message}</Text>}
        {training.done >= TRAIN_TIMES && <Group gap={6}><CircleCheck size={16} color="#16a34a" /><Text size="sm" c="teal.8" fw={600}>Great, it heard “{phrase}” {TRAIN_TIMES} times.</Text></Group>}
        <Text size="xs" c="dimmed">Optional. If it struggles to hear you, pick a longer or more distinctive phrase.</Text>
      </Stack>
    </Panel>

    <Panel title="3. Choose its voice" subtitle="The voices come from your browser and device.">
      <Stack gap="md">
        <Group grow align="flex-start">
          <Select label="Language" data={LANGUAGES} value={form.language} allowDeselect={false} onChange={(value) => { if (value) { set({ language: value, voiceName: "" }); preview({ language: value, voiceName: "" }); } }} />
        </Group>
        <div>
          <Text size="sm" fw={600} mb={2}>Voice</Text>
          <Text size="xs" c="dimmed" mb={8}>Click a voice to pick it and hear it. Use ▶ to hear one without choosing it.</Text>
          <SegmentedControl size="xs" mb={8} value={filter} onChange={pickFilter} data={[{ value: "all", label: "All voices" }, { value: "female", label: `Girl (${allVoices.filter((v) => v.gender === "female").length})` }, { value: "male", label: `Boy (${allVoices.filter((v) => v.gender === "male").length})` }]} />
          {voices.length ? <ScrollArea.Autosize mah={230} type="auto" style={{ border: "1px solid #e8e8e8", borderRadius: 10 }}>
            {[{ value: "", label: "Best match for the language (default)" }, ...voices].map((voice) => {
              const selected = (form.voiceName || "") === voice.value;
              const isPlaying = playing === (voice.value || "__default");
              return <div key={voice.value || "default"} role="button" tabIndex={0} aria-pressed={selected} onClick={() => chooseVoice(voice.value)}
                onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); chooseVoice(voice.value); } }}
                style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 12px", cursor: "pointer", background: selected ? "#f6f6f6" : undefined, borderBottom: "1px solid #f5f5f5" }}>
                <div style={{ width: 16, height: 16, borderRadius: "50%", border: `2px solid ${selected ? "#111111" : "#cecece"}`, background: selected ? "radial-gradient(#111111 45%, transparent 50%)" : "transparent", flex: "none" }} />
                <Text size="sm" fw={selected ? 700 : 500} style={{ flex: 1, minWidth: 0 }} lineClamp={1}>{voice.label}</Text>
                {voice.gender && voice.gender !== "other" && <Badge size="xs" variant="outline" color={voice.gender === "female" ? "pink" : "blue"}>{voice.gender === "female" ? "Girl" : "Boy"}</Badge>}
                {isPlaying && <Badge size="xs" variant="light">Playing…</Badge>}
                <Tooltip label="Hear this voice"><ActionIcon variant="subtle" aria-label={`Hear ${voice.label}`} onClick={(event) => { event.stopPropagation(); preview({ voiceName: voice.value }); }}><Play size={15} /></ActionIcon></Tooltip>
              </div>;
            })}
          </ScrollArea.Autosize> : filter === "female" && allVoices.length ? <Alert color="blue" variant="light" title="This device has no girl voice for this language">
              <Text size="sm" mb={8}>Try another language above, or make the default voice sound higher and lighter.</Text>
              <Button size="xs" variant="light" onClick={girlish}>Make it sound like a girl</Button>
            </Alert> : <Text size="sm" c="dimmed">No voices were found on this device. Chrome and Edge on Windows normally include several.</Text>}
        </div>
        <Group grow align="flex-start">
          <div><Text size="sm" fw={600} mb={6}>Speaking speed · {form.rate.toFixed(1)}×</Text><Slider min={0.5} max={1.5} step={0.1} value={form.rate} onChange={(rate) => set({ rate })} onChangeEnd={(rate) => preview({ rate })} marks={[{ value: 1, label: "Normal" }]} /></div>
          <div><Text size="sm" fw={600} mb={6}>Pitch · {form.pitch.toFixed(1)}</Text><Slider min={0.5} max={1.8} step={0.1} value={form.pitch} onChange={(pitch) => set({ pitch })} onChangeEnd={(pitch) => preview({ pitch })} marks={[{ value: 1, label: "Normal" }]} /></div>
        </Group>
        <div><Button variant="light" leftSection={<Play size={15} />} onClick={() => preview()}>Hear {name}</Button></div>
      </Stack>
    </Panel>

    <Panel title="4. Look and feel" subtitle="Make the assistant match your brand: pick an icon or upload your own design.">
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(260px,1fr))", gap: 22 }}>
        <Stack gap="md">
          <div>
            <Text size="sm" fw={600} mb={6}>Icon</Text>
            <Group gap={8}>
              {Object.entries(ASSISTANT_ICONS).map(([key, item]) => <Tooltip key={key} label={item.label}>
                <button type="button" aria-label={item.label} aria-pressed={form.icon === key} onClick={() => set({ icon: key })}
                  style={{ display: "grid", placeItems: "center", width: 42, height: 42, borderRadius: 11, cursor: "pointer", border: `2px solid ${form.icon === key ? form.accentColor : "#e8e8e8"}`, background: form.icon === key ? form.accentColor : "transparent", color: form.icon === key ? "#fff" : "inherit" }}>
                  {createElement(item.icon, { size: 19 })}
                </button>
              </Tooltip>)}
            </Group>
          </div>
          <div>
            <Text size="sm" fw={600} mb={2}>Your own design</Text>
            <Text size="xs" c="dimmed" mb={8}>Upload your logo or mascot (JPG, PNG or WEBP, up to 1 MB, square works best). It replaces the icon above. It is saved at once.</Text>
            <Group gap="sm">
              <FileButton onChange={chooseLogo} accept="image/png,image/jpeg,image/webp">{(props) => <Button variant="default" size="xs" leftSection={<ImagePlus size={15} />} loading={uploading} {...props}>{settings.logoUrl ? "Change image" : "Upload image"}</Button>}</FileButton>
              {settings.logoUrl && <Button variant="subtle" color="red" size="xs" leftSection={<Trash2 size={14} />} onClick={clearLogo} loading={removingLogo}>Remove</Button>}
            </Group>
          </div>
          <div>
            <Text size="sm" fw={600} mb={6}>Colour</Text>
            <Group gap={8} align="center">
              {ACCENT_SWATCHES.map((color) => <button key={color} type="button" aria-label={`Colour ${color}`} aria-pressed={form.accentColor === color} onClick={() => set({ accentColor: color })}
                style={{ width: 28, height: 28, borderRadius: "50%", background: color, cursor: "pointer", border: form.accentColor === color ? "3px solid #111111" : "2px solid #fff", boxShadow: "0 0 0 1px #dadada" }} />)}
              <input type="color" aria-label="Custom colour" value={form.accentColor} onChange={(event) => set({ accentColor: event.target.value })} style={{ width: 32, height: 32, padding: 0, border: 0, background: "none", cursor: "pointer" }} />
            </Group>
          </div>
          <div>
            <Text size="sm" fw={600} mb={6}>Button position</Text>
            <SegmentedControl value={form.position} onChange={(position) => set({ position })} data={[{ value: "left", label: "Bottom left" }, { value: "right", label: "Bottom right" }]} />
          </div>
          <TextInput label="Welcome message" description="The heading in an empty chat. Leave empty for the default." placeholder={`How can I help with ${workspace.name || "your store"}?`} value={form.welcomeMessage} maxLength={120} onChange={(event) => set({ welcomeMessage: event.currentTarget.value })} />
        </Stack>
        <div style={{ ...lookVars(form), position: "relative", minHeight: 190, border: "1px dashed #cecece", borderRadius: 12, background: "#fcfcfc", overflow: "hidden" }} aria-label="Preview">
          <Text size="xs" c="dimmed" p="xs">Preview</Text>
          <div style={{ display: "flex", alignItems: "center", gap: 10, margin: "4px 14px", padding: 10, background: "#fff", border: "1px solid #e8e8e8", borderRadius: 12 }}>
            <span style={{ display: "grid", placeItems: "center", overflow: "hidden", width: 34, height: 34, borderRadius: 10, background: "linear-gradient(135deg,var(--ai-accent-2),var(--ai-accent))", color: "#fff" }}><AssistantMark settings={{ ...form, logoUrl: settings.logoUrl }} size={18} /></span>
            <div><Text size="sm" fw={700} lh={1.2}>{name}</Text><Text size="xs" c="dimmed">Read-only insights for {workspace.name || "your store"}</Text></div>
          </div>
          <div style={{ margin: "10px 14px 0", padding: "8px 12px", width: "fit-content", maxWidth: "80%", marginLeft: "auto", borderRadius: 14, borderTopRightRadius: 4, background: "var(--ai-accent)", color: "#fff", fontSize: 13 }}>Show my low stock</div>
          <div style={{ position: "absolute", bottom: 14, [form.position === "left" ? "left" : "right"]: 14, display: "grid", placeItems: "center", overflow: "hidden", width: 48, height: 48, borderRadius: "50%", background: "linear-gradient(135deg,var(--ai-accent-2),var(--ai-accent))", color: "#fff", boxShadow: "0 8px 20px color-mix(in srgb,var(--ai-accent) 40%,transparent)" }}><AssistantMark settings={{ ...form, logoUrl: settings.logoUrl }} size={22} /></div>
        </div>
      </div>
    </Panel>

    <Panel title="5. Behaviour">
      <Stack gap="sm">
        <Switch label="Listen for the wake phrase when the admin opens" description="Hands-free, no clicking. The browser asks for the microphone the first time." checked={form.handsFree} onChange={(event) => set({ handsFree: event.currentTarget.checked })} />
        <Switch label="Read answers aloud" description="Answers asked by voice are always read aloud." checked={form.speakReplies} onChange={(event) => set({ speakReplies: event.currentTarget.checked })} />
      </Stack>
    </Panel>

    <Group justify="space-between">
      <Button variant="subtle" color="red" leftSection={<RotateCcw size={15} />} onClick={restoreDefaults} loading={resetting} disabled={!settings.setupCompleted}>Remove assistant</Button>
      <Button leftSection={settings.setupCompleted ? <Save size={16} /> : <Sparkles size={16} />} onClick={submit} loading={saving} disabled={Boolean(phraseError) || (settings.setupCompleted && !dirty)}>
        {settings.setupCompleted ? "Save changes" : "Finish setup and show my assistant"}
      </Button>
    </Group>
  </Stack>;
}

export function AssistantSettings({ workspace }) {
  const { data: response, isLoading, isError, refetch } = useGetAssistantSettingsQuery(workspace._id);
  const settings = response?.data;
  return <ModuleBoundary data={{ loading: isLoading, error: isError, refetch }}>
    <ModuleHeader eyebrow="AI Management" title="AI Settings" subtitle="Give your assistant a name, a wake phrase and a voice. It appears on every admin page once you finish setup." />
    {settings && <SetupForm key={`${workspace._id}-${settings.setupCompleted}-${response?.data?.wakePhrase}`} workspace={workspace} settings={settings} />}
  </ModuleBoundary>;
}
