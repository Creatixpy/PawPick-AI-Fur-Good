import type { T } from '@/lib/types'

// Describe the picture without recommending a winner. Order in the pair varies by viewer.
const photos: Record<string, [string, string, string]> = {
  'milo-a': [
    'Sitting on grass with a tilted head and a green collar',
    'Sentado na grama, com a cabeça inclinada e coleira verde',
    'Duduk di atas rumput dengan kepala senget dan kolar hijau',
  ],
  'milo-b': [
    'Lying in sunlit grass, tongue out, with front paws stretched forward',
    'Deitado na grama ao sol, com a língua de fora e as patas esticadas',
    'Berbaring di atas rumput di bawah cahaya matahari, lidah terjelir dan kaki depan terjulur',
  ],
  'luna-a': [
    'Sitting upright between a window and a sheer curtain',
    'Sentada entre a janela e uma cortina translúcida',
    'Duduk tegak di antara tingkap dan langsir nipis',
  ],
  'luna-b': [
    'Reaching a white paw toward the camera from a yellow blanket',
    'Estendendo uma pata branca em direção à câmera sobre uma manta amarela',
    'Menghulurkan kaki putih ke arah kamera di atas selimut kuning',
  ],
  'pepper-a': [
    'Looking back over one shoulder among wildflowers, wearing an orange scarf',
    'Olhando por cima do ombro entre flores silvestres, com lenço laranja',
    'Menoleh di celah bunga liar, memakai skarf jingga',
  ],
  'pepper-b': [
    'A close portrait, looking straight ahead with an orange scarf and blue sky behind',
    'Retrato de frente, com lenço laranja e céu azul ao fundo',
    'Potret dekat menghadap kamera dengan skarf jingga dan langit biru di belakang',
  ],
  'kopi-a': [
    'Resting on a wicker chair with both front paws in view',
    'Descansando numa cadeira de vime, com as duas patas dianteiras à vista',
    'Berehat di kerusi rotan dengan kedua-dua kaki depan kelihatan',
  ],
  'kopi-b': [
    'Looking up in profile with a sunlit orange wall behind',
    'De perfil, olhando para cima diante de uma parede laranja iluminada',
    'Memandang ke atas dari sisi, berlatarbelakangkan dinding jingga yang terang',
  ],
  'biscuit-a': [
    'Looking into the lens, wrapped in a blue blanket',
    'Olhando para a câmera, enrolado em uma manta azul',
    'Memandang kamera sambil berselimut biru',
  ],
  'biscuit-b': [
    'Facing sideways with an open mouth beside garden steps',
    'De lado, com a boca aberta, perto de degraus no jardim',
    'Menghadap ke sisi dengan mulut terbuka di sebelah tangga taman',
  ],
  'nori-a': [
    'Looking up beside green leaves against a coral wall',
    'Olhando para cima perto de folhas verdes e uma parede coral',
    'Mendongak di sebelah daun hijau dengan latar dinding karang',
  ],
  'nori-b': [
    'Curled up on a cream cushion, looking up at the camera',
    'Enrolada em uma almofada creme, olhando para a câmera',
    'Meringkuk di atas kusyen krim sambil memandang kamera',
  ],
  'suki-a': [
    'Sitting beside a green ball of yarn on a cream blanket',
    'Sentada junto a um novelo verde sobre uma manta creme',
    'Duduk di sebelah bebola benang hijau di atas selimut krim',
  ],
  'suki-b': [
    'Peeking over a woven basket with one paw on the rim',
    'Espiando por cima de um cesto de vime com a pata na borda',
    'Mengintai dari bakul rotan dengan sebelah kaki di tepi bakul',
  ],
  'toby-a': [
    'Close portrait with a red collar beside a lake',
    'Retrato de perto com coleira vermelha à beira de um lago',
    'Potret dekat dengan kolar merah di tepi tasik',
  ],
  'toby-b': [
    'Full body stretched out on a wooden path in dappled light',
    'De corpo inteiro, deitado em uma passarela de madeira entre sol e sombra',
    'Seluruh badan terbaring di laluan kayu bercahaya redup',
  ],
}
export function photoText(path: string, t: T) {
  const match = /^\/pets\/([a-z]+-[ab])\.webp$/.exec(path)
  const value = match && photos[match[1]]
  return value ? t(...value) : ''
}
