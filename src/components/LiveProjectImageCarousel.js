import React, { useMemo, useState } from 'react';
import ImageLightbox from './ImageLightbox';
import './LiveProjectImageCarousel.css';

function LiveProjectImageCarousel({ title, coverImageUrl, galleryImageUrls = [] }) {
  const images = useMemo(() => {
    const candidates = [coverImageUrl, ...(Array.isArray(galleryImageUrls) ? galleryImageUrls : [])];
    return candidates.filter((value, index) => typeof value === 'string' && value.trim() && candidates.indexOf(value) === index);
  }, [coverImageUrl, galleryImageUrls]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [touchStartX, setTouchStartX] = useState(null);

  if (!images.length) return null;

  const move = (direction) => {
    setActiveIndex((current) => (current + direction + images.length) % images.length);
  };

  const handleTouchEnd = (event) => {
    if (touchStartX === null) return;
    const difference = touchStartX - event.changedTouches[0].clientX;
    if (Math.abs(difference) > 45 && images.length > 1) move(difference > 0 ? 1 : -1);
    setTouchStartX(null);
  };

  return (
    <div className="live-project-carousel" aria-label={`${title} project screenshots`}>
      <div
        className="live-project-carousel-stage"
        onTouchStart={(event) => setTouchStartX(event.touches[0].clientX)}
        onTouchEnd={handleTouchEnd}
      >
        <button
          className="live-project-carousel-image-trigger"
          type="button"
          onClick={() => setLightboxOpen(true)}
          aria-label={`Open ${title} image ${activeIndex + 1} in full view`}
        >
          <img
            src={images[activeIndex]}
            alt={`${title} screenshot ${activeIndex + 1}`}
            loading="lazy"
            decoding="async"
          />
          <span className="live-project-carousel-zoom-hint"><span aria-hidden="true">⌕</span> Click to enlarge</span>
        </button>

        {images.length > 1 && (
          <>
            <button className="live-project-carousel-arrow previous" type="button" onClick={() => move(-1)} aria-label="Previous project image">‹</button>
            <button className="live-project-carousel-arrow next" type="button" onClick={() => move(1)} aria-label="Next project image">›</button>
            <span className="live-project-carousel-counter">{activeIndex + 1} / {images.length}</span>
          </>
        )}
      </div>

      {images.length > 1 && (
        <div className="live-project-carousel-footer">
          <div className="live-project-carousel-dots" aria-label="Choose project image">
            {images.map((image, index) => (
              <button
                key={`project-dot-${index}`}
                type="button"
                className={index === activeIndex ? 'active' : ''}
                onClick={() => setActiveIndex(index)}
                aria-label={`Show project image ${index + 1}`}
                aria-pressed={index === activeIndex}
              />
            ))}
          </div>
          <div className="live-project-carousel-thumbnails">
            {images.map((image, index) => (
              <button
                key={`project-thumb-${index}`}
                type="button"
                className={index === activeIndex ? 'active' : ''}
                onClick={() => setActiveIndex(index)}
                aria-label={`Select project screenshot ${index + 1}`}
                aria-pressed={index === activeIndex}
              >
                <img src={image} alt="" loading="lazy" decoding="async" />
              </button>
            ))}
          </div>
        </div>
      )}

      {lightboxOpen && (
        <ImageLightbox
          images={images}
          title={title}
          initialIndex={activeIndex}
          onClose={() => setLightboxOpen(false)}
        />
      )}
    </div>
  );
}

export default LiveProjectImageCarousel;
