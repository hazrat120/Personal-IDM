import { useEffect, useRef, useState } from "react";

import type { Download } from "../types/download";

interface SpeedGraphProps {
  downloads: Download[];
}

function formatAxisSpeed(value: number): string {
  if (value >= 1024 * 1024) return `${(value / (1024 * 1024)).toFixed(1)} MB/s`;
  return `${(value / 1024).toFixed(0)} KB/s`;
}

export function SpeedGraph({ downloads }: SpeedGraphProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [speedHistory, setSpeedHistory] = useState<number[]>(Array(60).fill(0));
  const [canvasSize, setCanvasSize] = useState({ width: 640, height: 260 });

  useEffect(() => {
    const timer = window.setInterval(() => {
      const totalActiveSpeed = downloads
        .filter((item) => item.status === "Active")
        .reduce((sum, item) => sum + item.speed, 0);

      setSpeedHistory((prev) => [...prev.slice(-59), totalActiveSpeed]);
    }, 1000);

    return () => window.clearInterval(timer);
  }, [downloads]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const width = Math.max(240, Math.floor(entry.contentRect.width));
        const height = Math.max(200, Math.floor(entry.contentRect.height));
        setCanvasSize({ width, height });
      }
    });

    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.floor(canvasSize.width * dpr);
    canvas.height = Math.floor(canvasSize.height * dpr);
    canvas.style.width = `${canvasSize.width}px`;
    canvas.style.height = `${canvasSize.height}px`;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const frame = window.requestAnimationFrame(() => {
      const width = canvasSize.width;
      const height = canvasSize.height;
      const topPad = 16;
      const bottomPad = 28;
      const leftPad = 10;
      const rightPad = 70;
      const graphW = Math.max(1, width - leftPad - rightPad);
      const graphH = Math.max(1, height - topPad - bottomPad);

      ctx.fillStyle = "#0F0F1A";
      ctx.fillRect(0, 0, width, height);

      ctx.strokeStyle = "#1A1A2E";
      ctx.lineWidth = 1;
      [0.25, 0.5, 0.75].forEach((ratio) => {
        const y = topPad + graphH * ratio;
        ctx.beginPath();
        ctx.moveTo(leftPad, y);
        ctx.lineTo(leftPad + graphW, y);
        ctx.stroke();
      });

      const maxHistory = Math.max(...speedHistory, 1);
      const yMax = maxHistory * 1.2;
      const stepX = graphW / Math.max(1, speedHistory.length - 1);

      ctx.beginPath();
      speedHistory.forEach((value, index) => {
        const x = leftPad + index * stepX;
        const y = topPad + graphH - (value / yMax) * graphH;
        if (index === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.strokeStyle = "#6C63FF";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.beginPath();
      speedHistory.forEach((value, index) => {
        const x = leftPad + index * stepX;
        const y = topPad + graphH - (value / yMax) * graphH;
        if (index === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.lineTo(leftPad + graphW, topPad + graphH);
      ctx.lineTo(leftPad, topPad + graphH);
      ctx.closePath();
      ctx.fillStyle = "rgba(108,99,255,0.1)";
      ctx.fill();

      ctx.fillStyle = "#94A3B8";
      ctx.font = '11px "Consolas", monospace';
      ctx.textAlign = "right";
      ctx.fillText(formatAxisSpeed(yMax), width - 8, topPad + 4);
      ctx.fillText(formatAxisSpeed(yMax * 0.5), width - 8, topPad + graphH * 0.5 + 4);
      ctx.fillText("0 KB/s", width - 8, topPad + graphH + 4);

      ctx.textAlign = "left";
      ctx.fillText("60s", leftPad, height - 8);
      ctx.textAlign = "right";
      ctx.fillText("now", leftPad + graphW, height - 8);
    });

    return () => window.cancelAnimationFrame(frame);
  }, [canvasSize, speedHistory]);

  return (
    <div ref={containerRef} className="flex-1 min-h-[220px] border-t border-[#2A2A3E]">
      <canvas ref={canvasRef} />
    </div>
  );
}
