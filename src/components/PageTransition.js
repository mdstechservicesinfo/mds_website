import React from 'react';

// Keep the established page shell while avoiding an animation dependency on
// every route. Route-level lazy loading provides the lightweight loading state.
export default function PageTransition({ children }) {
  return (
    <div
      className="page-transition-shell"
      style={{
        background: '#080808',
        minHeight: '100vh',
        position: 'relative',
        isolation: 'isolate',
        overflowX: 'hidden',
      }}
    >
      {children}
    </div>
  );
}
