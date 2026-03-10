// Provide a minimal HTMLCanvasElement stub for jsdom, which does not implement
// the Canvas 2D API by default.
const mockCtx = {
  clearRect: jest.fn(),
  fillRect: jest.fn(),
  fillText: jest.fn(),
  beginPath: jest.fn(),
  arc: jest.fn(),
  fill: jest.fn(),
  save: jest.fn(),
  restore: jest.fn(),
  translate: jest.fn(),
  rotate: jest.fn(),
  ellipse: jest.fn(),
  moveTo: jest.fn(),
  lineTo: jest.fn(),
  bezierCurveTo: jest.fn(),
  closePath: jest.fn(),
  getImageData: jest.fn(() => ({ data: new Uint8ClampedArray(900 * 340 * 4) })),
  setProperty: jest.fn(),
  globalAlpha: 1,
  fillStyle: '',
  textAlign: '',
  textBaseline: '',
  font: '',
};

HTMLCanvasElement.prototype.getContext = jest.fn(() => mockCtx);

// requestAnimationFrame stub (not available in jsdom)
global.requestAnimationFrame = jest.fn((cb) => setTimeout(cb, 16));
global.cancelAnimationFrame = jest.fn();

// Expose the mock context so tests can inspect calls
global.__mockCtx = mockCtx;
