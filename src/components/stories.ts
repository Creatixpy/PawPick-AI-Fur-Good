import type { Pet, Lang } from '@/lib/types'
const cases: Record<string, [string, string, string, string, string, string]> = {
  milo: [
    'Physiotherapy for Milo',
    'Milo brings a tennis ball to every new friend. His foster family is helping him walk comfortably again.',
    'Fisioterapia para Milo',
    'Milo leva uma bolinha de tênis para cada amigo novo. A família temporária está ajudando ele a andar com conforto outra vez.',
    'Fisioterapi untuk Milo',
    'Milo membawa bola tenis kepada setiap kawan baharu. Keluarga angkatnya membantu Milo berjalan dengan selesa semula.',
  ],
  luna: [
    'Luna’s first vaccines',
    'Luna loves warm windowsills and follows the sound of a teaspoon. She needs her first full round of vaccines.',
    'Primeiras vacinas de Luna',
    'Luna adora janelas ensolaradas e segue o som da colher. Ela precisa completar as primeiras vacinas.',
    'Vaksin pertama Luna',
    'Luna gemar duduk di tepi tingkap dan mengikuti bunyi sudu. Dia memerlukan vaksin pertamanya.',
  ],
  pepper: [
    'Training for Pepper',
    'Pepper is a quick learner who has never met a puzzle toy she could resist. Training will help her settle into a new home.',
    'Treinamento para Pepper',
    'Pepper aprende rápido e adora brinquedos de raciocínio. O treino vai ajudar na adaptação ao novo lar.',
    'Latihan Pepper',
    'Pepper cepat belajar dan suka permainan teka-teki. Latihan akan membantunya menyesuaikan diri di rumah baharu.',
  ],
  kopi: [
    'Kopi’s dental care',
    'Kopi likes to supervise breakfast from his wicker chair. His foster carers are arranging a dental check.',
    'Cuidados dentários de Kopi',
    'Kopi supervisiona o café da manhã da sua cadeira de vime. Seus cuidadores estão preparando uma consulta odontológica.',
    'Penjagaan gigi Kopi',
    'Kopi suka mengawasi sarapan dari kerusi rotan. Penjaganya sedang mengatur pemeriksaan gigi.',
  ],
  biscuit: [
    'Sensitive food for Biscuit',
    'Biscuit is a gentle terrier who carries his blanket everywhere. His carers are treating a persistent skin allergy.',
    'Ração especial para Biscuit',
    'Biscuit leva a manta para todo lugar. Os cuidadores estão tratando uma alergia de pele persistente.',
    'Makanan khas Biscuit',
    'Biscuit sentiasa membawa selimutnya. Penjaganya sedang merawat alahan kulitnya.',
  ],
  nori: [
    'Spay care for Nori',
    'Nori will chase a ribbon for hours, then curl up on a soft cushion. Her foster home is preparing a quiet recovery space.',
    'Castração de Nori',
    'Nori passa horas brincando com uma fita. Sua família prepara um espaço tranquilo para a recuperação.',
    'Pemandulan Nori',
    'Nori suka mengejar reben berjam-jam. Keluarga angkatnya menyediakan tempat yang tenang untuk dia pulih.',
  ],
  toby: [
    'Joint care for Toby',
    'Toby takes his time on walks and always waits for the rest of the pack. A supportive bed will help this senior rest.',
    'Cuidados articulares de Toby',
    'Toby sempre espera a turma nos passeios. Uma cama adequada vai ajudar este idoso a descansar.',
    'Penjagaan sendi Toby',
    'Toby suka berjalan perlahan dan menunggu rakannya. Katil yang sesuai akan membantunya berehat.',
  ],
  suki: [
    'Kitten supplies for Suki',
    'Suki has just discovered how to climb. Her carers need kitten formula and supplies for the next stage of foster care.',
    'Suprimentos para Suki',
    'Suki aprendeu a escalar. Seus cuidadores precisam de fórmula e suprimentos para filhotes.',
    'Bekalan untuk Suki',
    'Suki baru pandai memanjat. Penjaganya memerlukan susu formula dan bekalan anak kucing.',
  ],
}
export function story(pet: Pet, lang: Lang) {
  const match = cases[pet.id]
  if (lang === 'en' || !match || pet.name.toLowerCase() !== pet.id)
    return { need: pet.need, story: pet.story }
  // Translate the original fixtures only. Keep the shelter’s edits verbatim.
  const offset = lang === 'pt' ? 2 : 4
  return {
    need: pet.need === match[0] ? match[offset] : pet.need,
    story: pet.story === match[1] ? match[offset + 1] : pet.story,
  }
}
