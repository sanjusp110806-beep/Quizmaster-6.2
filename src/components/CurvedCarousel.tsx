import { BookOpen, Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

export interface ShowcaseCard {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  kind: 'photo' | 'color';
  image?: string;
  imageClass?: string;
  bg?: string;
  accent?: string;
  subjectCode?: string;
}

interface CurvedCarouselProps {
  cards: ShowcaseCard[];
  onCardClick?: (card: ShowcaseCard) => void;
}

// Compute a CSS clip-path: path(...) string for a quad with smooth rounded corners.
function roundedQuadPath(
  w: number,
  tlY: number,
  trY: number,
  brY: number,
  blY: number,
  radius: number
): string {
  const pts = [
    { x: 0, y: tlY },
    { x: w, y: trY },
    { x: w, y: brY },
    { x: 0, y: blY },
  ];

  const commands: string[] = [];
  for (let i = 0; i < 4; i++) {
    const prev = pts[(i + 3) % 4];
    const curr = pts[i];
    const next = pts[(i + 1) % 4];

    const v1x = prev.x - curr.x;
    const v1y = prev.y - curr.y;
    const l1 = Math.hypot(v1x, v1y) || 1;
    const v2x = next.x - curr.x;
    const v2y = next.y - curr.y;
    const l2 = Math.hypot(v2x, v2y) || 1;

    const r = Math.min(radius, l1 * 0.42, l2 * 0.42);
    const sx = curr.x + (v1x / l1) * r;
    const sy = curr.y + (v1y / l1) * r;
    const ex = curr.x + (v2x / l2) * r;
    const ey = curr.y + (v2y / l2) * r;

    if (i === 0) {
      commands.push(`M ${sx.toFixed(1)} ${sy.toFixed(1)}`);
    } else {
      commands.push(`L ${sx.toFixed(1)} ${sy.toFixed(1)}`);
    }
    commands.push(`Q ${curr.x.toFixed(1)} ${curr.y.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`);
  }
  commands.push('Z');
  return `path("${commands.join(' ')}")`;
}

export function CurvedCarousel({ cards, onCardClick }: CurvedCarouselProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [dragging, setDragging] = useState(false);

  const stateRef = useRef({
    offset: 0,
    velocity: 0,
    isDragging: false,
    lastPointerX: 0,
    lastPointerTime: 0,
    travelDist: 0,
    width: 1120,
    lastFrameTime: 0,
  });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateWidth = () => {
      stateRef.current.width = Math.max(320, el.clientWidth);
    };
    updateWidth();

    const ro = new ResizeObserver(updateWidth);
    ro.observe(el);

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;

    const count = cards.length;
    const renderFrame = (now: number) => {
      const st = stateRef.current;
      const dt = st.lastFrameTime ? Math.min(0.05, (now - st.lastFrameTime) / 1000) : 0.016;
      st.lastFrameTime = now;

      const W = st.width;
      // Scale unit derived so desktop matches cylinder proportions smoothly inside sidebar layout
      const refSpan = W < 640 ? 640 : 1220;
      const u = W / refSpan;
      const pitch = 196 * u;
      const totalSpan = pitch * count;
      const halfSpan = Math.max(260, W * 0.52);
      const centerX = W / 2;
      const baseHeight = (W < 640 ? 225 : 265) * u;
      const extraEdgeHeight = (W < 640 ? 68 : 92) * u;
      const baseWidth = 170 * u;
      const extraEdgeWidth = 46 * u;
      const bandMidY = W < 640 ? 156 : 196;
      const archLift = 14 * u;
      const cornerRadius = 15 * u;

      if (!st.isDragging) {
        if (Math.abs(st.velocity) > 6) {
          st.offset += st.velocity * dt;
          // Decay ~95% per second for natural momentum coast
          st.velocity *= Math.pow(0.05, dt);
        } else {
          st.velocity = 0;
          if (!reducedMotion) {
            st.offset -= 48 * u * dt;
          }
        }
      }

      // Wrap smoothly into [0, totalSpan)
      st.offset = ((st.offset % totalSpan) + totalSpan) % totalSpan;

      for (let i = 0; i < count; i++) {
        const node = itemRefs.current[i];
        if (!node) continue;

        let t = i * pitch + st.offset - totalSpan / 2;
        while (t < -totalSpan / 2) t += totalSpan;
        while (t > totalSpan / 2) t -= totalSpan;

        const normT = t / halfSpan;
        // Cylindrical outward push keeps visual gap balanced at edges
        const pushedX = centerX + t * (1 + 0.083 * normT * normT);
        const d = Math.min(1.35, Math.abs(pushedX - centerX) / halfSpan);
        const cardW = baseWidth + extraEdgeWidth * d * d;

        const leftX = pushedX - cardW / 2;
        const rightX = pushedX + cardW / 2;
        const qL = Math.min(1.35, Math.abs(leftX - centerX) / halfSpan);
        const qR = Math.min(1.35, Math.abs(rightX - centerX) / halfSpan);

        const hL = baseHeight + extraEdgeHeight * Math.pow(qL, 2.5);
        const hR = baseHeight + extraEdgeHeight * Math.pow(qR, 2.5);
        const maxH = Math.max(hL, hR);

        const tlY = (maxH - hL) / 2;
        const blY = tlY + hL;
        const trY = (maxH - hR) / 2;
        const brY = trY + hR;

        const cy = bandMidY - archLift * d * d;
        const top = cy - maxH / 2;

        // Cull far off-screen cards
        const visible = rightX > -60 && leftX < W + 60;
        node.style.display = visible ? 'block' : 'none';
        if (!visible) continue;

        node.style.width = `${cardW.toFixed(1)}px`;
        node.style.height = `${maxH.toFixed(1)}px`;
        node.style.transform = `translate3d(${leftX.toFixed(1)}px, ${top.toFixed(1)}px, 0)`;
        node.style.clipPath = roundedQuadPath(cardW, tlY, trY, brY, blY, cornerRadius);
      }

      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);
    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [cards.length]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = stateRef.current;
    st.isDragging = true;
    st.lastPointerX = e.clientX;
    st.lastPointerTime = performance.now();
    st.travelDist = 0;
    st.velocity = 0;
    setDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = stateRef.current;
    if (!st.isDragging) return;
    const now = performance.now();
    const dx = e.clientX - st.lastPointerX;
    const dt = Math.max(0.008, (now - st.lastPointerTime) / 1000);
    st.offset += dx;
    st.velocity = dx / dt;
    st.travelDist += Math.abs(dx);
    st.lastPointerX = e.clientX;
    st.lastPointerTime = now;
  };

  const handlePointerUp = () => {
    stateRef.current.isDragging = false;
    setDragging(false);
  };

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      aria-label="Draggable showcase carousel of AMC Engineering College quizzes and campus highlights"
      className={`relative w-full h-[300px] sm:h-[390px] overflow-hidden select-none touch-pan-y ${
        dragging ? 'cursor-grabbing' : 'cursor-grab'
      }`}
    >
      {cards.map((card, idx) => (
        <button
          key={card.id}
          ref={(el) => {
            itemRefs.current[idx] = el;
          }}
          type="button"
          onClick={() => {
            if (stateRef.current.travelDist < 8 && onCardClick) {
              onCardClick(card);
            }
          }}
          className={`absolute left-0 top-0 text-left overflow-hidden focus-visible:outline-none ${
            card.kind === 'color' ? card.bg ?? 'bg-[#08482d]' : 'bg-[#0f1222]'
          }`}
          style={{ willChange: 'transform' }}
        >
          {card.kind === 'photo' && card.image ? (
            <>
              <img
                src={card.image}
                alt={card.title}
                draggable={false}
                referrerPolicy="no-referrer"
                className={`h-full w-full object-cover pointer-events-none ${card.imageClass ?? ''}`}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#081512]/88 via-[#081512]/20 to-transparent pointer-events-none" />
            </>
          ) : (
            <div className="pointer-events-none absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_20%_20%,rgba(255,255,255,0.65),transparent_58%)]" />
          )}

          <div className="absolute inset-0 flex flex-col justify-between p-4 sm:p-5 pointer-events-none">
            <div className="flex items-start justify-between gap-2">
              <span className="inline-flex items-center rounded-md bg-white/20 backdrop-blur-sm px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide text-white">
                {card.badge}
              </span>
            </div>

            <div className="flex items-end justify-between gap-2">
              <div className="min-w-0">
                <div className="font-display-condensed text-lg sm:text-xl font-black leading-tight text-white">
                  {card.title}
                </div>
                <div className="mt-0.5 text-[11px] font-medium text-white/85 truncate">{card.subtitle}</div>
              </div>
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/25 backdrop-blur-md text-white">
                {card.kind === 'photo' ? <Play className="h-3.5 w-3.5 fill-current ml-0.5" /> : <BookOpen className="h-3.5 w-3.5" />}
              </span>
            </div>
          </div>
        </button>
      ))}
    </div>
  );
}
