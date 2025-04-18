"use client";
import { useEffect, useRef } from 'react';

interface WavePatternProps {
  percentage: number;
  color?: string;
}

export function WavePattern({ percentage, color = "#2563eb" }: WavePatternProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let offset = 0;

    const draw = () => {
      if (!ctx || !canvas) return;

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Set wave parameters
      const waveHeight = 8;
      const frequency = 0.02;
      const fillLevel = canvas.height * (1 - percentage / 100);

      ctx.beginPath();
      ctx.moveTo(0, canvas.height);

      // Draw wave
      for (let x = 0; x <= canvas.width; x++) {
        const y = fillLevel + Math.sin(x * frequency + offset) * waveHeight;
        ctx.lineTo(x, y);
      }

      ctx.lineTo(canvas.width, canvas.height);
      ctx.closePath();

      // Fill wave
      ctx.fillStyle = color;
      ctx.fill();

      // Animate wave
      offset += 0.05;
      animationFrameId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [percentage, color]);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full"
      width={200}
      height={100}
    />
  );
}
