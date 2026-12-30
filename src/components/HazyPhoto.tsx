import { useEffect, useRef, useState } from 'react';
import Arrow from './Arrow';
import { createHaze } from './hazeEngine';
import type { Haze } from './hazeEngine';
import './HazyPhoto.css';

/** Fine dust readings in µg/m³: a smoggy day, and the yearly average the WHO recommends */
const SMOGGY = 85;
const CLEAN = 5;

interface HazyPhotoProps {
  src: string;
  alt: string;
  width: number;
  height: number;
}

/** A portrait behind smog. Wiping it clears the air and leads to the paper "Beyond the haze". */
export default function HazyPhoto(props: HazyPhotoProps) {
  const photoRef = useRef<HTMLImageElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hazeRef = useRef<Haze | null>(null);
  const [progress, setProgress] = useState(0);
  const cleared = progress >= 1;
  const reading = Math.round(SMOGGY - (SMOGGY - CLEAN) * progress);

  useEffect(() => {
    const photo = photoRef.current;
    const canvas = canvasRef.current;
    if (!photo || !canvas) return;
    let cancelled = false;
    photo.decode().then(() => {
      if (!cancelled) hazeRef.current = createHaze(canvas, photo, { onProgress: setProgress });
    }).catch(() => {
      // Without the photo there is nothing to cover
    });
    return () => {
      cancelled = true;
      hazeRef.current?.destroy();
      hazeRef.current = null;
    };
  }, []);

  return (
    <figure className={`hazy${cleared ? ' is-clear' : ''}`}>
      <div className="hazy-frame">
        <img ref={photoRef} {...props} fetchPriority="high" />
        <canvas ref={canvasRef} aria-hidden="true" />
      </div>
      <figcaption>
        <div className="hazy-reading">
          <span>PM<sub>2.5</sub></span>
          <span className="hazy-meter"><span style={{ transform: `scaleX(${reading / SMOGGY})` }} /></span>
          <span><strong>{reading}</strong> µg/m³</span>
        </div>
        {cleared ? (
          <p key="clear" className="hazy-message">
            <span>Air cleared, down to the WHO guideline.</span>
            <a href="https://www.sciencedirect.com/science/article/pii/S0921800924001071" target="_blank" rel="noopener noreferrer">
              <span className="text-link">Read “Beyond the haze”</span> <Arrow external />
            </a>
            <button type="button" onClick={() => hazeRef.current?.reset()}>Bring it back</button>
          </p>
        ) : (
          <p key="hazy" className="hazy-message">
            <span>Smoggy in here. Wipe the photo to clear the air.</span>
            <button type="button" onClick={() => hazeRef.current?.clear()}>Clear it for me</button>
          </p>
        )}
      </figcaption>
    </figure>
  );
}
