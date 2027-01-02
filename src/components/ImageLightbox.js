import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import './ImageLightbox.css';

function ImageLightbox({ images = [], title = 'Project image', initialIndex = 0, onClose }) {
  const [activeIndex, setActiveIndex] = useState(() => Math.max(0, Math.min(initialIndex, images.length - 1)));
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    setActiveIndex(Math.max(0, Math.min(initialIndex, images.length - 1)));
  }, [initialIndex, images.length]);

  useEffect(() => {
    if (!images.length) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current?.();
      } else if (event.key === 'ArrowRight' && images.length > 1) {
        event.preventDefault();
        setActiveIndex((current) => (current + 1) % images.length);
      } else if (event.key === 'ArrowLeft' && images.length > 1) {
        event.preventDefault();
        setActiveIndex((current) => (current - 1 + images.length) % images.length);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [images.length]);

  if (!images.length || typeof document === 'undefined') return null;

  const goTo = (direction) => {
    setActiveIndex((current) => (current + direction + images.length) % images.length);
  };

  return createPortal(
    <div className="mds-image-lightbox-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose?.();
    }}>
      <section className="mds-image-lightbox" role="dialog" aria-modal="true" aria-label={`${title} image viewer`}>
        <div className="mds-image-lightbox-toolbar">
          <div className="mds-image-lightbox-heading">
            <strong>{title}</strong>
            <span>{activeIndex + 1} of {images.length}</span>
          </div>
          <button className="mds-image-lightbox-close" type="button" onClick={onClose} aria-label="Close image viewer">×</button>
        </div>

        <div className="mds-image-lightbox-stage">
          {images.length > 1 && (
            <button className="mds-image-lightbox-nav previous" type="button" onClick={() => goTo(-1)} aria-label="Previous image">‹</button>
          )}
          <img src={images[activeIndex]} alt={`${title}, screenshot ${activeIndex + 1}`} />
          {images.length > 1 && (
            <button className="mds-image-lightbox-nav next" type="button" onClick={() => goTo(1)} aria-label="Next image">›</button>
          )}
        </div>

        {images.length > 1 && (
          <div className="mds-image-lightbox-thumbnails" aria-label="Choose image">
            {images.map((image, index) => (
              <button
                key={`lightbox-thumb-${index}`}
                type="button"
                className={index === activeIndex ? 'active' : ''}
                onClick={() => setActiveIndex(index)}
                aria-label={`View image ${index + 1}`}
                aria-pressed={index === activeIndex}
              >
                <img src={image} alt="" />
              </button>
            ))}
          </div>
        )}
      </section>
    </div>,
    document.body,
  );
}

export default ImageLightbox;
