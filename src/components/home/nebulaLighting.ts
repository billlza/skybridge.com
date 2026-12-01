// Alpha stores clearance from the plate, orbital lines and their anchor stars,
// measured in fractions of artwork height. RGB stores the distant sky light.
export const clearanceRange = 0.14;

export function createIlluminationGuide(artwork: HTMLImageElement, hasDial: boolean): ImageData {
  const canvas = document.createElement('canvas');
  const scale = 144 / Math.max(artwork.naturalWidth, artwork.naturalHeight);
  canvas.width = Math.max(1, Math.round(artwork.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(artwork.naturalHeight * scale));
  const context = canvas.getContext('2d', { alpha: false, willReadFrequently: true });
  if (!context) throw new Error('Unable to sample the nebula illumination');
  context.imageSmoothingQuality = 'high';
  context.drawImage(artwork, 0, 0, canvas.width, canvas.height);

  // Blur once on upload. The small guide can then be sampled at all three
  // depths every frame without a full-resolution convolution or extra assets.
  const source = context.getImageData(0, 0, canvas.width, canvas.height);
  const scratch = context.createImageData(canvas.width, canvas.height);
  blurAlongAxis(source, scratch, true);
  blurAlongAxis(scratch, source, false);
  const clearance = anchorClearance(context, hasDial);
  for (let i = 0; i < source.data.length; i += 4) source.data[i + 3] = clearance.data[i];
  return source;
}

function anchorClearance(context: CanvasRenderingContext2D, hasDial: boolean) {
  const { width: w, height: h } = context.canvas;
  const paths = new Path2D();
  const plate = new Path2D();
  if (hasDial) {
    plate.moveTo(.697*w, .532*h);
    plate.lineTo(.914*w, .489*h);
    plate.lineTo(.855*w, .730*h);
    plate.lineTo(.698*w, .775*h);
    plate.lineTo(.626*w, .675*h);
    plate.closePath();
    paths.addPath(plate);
    paths.moveTo(.484*w, .249*h);
    paths.bezierCurveTo(.559*w, .277*h, .616*w, .410*h, .655*w, .623*h);
    paths.moveTo(.420*w, .745*h);
    paths.bezierCurveTo(.495*w, .631*h, .557*w, .626*h, .645*w, .680*h);
    paths.moveTo(.947*w, .432*h);
    paths.bezierCurveTo(.901*w, .419*h, .831*w, .465*h, .795*w, .545*h);
    paths.moveTo(.871*w, .107*h);
    paths.lineTo(.872*w, .107*h);
  } else {
    paths.moveTo(.270*w, .113*h);
    paths.bezierCurveTo(.219*w, .145*h, .146*w, .244*h, .138*w, .397*h);
  }
  context.fillStyle = 'white';
  context.fillRect(0, 0, w, h);
  context.lineCap = 'round';
  context.lineJoin = 'round';
  for (let band = 24; band >= 0; band--) {
    const distance = band / 24;
    const value = Math.round(255 * distance);
    context.strokeStyle = 'rgb(' + value + ',' + value + ',' + value + ')';
    context.lineWidth = 2 * h * (clearanceRange * distance + 0.008);
    context.stroke(paths);
  }
  context.fillStyle = 'black';
  context.fill(plate);
  return context.getImageData(0, 0, w, h);
}

const gaussianWeights = [1, 4, 6, 4, 1];

function blurAlongAxis(input: ImageData, output: ImageData, horizontal: boolean) {
  const { width, height, data } = input;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let red = 0, green = 0, blue = 0;
      for (let tap = 0; tap < gaussianWeights.length; tap++) {
        const offset = (tap - 2) * 3;
        const sx = horizontal ? Math.max(0, Math.min(width - 1, x + offset)) : x;
        const sy = horizontal ? y : Math.max(0, Math.min(height - 1, y + offset));
        const at = (sy * width + sx) * 4;
        const weight = gaussianWeights[tap];
        red += data[at] * weight;
        green += data[at + 1] * weight;
        blue += data[at + 2] * weight;
      }
      const at = (y * width + x) * 4;
      output.data[at] = red / 16;
      output.data[at + 1] = green / 16;
      output.data[at + 2] = blue / 16;
      output.data[at + 3] = 255;
    }
  }
}
