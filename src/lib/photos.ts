export const maxPhotoBytes = 3_000_000

// The 987 px originals remain available for enlarged views. Match the
// aspect-ratio crop on narrow screens. Protected uploads stay same-origin.
export function photoProps(src: string, mode: 'pair' | 'card' | 'thumb' | 'insight' = 'pair') {
  if (!/^\/pets\/[a-z]+-[ab]\.webp$/.test(src)) return { src }
  const sizes = {
    pair: '(max-width: 640px) 69vw, (max-width: 830px) 52vw, (max-width: 1090px) 46vw, 490px',
    card: '(max-width: 740px) 92vw, (max-width: 920px) 45vw, 360px',
    thumb: '65px',
    insight: '(max-width: 640px) 44vw, 305px',
  }
  const name = src.slice('/pets/'.length)
  const srcSet = [160, 560, 760]
    .map((w) => '/pets/sizes/' + w + '-' + name + ' ' + w + 'w')
    .concat(src + ' 987w')
    .join(', ')
  return { src, srcSet, sizes: sizes[mode] }
}
