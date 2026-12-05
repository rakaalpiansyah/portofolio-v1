import React from 'react';

export default function ProjectVisual({
  project,
  className = '',
  hoverStyle = 'visor',
  priority = false,
}) {
  if (!project) return null;

  const isBentoShrink = hoverStyle === 'bento';
  const imgHoverClass = isBentoShrink
    ? 'hb-bento-media'
    : 'group-hover:scale-105 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]';

  if (project.isIconFrame) {
    return (
      <div
        className={`w-full h-full bg-gradient-to-br from-[#161812] via-[#22251B] to-[#11120E] flex items-center justify-center p-6 relative ${className}`}
      >
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(210,255,0,0.14),transparent_68%)] pointer-events-none" />
        <div
          aria-hidden="true"
          className="ln-visor-sweep absolute inset-0 z-10 pointer-events-none bg-gradient-to-b from-[#D2FF00]/20 via-transparent to-[#11120E]/20"
        />
        <img
          src={project.image}
          alt={`${project.title} - Raka Alpiansyah`}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          className={`relative z-10 w-24 h-24 object-contain rounded-2xl shadow-2xl ${imgHoverClass}`}
        />
      </div>
    );
  }

  return (
    <div className={`relative w-full h-full overflow-hidden ${className}`}>
      <img
        src={project.image}
        alt={`${project.title} - Raka Alpiansyah`}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        className={`w-full h-full ${project.imgClass || 'object-cover object-center'} ${imgHoverClass}`}
      />
      <div
        aria-hidden="true"
        className="ln-visor-sweep absolute inset-0 z-10 pointer-events-none bg-gradient-to-b from-[#D2FF00]/20 via-transparent to-[#11120E]/20"
      />
    </div>
  );
}
