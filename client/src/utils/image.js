// ============================================================
// image.js: shrink a chosen picture before it is sent to the server
// ============================================================

// Profile pictures are saved as 200 x 200 squares
const PICTURE_SIZE = 200;

// Turn an image file into a small JPEG ("data:image/jpeg;base64,...").
// The middle square of the image is kept, so faces stay centred.
export const resizeImage = (file) =>
  new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('Choose an image file'));
      return;
    }

    const image = new Image();

    image.onload = () => {
      const side = Math.min(image.width, image.height);
      const canvas = document.createElement('canvas');
      canvas.width = PICTURE_SIZE;
      canvas.height = PICTURE_SIZE;

      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff'; // white behind transparent images (JPEG has no transparency)
      ctx.fillRect(0, 0, PICTURE_SIZE, PICTURE_SIZE);
      ctx.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, PICTURE_SIZE, PICTURE_SIZE);

      URL.revokeObjectURL(image.src);
      resolve(canvas.toDataURL('image/jpeg', 0.8));
    };

    image.onerror = () => {
      URL.revokeObjectURL(image.src);
      reject(new Error('Choose an image file'));
    };

    image.src = URL.createObjectURL(file);
  });
