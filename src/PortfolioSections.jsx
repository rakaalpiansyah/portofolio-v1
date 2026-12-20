import React from 'react';
import Experience from './components/Experience';
import Capabilities from './components/Capabilities';
import Projects from './components/Projects';
import Process from './components/Process';
import Contact from './components/Contact';
import CurvedTransition from './components/CurvedTransition';

export { default as Footer } from './components/Footer';
export { default as CaseStudyDrawer } from './components/CaseStudyDrawer';

export const Content = React.memo(function Content({ onNavigate, scheduleRefresh }) {
  return (
    <>
      <CurvedTransition fromColor="#282B1E" toColor="#F2F2EC" />
      <Experience scheduleRefresh={scheduleRefresh} />
      <div className="relative w-full">
        <Capabilities onNavigate={onNavigate} scheduleRefresh={scheduleRefresh} />
        <Projects />
      </div>
      <CurvedTransition fromColor="#11120E" toColor="#F2F2EC" />
      <Process />
      <Contact />
    </>
  );
});
