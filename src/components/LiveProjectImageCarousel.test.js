import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import LiveProjectImageCarousel from './LiveProjectImageCarousel';

const IMAGE_ONE = 'data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=#one';
const IMAGE_TWO = 'data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=#two';

test('shows project screenshots in a carousel and opens a full-size viewer', () => {
  render(
    <LiveProjectImageCarousel
      title="Test project"
      coverImageUrl={IMAGE_ONE}
      galleryImageUrls={[IMAGE_TWO]}
    />,
  );

  expect(screen.getByText('1 / 2')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: /open test project image 1 in full view/i }));

  const dialog = screen.getByRole('dialog', { name: /test project image viewer/i });
  expect(dialog).toBeInTheDocument();
  expect(within(dialog).getByRole('img', { name: /test project.*screenshot 1/i })).toBeInTheDocument();

  fireEvent.click(within(dialog).getByRole('button', { name: /next image/i }));
  expect(within(dialog).getByRole('img', { name: /test project.*screenshot 2/i })).toBeInTheDocument();
  expect(within(dialog).getByText('2 of 2')).toBeInTheDocument();

  fireEvent.click(within(dialog).getByRole('button', { name: /close image viewer/i }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test('renders no gallery when a project has no images', () => {
  const { container } = render(<LiveProjectImageCarousel title="No images" />);
  expect(container).toBeEmptyDOMElement();
});
