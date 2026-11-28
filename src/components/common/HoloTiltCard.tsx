import React, { useState, useRef, MouseEvent } from 'react';

interface HoloTiltCardProps {
  children: React.ReactNode;
  className?: string;
  isSpecial?: boolean;
  maxRotation?: number;
  onClick?: () => void;
}

export const HoloTiltCard: React.FC<HoloTiltCardProps> = ({
  children,
  className = '',
  isSpecial = false,
  maxRotation = 12,
  onClick
}) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const [rotation, setRotation] = useState({ x: 0, y: 0 });
  const [glare, setGlare] = useState({ x: 50, y: 50, opacity: 0 });
  const [isHovered, setIsHovered] = useState(false);

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    const rotX = ((y - centerY) / centerY) * -maxRotation;
    const rotY = ((x - centerX) / centerX) * maxRotation;

    const glareX = (x / rect.width) * 100;
    const glareY = (y / rect.height) * 100;

    setRotation({ x: rotX, y: rotY });
    setGlare({ x: glareX, y: glareY, opacity: isSpecial ? 0.35 : 0.2 });
  };

  const handleMouseEnter = () => {
    setIsHovered(true);
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    setRotation({ x: 0, y: 0 });
    setGlare({ x: 50, y: 50, opacity: 0 });
  };

  return (
    <div
      ref={cardRef}
      onClick={onClick}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      style={{
        perspective: '1000px',
        transformStyle: 'preserve-3d',
      }}
      className={'relative transition-transform duration-100 ease-out select-none ' + className}
    >
      <div
        style={{
          transform: isHovered
            ? 'rotateX(' + rotation.x + 'deg) rotateY(' + rotation.y + 'deg) translateZ(10px)'
            : 'rotateX(0deg) rotateY(0deg) translateZ(0px)',
          transition: isHovered ? 'transform 0.05s ease-out' : 'transform 0.5s ease-out',
          transformStyle: 'preserve-3d',
        }}
        className="relative w-full h-full"
      >
        {children}

        {/* Dynamic Prismatic Holographic Foil Glare Overlay */}
        <div
          style={{
            background: isSpecial
              ? `radial-gradient(circle at ${glare.x}% ${glare.y}%, rgba(255, 210, 90, 0.32) 0%, rgba(200, 255, 61, 0.16) 28%, rgba(255, 106, 23, 0.14) 52%, transparent 78%)`
              : `radial-gradient(circle at ${glare.x}% ${glare.y}%, rgba(255, 255, 255, 0.24) 0%, rgba(200, 255, 61, 0.12) 28%, rgba(56, 189, 248, 0.12) 50%, transparent 76%)`,
            opacity: glare.opacity,
            mixBlendMode: 'screen',
            pointerEvents: 'none',
          }}
          className="absolute inset-0 rounded-[18px] transition-opacity duration-200 z-20 pointer-events-none"
        />

        {/* Iridescent Shimmer Halo on Hover */}
        {isHovered && (
          <div
            style={{
              background: isSpecial
                ? `linear-gradient(${rotation.y * 10 + 45}deg, #ff6a17, #fde047, #c8ff3d, #ff6a17)`
                : `linear-gradient(${rotation.y * 10 + 45}deg, #ff6a17, #c8ff3d, #38bdf8, #a855f7)`,
              backgroundSize: '200% 200%',
            }}
            className={`absolute -inset-0.5 rounded-[18px] ${isSpecial ? 'opacity-45' : 'opacity-25'} blur-sm -z-10 pointer-events-none transition-opacity duration-200`}
          />
        )}
      </div>
    </div>
  );
};
