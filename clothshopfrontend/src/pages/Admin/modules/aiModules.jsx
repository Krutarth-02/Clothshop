import { createElement, useMemo } from "react";
import { Alert, Badge, Button, Group, Progress, Text } from "@mantine/core";
import { Bot, Clock, Frown, MessageSquareText, Smile, Sparkles, Star } from "lucide-react";
import toast from "react-hot-toast";
import { useAnalyzeWorkspaceReviewsMutation } from "../../../redux/auth/adminApi";
import { useGetAssistantAnalyticsQuery } from "../../../redux/auth/aiApi";
import LoadingState from "../../../components/common/Loader";
import ErrorAlert from "../../../components/common/ErrorAlert";
import { useWorkspaceData } from "./helpers";
import { DataTable, Empty, ModuleBoundary, ModuleHeader, Panel, StatGrid } from "./ui";
import { useT } from "../../../i18n/i18n";

const TONES = { positive: "#16a34a", neutral: "#9ca3af", negative: "#dc2626" };
// The backend stores an AI sentiment per review. Older reviews without one fall back to their star rating.
const sentimentOf = (review) => review.sentiment || (review.rating >= 4 ? "positive" : review.rating === 3 ? "neutral" : "negative");

const css = `
.ai-an-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:14px}
.ai-an-donut circle.seg{transition:stroke-dasharray .8s cubic-bezier(.2,.8,.2,1);animation:ai-an-draw .9s cubic-bezier(.2,.8,.2,1) both}
.ai-an-bar{transform-origin:left center;animation:ai-an-grow .7s cubic-bezier(.2,.8,.2,1) both;animation-delay:calc(var(--i)*70ms)}
.ai-an-col{transform-origin:bottom;animation:ai-an-rise .7s cubic-bezier(.2,.8,.2,1) both;animation-delay:calc(var(--i)*60ms)}
.ai-an-attn{padding:12px;border:1px solid #fecaca;border-radius:12px;background:#fff7f7}
.ai-an-legend{display:flex;flex-wrap:wrap;gap:14px;margin-top:8px}
.ai-an-legend span{display:inline-flex;align-items:center;gap:6px;font-size:12px;color:#6b7280}
.ai-an-legend i{width:9px;height:9px;border-radius:50%}
@keyframes ai-an-draw{from{stroke-dasharray:0 1000}}
@keyframes ai-an-grow{from{transform:scaleX(0)}to{transform:none}}
@keyframes ai-an-rise{from{transform:scaleY(0)}to{transform:none}}
@media (prefers-reduced-motion:reduce){.ai-an-donut circle.seg,.ai-an-bar,.ai-an-col{animation:none}}
`;

function Donut({ counts, total }) {
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;
  return (
    <svg className="ai-an-donut" viewBox="0 0 140 140" width="150" height="150" role="img" aria-label={`Positive ${counts.positive}, neutral ${counts.neutral}, negative ${counts.negative}`}>
      <circle cx="70" cy="70" r={radius} fill="none" stroke="#f3f4f6" strokeWidth="16" />
      {["positive", "neutral", "negative"].map((key) => {
        const length = total ? (counts[key] / total) * circumference : 0;
        const circle = <circle key={key} className="seg" cx="70" cy="70" r={radius} fill="none" stroke={TONES[key]} strokeWidth="16" strokeDasharray={`${length} ${circumference - length}`} strokeDashoffset={-offset} transform="rotate(-90 70 70)" />;
        offset += length;
        return circle;
      })}
      <text x="70" y="68" textAnchor="middle" fontSize="24" fontWeight="700" fill="currentColor">{total}</text>
      <text x="70" y="86" textAnchor="middle" fontSize="10" fill="#9ca3af">reviews</text>
    </svg>
  );
}

function Legend({ counts, total, t }) {
  return <div className="ai-an-legend">{["positive", "neutral", "negative"].map((key) => <span key={key}><i style={{ background: TONES[key] }} />{t(key[0].toUpperCase() + key.slice(1))} · {counts[key]}{total ? ` (${Math.round((counts[key] / total) * 100)}%)` : ""}</span>)}</div>;
}

function RatingBars({ reviews }) {
  const max = Math.max(1, ...[1, 2, 3, 4, 5].map((star) => reviews.filter((r) => r.rating === star).length));
  return (
    <div style={{ display: "grid", gap: 8 }}>
      {[5, 4, 3, 2, 1].map((star, index) => {
        const count = reviews.filter((r) => r.rating === star).length;
        return (
          <div key={star} style={{ display: "grid", gridTemplateColumns: "32px 1fr 32px", alignItems: "center", gap: 8 }}>
            <Text size="xs" c="dimmed">{star} ★</Text>
            <div style={{ height: 10, borderRadius: 6, background: "#f3f4f6", overflow: "hidden" }}><div className="ai-an-bar" style={{ "--i": index, width: `${(count / max) * 100}%`, height: "100%", borderRadius: 6, background: star >= 4 ? TONES.positive : star === 3 ? TONES.neutral : TONES.negative }} /></div>
            <Text size="xs" ta="right">{count}</Text>
          </div>
        );
      })}
    </div>
  );
}

// Last 6 months, one stacked column per month: positive / neutral / negative.
function TrendChart({ reviews }) {
  const months = useMemo(() => {
    const now = new Date();
    const list = Array.from({ length: 6 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
      return { key: `${d.getFullYear()}-${d.getMonth()}`, label: d.toLocaleDateString("en-IN", { month: "short" }), positive: 0, neutral: 0, negative: 0 };
    });
    for (const review of reviews) {
      const d = new Date(review.createdAt);
      const slot = list.find((item) => item.key === `${d.getFullYear()}-${d.getMonth()}`);
      if (slot) slot[sentimentOf(review)] += 1;
    }
    return list;
  }, [reviews]);
  const max = Math.max(1, ...months.map((m) => m.positive + m.neutral + m.negative));
  const width = 330, height = 160, base = 140, colWidth = 28, step = width / months.length;
  return (
    <svg viewBox={`0 0 ${width} ${height}`} width="100%" role="img" aria-label="Review sentiment by month" style={{ display: "block", overflow: "visible" }}>
      {[0.5, 1].map((fraction) => <line key={fraction} x1="0" x2={width} y1={base - fraction * 120} y2={base - fraction * 120} stroke="#eceef2" />)}
      {months.map((month, index) => {
        let y = base;
        const x = index * step + (step - colWidth) / 2;
        return (
          <g key={month.key}>
            {["negative", "neutral", "positive"].map((key) => {
              const h = (month[key] / max) * 120;
              y -= h;
              return h ? <rect key={key} className="ai-an-col" style={{ "--i": index }} x={x} y={y} width={colWidth} height={h} rx="3" fill={TONES[key]} /> : null;
            })}
            <text x={x + colWidth / 2} y={base + 16} textAnchor="middle" fontSize="10" fill="#9ca3af">{month.label}</text>
          </g>
        );
      })}
    </svg>
  );
}

// ---------- AI assistant activity (conversations saved by the admin assistant) ----------
const timeText = (value) => new Date(value).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });

function ActivityChart({ perDay }) {
  const max = Math.max(1, ...perDay.map((day) => day.count));
  const width = 420, height = 150, base = 128, step = width / perDay.length, colWidth = 18;
  return (
    <svg viewBox={`0 0 ${width} ${height}`} width="100%" role="img" aria-label="Questions asked per day" style={{ display: "block", overflow: "visible" }}>
      {[0.5, 1].map((fraction) => <line key={fraction} x1="0" x2={width} y1={base - fraction * 110} y2={base - fraction * 110} stroke="#eceef2" />)}
      {perDay.map((day, index) => {
        const h = (day.count / max) * 110;
        const x = index * step + (step - colWidth) / 2;
        const label = new Date(`${day.date}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric" });
        return (
          <g key={day.date}>
            <rect className="ai-an-col" style={{ "--i": index }} x={x} y={base - Math.max(h, day.count ? 3 : 0)} width={colWidth} height={Math.max(h, day.count ? 3 : 0)} rx="4" fill="#111"><title>{`${day.date}: ${day.count}`}</title></rect>
            {day.count > 0 && <text x={x + colWidth / 2} y={base - h - 5} textAnchor="middle" fontSize="10" fill="#6b7280">{day.count}</text>}
            <text x={x + colWidth / 2} y={base + 15} textAnchor="middle" fontSize="9" fill="#9ca3af">{label}</text>
          </g>
        );
      })}
    </svg>
  );
}

function HoursChart({ hours }) {
  const max = Math.max(1, ...hours);
  return (
    <div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(24,1fr)", gap: 3, alignItems: "end", height: 70 }}>
        {hours.map((count, hour) => <div key={hour} title={`${hour}:00 · ${count}`} className="ai-an-col" style={{ "--i": hour / 2, height: `${Math.max(4, (count / max) * 100)}%`, borderRadius: 3, background: count ? "#111" : "#e5e7eb" }} />)}
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4 }}><Text size="10px" c="dimmed">12 am</Text><Text size="10px" c="dimmed">12 pm</Text><Text size="10px" c="dimmed">11 pm</Text></div>
    </div>
  );
}

export function AssistantActivity({ workspace }) {
  const t = useT();
  const query = useGetAssistantAnalyticsQuery(workspace._id, { refetchOnMountOrArgChange: true, pollingInterval: 30000 });
  if (query.isLoading) return <LoadingState label="Loading assistant activity" />;
  if (query.isError) return <ErrorAlert title="Assistant activity could not load" onRetry={query.refetch} />;
  const data = query.data?.data;
  const busiest = data.hours.indexOf(Math.max(...data.hours));
  return <>
    <style>{css}</style>
    <StatGrid stats={[
      { label: "Conversations", value: data.conversations, note: `Last ${data.days} days`, tone: "blue", icon: MessageSquareText },
      { label: "Questions asked", value: data.questions, note: `${data.avgPerConversation} per conversation`, tone: "sage", icon: Bot },
      { label: "All-time conversations", value: data.allTimeConversations, note: "Since you set up the assistant", tone: "peach", icon: Sparkles },
      { label: "Busiest hour", value: data.questions ? `${busiest % 12 || 12} ${busiest < 12 ? "am" : "pm"}` : "—", note: "When you ask the most", tone: "rose", icon: Clock },
    ]} />
    {data.questions === 0 ? <Panel title={t("Assistant activity")}><Empty title={t("No assistant activity yet")} detail={t("Ask your assistant a question and it shows up here within a few seconds.")} /></Panel> : <>
      <div className="ai-an-grid">
        <Panel title={t("Questions per day (last 14 days)")}><ActivityChart perDay={data.perDay} /></Panel>
        <Panel title={t("Busy hours")}><HoursChart hours={data.hours} /></Panel>
      </div>
      <div className="ai-an-grid">
        <Panel title={t("What you ask about")}>
          {data.topWords.length ? <Group gap="xs">{data.topWords.map((item) => <Badge key={item.word} variant="light" color="dark" size="lg">{item.word} · {item.count}</Badge>)}</Group> : <Text size="sm" c="dimmed">{t("Not enough questions yet.")}</Text>}
        </Panel>
        <Panel title={t("Recent questions")}>
          <div style={{ display: "grid", gap: 8 }}>{data.recent.map((item) => <div key={item.at + item.question} style={{ display: "flex", justifyContent: "space-between", gap: 12 }}><Text size="sm" lineClamp={1}>{item.question}</Text><Text size="xs" c="dimmed" style={{ whiteSpace: "nowrap" }}>{timeText(item.at)}</Text></div>)}</div>
        </Panel>
      </div>
    </>}
  </>;
}

export function AIDashboard({ workspace }) {
  return <>
    <ModuleHeader eyebrow="AI Management" title="AI Dashboard" subtitle="How your AI assistant is being used. It updates by itself." />
    <AssistantActivity workspace={workspace} />
  </>;
}

export function AIReviewAnalysis({ workspace }) {
  const t = useT();
  const data = useWorkspaceData(workspace, ["reviews"]);
  const reviews = data.reviews;
  const [analyze, { isLoading: analysing }] = useAnalyzeWorkspaceReviewsMutation();

  const stats = useMemo(() => {
    const counts = { positive: 0, neutral: 0, negative: 0 };
    reviews.forEach((review) => { counts[sentimentOf(review)] += 1; });
    const average = reviews.length ? reviews.reduce((sum, r) => sum + (Number(r.rating) || 0), 0) / reviews.length : 0;
    const analysed = reviews.filter((review) => review.sentiment).length;
    const byProduct = new Map();
    for (const review of reviews) {
      const key = String(review.product?._id || review.product || "unknown");
      const entry = byProduct.get(key) || { _id: key, name: review.product?.name || "Product", count: 0, total: 0, positive: 0 };
      entry.count += 1; entry.total += Number(review.rating) || 0; if (sentimentOf(review) === "positive") entry.positive += 1;
      byProduct.set(key, entry);
    }
    const products = [...byProduct.values()].map((item) => ({ ...item, average: item.total / item.count, positivePct: Math.round((item.positive / item.count) * 100) }));
    const attention = reviews.filter((review) => sentimentOf(review) === "negative").slice(0, 4);
    return { counts, average, analysed, products, attention };
  }, [reviews]);

  const unscored = reviews.length - stats.analysed;
  const runAnalysis = async () => {
    try {
      const result = await analyze(workspace._id).unwrap();
      data.refetch();
      toast.success(t("{n} review(s) analysed by OpenAI", { n: result.analysed }));
    } catch (error) {
      toast.error(error?.data?.message || "The AI analysis could not run.");
    }
  };

  return <ModuleBoundary data={data}>
    <style>{css}</style>
    <ModuleHeader eyebrow="AI Management" title="AI Review Analysis" subtitle="What customers feel about your products, worked out from their reviews." actions={<Badge variant="light" color="dark" size="lg" leftSection={createElement(Sparkles, { size: 12 })}>{t("Analysed by OpenAI")}</Badge>} />
    <AssistantActivity workspace={workspace} />
    {reviews.length > 0 && <Alert variant="light" color={unscored ? "yellow" : "green"} mb="md" icon={createElement(Sparkles, { size: 16 })}>
      <Group justify="space-between" wrap="nowrap" gap="md">
        <div style={{ flex: 1, minWidth: 0 }}>
          <Text size="sm" fw={600}>{t("{done} of {total} reviews scored by OpenAI", { done: stats.analysed, total: reviews.length })}</Text>
          <Progress value={(stats.analysed / reviews.length) * 100} color="dark" size="sm" mt={6} />
          {unscored > 0 && <Text size="xs" c="dimmed" mt={6}>{t("The other reviews are shown using their star rating until you run the AI analysis.")}</Text>}
        </div>
        {unscored > 0 && <Button size="xs" radius="xl" color="dark" loading={analysing} onClick={runAnalysis} leftSection={createElement(Sparkles, { size: 13 })}>{t("Run AI analysis")}</Button>}
      </Group>
    </Alert>}
    <StatGrid stats={[
      { label: "Reviews analysed", value: reviews.length, note: `${stats.analysed} scored by AI`, tone: "blue", icon: MessageSquareText },
      { label: "Average rating", value: stats.average ? stats.average.toFixed(1) : "—", note: "Out of 5", tone: "peach", icon: Star },
      { label: "Positive", value: reviews.length ? `${Math.round((stats.counts.positive / reviews.length) * 100)}%` : "—", note: `${stats.counts.positive} reviews`, tone: "sage", icon: Smile },
      { label: "Needs attention", value: stats.counts.negative, note: "Negative reviews", tone: "rose", icon: Frown },
    ]} />

    {reviews.length === 0 ? <Panel title={t("AI analysis")}><Empty title={t("No reviews to analyse yet")} detail={t("Graphs appear here as soon as customers review your products.")} /></Panel> : <>
      <div className="ai-an-grid">
        <Panel title={t("Sentiment")}>
          <Group justify="center" gap="lg" wrap="wrap"><Donut counts={stats.counts} total={reviews.length} /><div><Legend counts={stats.counts} total={reviews.length} t={t} /></div></Group>
        </Panel>
        <Panel title={t("Rating distribution")}><RatingBars reviews={reviews} /></Panel>
        <Panel title={t("Sentiment by month")}>
          <TrendChart reviews={reviews} />
          <Legend counts={stats.counts} total={reviews.length} t={t} />
        </Panel>
      </div>

      {stats.attention.length > 0 && <Panel title={t("What needs attention")} right={<Badge variant="light" color="red" leftSection={createElement(Sparkles, { size: 11 })}>{t("AI summary")}</Badge>}>
        <div style={{ display: "grid", gap: 10 }}>
          {stats.attention.map((review) => (
            <div className="ai-an-attn" key={review._id}>
              <Text size="sm" fw={600}>{review.product?.name || "Product"} · {review.rating}★</Text>
              <Text size="sm" c="dimmed">{review.sentimentSummary || review.comment}</Text>
            </div>
          ))}
        </div>
      </Panel>}

      <Panel title={t("By product")}>
        <DataTable exportName="review-analysis" searchPlaceholder={t("Search products")} rows={stats.products} columns={[
          { key: "name", label: t("Product"), value: (p) => p.name, sortable: true },
          { key: "count", label: t("Reviews"), value: (p) => p.count, sortable: true },
          { key: "avg", label: t("Average rating"), value: (p) => Number(p.average.toFixed(2)), sortable: true, render: (p) => `${p.average.toFixed(1)} ★` },
          { key: "pos", label: t("Positive"), value: (p) => p.positivePct, sortable: true, render: (p) => <Badge variant="light" color={p.positivePct >= 70 ? "green" : p.positivePct >= 40 ? "yellow" : "red"} size="sm">{p.positivePct}%</Badge> },
        ]} />
      </Panel>
    </>}
  </ModuleBoundary>;
}

