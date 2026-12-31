// Positions inside the original 2172 × 724 sprite. Crop affects only the square thumbnail.
export const garland = {
  left: 307,
  top: 230,
  width: 600,
  height: 200,
  layer: 2,
  cord: './garland/cord.webp',
  lights: [
    [295, 226],
    [563, 351],
    [575, 250],
    [900, 378],
    [965, 300],
    [1249, 290],
    [1277, 373],
    [1618, 317],
    [1819, 173],
  ],
}
export const photos = [
  {
    box: [200, 145, 334, 441],
    pivot: [406, 231],
    center: [375, 377],
    square: 220,
    angle: 11,
    crop: '50% 62%',
    period: 5.5,
  },
  {
    box: [561, 200, 307, 441],
    pivot: [753, 296],
    center: [721, 435],
    square: 217,
    angle: 8.5,
    crop: '50% 68%',
    period: 6.6,
  },
  {
    box: [939, 225, 313, 432],
    pivot: [1084, 312],
    center: [1091, 457],
    square: 237,
    angle: -4,
    crop: '50% 55%',
    period: 4.9,
  },
  {
    box: [1300, 201, 327, 437],
    pivot: [1420, 290],
    center: [1458, 430],
    square: 224,
    angle: -11,
    crop: '50% 98%',
    period: 5.9,
  },
  {
    box: [1643, 143, 315, 424],
    pivot: [1747, 224],
    center: [1793, 361],
    square: 216,
    angle: -12,
    crop: '50% 62%',
    period: 6.9,
  },
] as const
export const photoPath = (index: number) =>
  './garland/photo-' + (index + 1) + '.jpg'
export const framePath = (index: number) =>
  './garland/frame-' + (index + 1) + '.webp'
export const labels = {
  hints: 'Подсветить неизученные предметы',
  done: 'Ты заглянул во все уголки комнаты!',
  gallery: 'Фотографии на гирлянде',
  previous: 'Предыдущее фото',
  next: 'Следующее фото',
  photo: (index: number) =>
    'Фотография ' + (index + 1) + ' из ' + photos.length,
}
