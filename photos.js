// Decode and re-encode locally: canvas drops filenames and image metadata.
export async function compressPhoto(file) {
  if (!file.type.startsWith('image/') || ['image/svg+xml', 'image/gif'].includes(file.type)) {
    throw new Error('Choose a still photo (JPEG, PNG, WebP, or a format this browser can open). SVG and animated GIF are not supported.');
  }
  if (!file.size || file.size > 30 * 1024 * 1024) throw new Error('Choose a photo smaller than 30 MB.');
  const url = URL.createObjectURL(file);
  const image = new Image();
  try {
    await new Promise((resolve, reject) => { image.onload = resolve; image.onerror = () => reject(new Error('This photo format could not be opened. Try JPEG or PNG; HEIC support depends on your browser.')); image.src = url; });
    if (!image.naturalWidth || image.naturalWidth * image.naturalHeight > 50_000_000) throw new Error('That photo is too large to process safely. Choose a smaller image.');
    const scale = Math.min(1, 1600 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Photo processing is unavailable. Try again in Safari.');
    const draw = () => { context.fillStyle = '#ffffff'; context.fillRect(0,0,canvas.width,canvas.height); context.drawImage(image,0,0,canvas.width,canvas.height); };
    draw();
    const encode = quality => new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('Could not process this photo. Try a smaller JPEG.')), 'image/jpeg', quality));
    let blob = await encode(.86);
    for (const quality of [.72, .6, .48]) { if (blob.size <= 500 * 1024) break; blob = await encode(quality); }
    while (blob.size > 500 * 1024 && Math.max(canvas.width, canvas.height) > 640) {
      canvas.width = Math.round(canvas.width * .8); canvas.height = Math.round(canvas.height * .8); draw(); blob = await encode(.6);
    }
    return blob;
  } finally { image.src = ''; URL.revokeObjectURL(url); }
}
