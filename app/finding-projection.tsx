import { useCallback, useEffect, useRef, useState, useMemo } from "react";
import { Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Atlas, View } from "./anatomy";
import { decodeModelResponse } from "./model-download";
import { findingScene } from "./model-finding";
import {
  ANSWER_BADGE,
  CHOSEN_BADGE,
  badgeColor,
  candidateColor,
  paintFrame,
  pickAt,
  placeLabels,
  renderAlone,
  renderFrame,
  viewYaw,
  type Camera,
  type Frame,
  type Label,
  type RenderMesh,
} from "./finding-render";

const VIEWS: [View, string][] = [["front", "Ön"], ["back", "Arka"], ["side", "Yan"]];
const ZOOMS = [1, 1.6, 2.5];
const turn = (yaw: number) => Math.atan2(Math.sin(yaw), Math.cos(yaw));
const sameDirection = (a: number, b: number) => Math.abs(turn(a - b)) < 0.02;
const cache = new Map<string, Promise<ArrayBuffer>>(),cacheBytes=new Map<string,number>();
export default function FindingProjection({
  atlas,
  id,
  disabled,
  onPick,
  selectedId,
  reveal = false,
  reference = false,
}: {
  atlas: Atlas;
  id: string;
  disabled: boolean;
  selectedId?: string;
  onPick?: (id: string) => void;
  reveal?: boolean;
  reference?: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null),
    shown = useRef<{ frame: Frame; labels: Label[]; badge: number } | null>(null),
    drag = useRef<{ x: number; y: number; from: Camera; moved: boolean } | null>(null),
    [meshes, setMeshes] = useState<RenderMesh[]>([]),
    [camera, setCamera] = useState<Camera>({ yaw: 0, zoom: 1, pan: 0 }),
    [moving, setMoving] = useState(false),
    [size, setSize] = useState({ width: 0, height: 0 }),
    [hidden, setHidden] = useState(""),
    [preview, setPreview] = useState(""),
    [error, setError] = useState(""),
    [attempt, setAttempt] = useState(0),
    [localSelected, setSelected] = useState("");
  const selected = selectedId ?? localSelected;
  const study = useMemo(() => findingScene(atlas, id), [atlas, id]);
  const side = study?.question.side;
  useEffect(() => {
    let active = true;
    setMeshes([]);
    setError("");
    setSelected("");
    const scene = study;
    if (!scene) {
      setError("Bu yapı için seçilebilir kaynak geometrisi bulunamadı.");
      return;
    }
    setPreview("");
    setCamera({ yaw: viewYaw(scene.view, scene.question.side), zoom: 1, pan: 0 });
    const load = async () => {
      const chunks = await Promise.all(
        [...new Set(scene.parts.map((p) => p.chunk))].map(async (i) => {
          const c = atlas.chunks[i],
            key = c.url + ":" + c.bytes;
          let task = cache.get(key);
          if (!task) {
            task = fetch(c.gzip ?? c.url).then((r) => decodeModelResponse(r, c.bytes, !!c.gzip));
            cache.set(key, task);cacheBytes.set(key,c.bytes);while(cache.size>1&&[...cacheBytes.values()].reduce((a,b)=>a+b,0)>24*1024*1024){const old=cache.keys().next().value!;cache.delete(old);cacheBytes.delete(old);}
            task.catch(() => {cache.delete(key);cacheBytes.delete(key);});
          }
          return [i, await task] as const;
        }),
      );
      if (!active) return;
      const buffers = new Map(chunks);
      setMeshes(
        scene.parts.map((part) => ({
          part,
          positions: new Float32Array(
            buffers.get(part.chunk)!,
            part.positions,
            part.vertexCount * 3,
          ),
          normals: new Int16Array(buffers.get(part.chunk)!, part.normals, part.vertexCount * 3),
          indices: new Uint32Array(buffers.get(part.chunk)!, part.indices, part.indexCount),
        })),
      );
    };
    void load().catch(() => {
      if (active) setError("Model yüklenemedi. Bağlantını kontrol edip yeniden dene.");
    });
    return () => {
      active = false;
    };
  }, [atlas, study, attempt]);
  const loaded = meshes.length > 0;
  useEffect(() => {
    const el = canvas.current;
    if (!el || !loaded) return;
    const measure = () =>
      setSize((old) =>
        old.width === el.clientWidth && old.height === el.clientHeight
          ? old
          : { width: el.clientWidth, height: el.clientHeight },
      );
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, [loaded]);

  useEffect(() => {
    const el = canvas.current,
      ctx = el?.getContext("2d");
    if (!el || !ctx || !study || !loaded || !size.width || !size.height) return;
    const { width, height } = size,
      { candidateIds, targetIds } = study,
      sharp = 2,
      scale = moving ? 1 : sharp,
      answers = reveal || reference ? targetIds : [];
    const total = meshes.filter((m) => candidateIds.includes(m.part.id)).length,
      badge = Math.min(13, Math.max(8, (height - 8) / Math.max(1, Math.ceil(total / 2)) / 2 - 1)),
      margin = reference ? 24 : badge * 2 + 14;
    const frame = renderFrame(
      meshes,
      candidateIds,
      camera,
      width,
      height,
      scale,
      margin,
      !moving,
    );
    const raisedIds = preview ? [preview] : answers.length ? answers : selected ? [selected] : [];
    const pixels = paintFrame(frame, {
      plain: reference,
      chosen: selected || preview,
      answers,
      raised: raisedIds.length ? renderAlone(frame, raisedIds, camera, margin) : undefined,
    });
    if (el.width !== width * sharp || el.height !== height * sharp) {
      el.width = width * sharp;
      el.height = height * sharp;
    }
    const image = new ImageData(pixels, frame.width, frame.height);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (scale === sharp) ctx.putImageData(image, 0, 0);
    else {
      const small = document.createElement("canvas");
      small.width = frame.width;
      small.height = frame.height;
      small.getContext("2d")!.putImageData(image, 0, 0);
      ctx.drawImage(small, 0, 0, el.width, el.height);
    }
    // Numbers would jump between places while the model turns, so they return when it rests.
    const labels = reference || moving ? [] : placeLabels(frame, badge);
    shown.current = { frame, labels, badge };
    if (reference || moving) return;
    const seen = new Set(labels.map((l) => l.id));
    setHidden(candidateIds.filter((x) => !seen.has(x)).join(" "));
    ctx.setTransform(sharp, 0, 0, sharp, 0, 0);
    const tone = (l: Label) =>
      answers.includes(l.id)
        ? ANSWER_BADGE
        : l.id === (selected || preview)
          ? CHOSEN_BADGE
          : badgeColor(candidateColor(l.index));
    for (const l of labels.filter((x) => !x.onBody)) {
      for (const [color, thick] of [["rgba(255,255,255,.9)", 4], [tone(l), 1.6]] as const) {
        ctx.strokeStyle = ctx.fillStyle = color;
        ctx.lineWidth = thick;
        ctx.beginPath();
        ctx.moveTo(l.x, l.y);
        ctx.lineTo(l.anchorX, l.anchorY);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(l.anchorX, l.anchorY, 1.8 + thick / 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.font = `700 ${Math.round(badge * 1.12)}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const l of labels) {
      ctx.fillStyle = tone(l);
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(l.x, l.y, badge, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fff";
      ctx.fillText(String(l.index + 1), l.x, l.y + 0.5);
    }
  }, [meshes, loaded, camera, moving, size, selected, preview, study, reveal, reference]);

  const animation = useRef(0);
  const stop = useCallback(() => cancelAnimationFrame(animation.current), []);
  useEffect(() => () => {
    if (animation.current) cancelAnimationFrame(animation.current);
  }, []);
  const turnTo = (yaw: number) => {
    if (animation.current) stop();
    const from = camera.yaw,
      way = turn(yaw - from);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setCamera((c) => ({ ...c, yaw }));
      return;
    }
    const start = performance.now();
    setMoving(true);
    const tick = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / 320));
      setCamera((c) => ({ ...c, yaw: from + way * t * t * (3 - 2 * t) }));
      if (t < 1) animation.current = requestAnimationFrame(tick);
      else setMoving(false);
    };
    animation.current = requestAnimationFrame(tick);
  };
  const zoomBy = (direction: 1 | -1) =>
    setCamera((c) => {
      const zoom = ZOOMS[ZOOMS.indexOf(c.zoom) + direction] ?? c.zoom;
      return { ...c, zoom, pan: zoom === 1 ? 0 : c.pan };
    });
  const panTo = (c: Camera, pan: number) =>
    c.zoom === 1 ? 0 : Math.min(0.55, Math.max(-0.55, pan));
  const pick = (partId: string) => {
    if (disabled) return;
    setPreview("");
    setSelected(partId);
    onPick?.(partId);
  };
  const candidates = meshes.filter((m) => study?.candidateIds.includes(m.part.id));
  const unseen = new Set(hidden.split(" "));
  return (
    <div className="finding-projection">
      <p className="edu-footnote">
        {reference
          ? "Anatomik kaynak model. İlgili yapı yeşil renkte; döndürmek için yana sürükle."
          : "Modeli yana sürükleyerek döndür. Yapıya dokun veya numarasını seç."}
      </p>
      <div className="finding-controls">
        <div className="learning-options" role="group" aria-label="Bakış yönü">
          {VIEWS.map(([v, label]) => {
            const active = sameDirection(camera.yaw, viewYaw(v, side));
            return (
              <Button
                key={v}
                variant={active ? "default" : "outline"}
                aria-pressed={active}
                onClick={() => turnTo(viewYaw(v, side))}
              >
                {label}
              </Button>
            );
          })}
        </div>
        <div className="learning-options" role="group" aria-label="Yakınlık">
          <Button
            variant="outline"
            aria-label="Uzaklaştır"
            disabled={camera.zoom === ZOOMS[0]}
            onClick={() => zoomBy(-1)}
          >
            <Minus aria-hidden="true" />
          </Button>
          <Button
            variant="outline"
            aria-label="Yakınlaştır"
            disabled={camera.zoom === ZOOMS[ZOOMS.length - 1]}
            onClick={() => zoomBy(1)}
          >
            <Plus aria-hidden="true" />
          </Button>
        </div>
      </div>
      {error ? (
        <div role="alert">
          <p>{error}</p>
          <Button onClick={() => setAttempt((a) => a + 1)}>Yeniden dene</Button>
        </div>
      ) : !loaded ? (
        <p role="status">Bölge geometrisi yükleniyor…</p>
      ) : (
        <>
          <canvas
            ref={canvas}
            tabIndex={0}
            role="img"
            data-zoomed={camera.zoom > 1 || undefined}
            aria-label={
              (reference ? study?.question.displayName : "İsimleri gizlenmiş anatomik model") +
              ". Sol ve sağ ok döndürür, artı ve eksi yakınlaştırır."
            }
            onKeyDown={(e) => {
              const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key],
                rise = { ArrowUp: 1, ArrowDown: -1 }[e.key];
              if (step) setCamera((c) => ({ ...c, yaw: turn(c.yaw + (step * Math.PI) / 12) }));
              else if (rise && camera.zoom > 1)
                setCamera((c) => ({ ...c, pan: panTo(c, c.pan + rise * 0.08) }));
              else if (e.key === "+" || e.key === "=") zoomBy(1);
              else if (e.key === "-") zoomBy(-1);
              else return;
              e.preventDefault();
              e.stopPropagation();
            }}
            onPointerDown={(e) => {
              if (e.button || !e.isPrimary) return;
              if (animation.current) stop();
              drag.current = { x: e.clientX, y: e.clientY, from: camera, moved: false };
            }}
            onPointerMove={(e) => {
              const d = drag.current;
              if (!d || !e.isPrimary) return;
              const dx = e.clientX - d.x,
                dy = e.clientY - d.y;
              if (!d.moved) {
                if (Math.hypot(dx, dy) < 7) return;
                d.moved = true;
                e.currentTarget.setPointerCapture(e.pointerId);
                setMoving(true);
              }
              setCamera((c) => ({
                ...c,
                yaw: turn(d.from.yaw - (dx / size.width) * Math.PI * 1.1),
                pan: panTo(c, d.from.pan + dy / size.height / c.zoom),
              }));
            }}
            onPointerUp={(e) => {
              const d = drag.current;
              drag.current = null;
              setMoving(false);
              const now = shown.current;
              if (!d || d.moved || !now || reference) return;
              const r = e.currentTarget.getBoundingClientRect(),
                partId = pickAt(
                  now.frame,
                  now.labels,
                  e.clientX - r.left - e.currentTarget.clientLeft,
                  e.clientY - r.top - e.currentTarget.clientTop,
                  now.badge + 5,
                  e.pointerType === "mouse" ? 5 : 14,
                );
              if (partId) pick(partId);
            }}
            onPointerCancel={() => {
              drag.current = null;
              setMoving(false);
            }}
          />
          {!reference && (
            <>
              <div className="finding-regions" role="group" aria-label="Modeldeki numaralı yapılar">
                {candidates.map((m, i) => (
                  <Button
                    key={m.part.id}
                    variant="outline"
                    disabled={disabled}
                    data-unseen={unseen.has(m.part.id) || undefined}
                    aria-label={`${i + 1}. bölge${unseen.has(m.part.id) ? ", bu yönden görünmüyor" : ""}`}
                    aria-pressed={selected === m.part.id}
                    onPointerEnter={(e) => {
                      if (e.pointerType === "mouse") setPreview(m.part.id);
                    }}
                    onPointerLeave={() => setPreview("")}
                    onFocus={(e) => {
                      if (e.currentTarget.matches(":focus-visible")) setPreview(m.part.id);
                    }}
                    onBlur={() => setPreview("")}
                    onClick={() => pick(m.part.id)}
                  >
                    <i aria-hidden="true" style={{ background: candidateColor(i) }} />
                    {i + 1}
                  </Button>
                ))}
              </div>
              {hidden && (
                <p className="edu-footnote">
                  {camera.zoom > 1
                    ? "Soluk numaralar şu an görünmüyor; modeli döndür veya uzaklaştır."
                    : "Soluk numaralar bu yönden görünmüyor; görmek için modeli döndür."}
                </p>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
