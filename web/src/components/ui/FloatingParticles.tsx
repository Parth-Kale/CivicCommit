import React from 'react';

interface FloatingParticlesProps {
  count?: number;
  colorClass?: string;
  opacityClass?: string;
  sizeClass?: string;
  durationSec?: number;
}

const FloatingParticles: React.FC<FloatingParticlesProps> = ({
  count = 15,
  colorClass = 'bg-red-400',
  opacityClass = 'opacity-30',
  sizeClass = 'w-2 h-2',
  durationSec = 20,
}) => {
  return (
    <>
      {Array.from({ length: count }, (_, i) => {
        const top = ((i * 37 + 13) % 94) + 3;
        const left = ((i * 53 + 7) % 94) + 3;
        const delay = Number(((i * 0.43) % 5).toFixed(2));
        const duration = durationSec + ((i * 3) % 7);

        return (
          <div
            key={i}
            className={`absolute rounded-full pointer-events-none ${sizeClass} ${colorClass} ${opacityClass}`}
            style={{
              top: `${top}%`,
              left: `${left}%`,
              animation: `float ${duration}s infinite ease-in-out`,
              animationDelay: `${delay}s`,
            }}
          />
        );
      })}
    </>
  );
};

export default FloatingParticles;
